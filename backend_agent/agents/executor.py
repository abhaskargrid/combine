"""
backend_agent/agents/executor.py
─────────────────────────────────────────────────────────────────────────────
EXECUTOR — Skill Runner

Loads any registered skill and makes one LLM call to produce structured output.
This is LLM CALL #2 in the loop.

KEY FIX: _compute_next_position()
  The old system left x/y positioning entirely to the LLM with no guidance.
  Result: every object landed at the same default position (usually 100, 150).
  Fix: we compute a grid of available positions based on what's already in the
  model and inject it as {next_position} and {position_grid} into the prompt.
─────────────────────────────────────────────────────────────────────────────
"""

import os
import json
import logging

from core.gemini_client import get_generator, select_model_for_query
from skills.registry import get_skill

logger = logging.getLogger("executor")

# Skills that always use the more powerful model
_PRO_SKILLS = {"debug", "optimize"}

# Canvas layout constants
_GRID_X_START = 100    # First object x position
_GRID_Y_START = 150    # First object y position
_GRID_X_STEP  = 200   # Horizontal spacing between objects
_GRID_Y_STEP  = 150   # Vertical spacing between rows
_GRID_COLS    = 6      # Objects per row before wrapping


def _safe_format(template: str, **kwargs) -> str:
    """
    Replace {key} placeholders without crashing on SimTalk patterns like {frame_path}.ObjectName.
    Uses plain string replacement instead of str.format().
    """
    result = template
    for key, value in kwargs.items():
        result = result.replace("{" + key + "}", str(value))
    return result


def _compute_counters(objects: list[dict]) -> dict[str, int]:
    """Count existing objects by type for sequential naming (Station1, Station2, ...)."""
    counters: dict[str, int] = {}
    for obj in objects:
        t = obj.get("type", "unknown")
        counters[t] = counters.get(t, 0) + 1
    return counters


def _compute_next_position(objects: list[dict]) -> dict:
    """
    Compute the next available canvas position and a position grid for new objects.

    WHY THIS EXISTS:
      Plant Simulation places objects at exact (x, y) pixel coordinates on the canvas.
      When the LLM generates createObject scripts, it must supply concrete x and y values.
      Without guidance, the LLM always uses the same default (e.g. 100, 150) → all
      objects stack on top of each other.

      This function:
        1. Reads existing object positions from the current state
        2. Finds the "rightmost" occupied column in the grid
        3. Returns the NEXT free position and a full grid of positions for
           multiple new objects (so the LLM can spread them out horizontally)

    Returns:
        {
          "next_x": int,          — x for the next single new object
          "next_y": int,          — y for the next single new object
          "position_grid": str,   — text table: "Object_1: x=100,y=150 | Object_2: x=300,y=150 | ..."
          "x_step": int,          — horizontal spacing hint
          "y_step": int,          — vertical spacing hint
        }
    """
    if not objects:
        # Empty canvas — start at the first grid position
        return {
            "next_x": _GRID_X_START,
            "next_y": _GRID_Y_START,
            "position_grid": _make_position_grid(0, count=8),
            "x_step": _GRID_X_STEP,
            "y_step": _GRID_Y_STEP,
        }

    # Find the index of the next free slot by counting existing objects
    n_existing = len(objects)

    # Also consider actual positions if available — avoid overlapping
    occupied = set()
    for obj in objects:
        x = obj.get("x", _GRID_X_START)
        y = obj.get("y", _GRID_Y_START)
        # Snap to nearest grid cell
        col = round((x - _GRID_X_START) / _GRID_X_STEP)
        row = round((y - _GRID_Y_START) / _GRID_Y_STEP)
        occupied.add((col, row))

    # Find next free grid cell (scan left-to-right, top-to-bottom)
    next_col, next_row = 0, 0
    slot = 0
    while True:
        col = slot % _GRID_COLS
        row = slot // _GRID_COLS
        if (col, row) not in occupied:
            next_col, next_row = col, row
            break
        slot += 1

    next_x = _GRID_X_START + next_col * _GRID_X_STEP
    next_y = _GRID_Y_START + next_row * _GRID_Y_STEP

    return {
        "next_x": next_x,
        "next_y": next_y,
        "position_grid": _make_position_grid(slot, count=8),
        "x_step": _GRID_X_STEP,
        "y_step": _GRID_Y_STEP,
    }


def _make_position_grid(start_slot: int, count: int = 8) -> str:
    """
    Generate a text description of the next N available grid positions.
    Injected into the build_and_run prompt so the LLM knows exactly
    where to place each new object.

    Example output:
      Object 1: x=100, y=150
      Object 2: x=300, y=150
      Object 3: x=500, y=150
      Object 4: x=700, y=150
      Object 5: x=900, y=150
      Object 6: x=1100, y=150
      Object 7: x=100, y=300
      Object 8: x=300, y=300
    """
    lines = []
    for i in range(count):
        slot = start_slot + i
        col = slot % _GRID_COLS
        row = slot // _GRID_COLS
        x = _GRID_X_START + col * _GRID_X_STEP
        y = _GRID_Y_START + row * _GRID_Y_STEP
        lines.append(f"  Object {i + 1}: x={x}, y={y}")
    return "\n".join(lines)


async def run_executor(
    skill_id: str,
    query: str,
    current_state: dict,
    frame_path: str,
    extra_context: dict | None = None,
) -> dict:
    """
    Load a skill and run one LLM call to produce structured output.

    This is LLM CALL #2 in the agentic loop.
    The Orchestrator (LLM CALL #1) already picked which skill_id to run.

    Args:
        skill_id:      Which skill ("build_and_run", "explain", "review", "debug", "optimize")
        query:         The user's goal.
        current_state: Current PS state {objects, connections}.
        frame_path:    PS frame path (e.g. ".Models.Model").
        extra_context: Accumulated data from prior steps (scripts, errors, kpis, etc.)

    Returns:
        dict — skill output validated via Pydantic, then converted to dict.
    """
    skill = get_skill(skill_id)
    logger.info(f"[Executor] Skill='{skill_id}' model={skill.model_name}")

    # ── Compute layout data ────────────────────────────────────────────────────
    objects = current_state.get("objects", [])
    existing_names = [o["name"] for o in objects]
    counters = _compute_counters(objects)
    state_json = json.dumps(current_state, indent=2)
    counters_json = json.dumps(counters, indent=2)
    pos = _compute_next_position(objects)

    # ── Base substitutions for ALL skills ──────────────────────────────────────
    substitutions = dict(
        query=query,
        state_json=state_json,
        existing_names=str(existing_names),
        counters_json=counters_json,
        frame_path=frame_path,

        # Position grid — prevents "same position" bug
        # The LLM MUST use these coordinates when calling createObject
        next_x=str(pos["next_x"]),
        next_y=str(pos["next_y"]),
        position_grid=pos["position_grid"],
        x_step=str(pos["x_step"]),
        y_step=str(pos["y_step"]),

        # Defaults for optional substitutions
        plan_json="No pre-defined plan. Generate code directly based on the query.",
        scripts_block="No scripts to review.",
        description="No plan was proposed in this session.",
        explanation="No changes were executed.",
        scripts="No scripts were executed.",
        error_context="No execution errors.",
        kpi_context="No KPIs extracted yet.",
        shared_context="",
        docs="",
    )

    # ── Load Tier 3 content: references/, scripts/, assets/ in skill folder ───
    if skill.filepath:
        skill_dir = os.path.dirname(skill.filepath)
        for folder in ["references", "scripts", "assets"]:
            folder_path = os.path.join(skill_dir, folder)
            if os.path.isdir(folder_path):
                content_list = []
                for filename in os.listdir(folder_path):
                    file_path = os.path.join(folder_path, filename)
                    if os.path.isfile(file_path):
                        try:
                            with open(file_path, "r", encoding="utf-8") as f:
                                content_list.append(f.read())
                        except Exception as e:
                            logger.warning(f"Failed to read {file_path}: {e}")
                if content_list:
                    substitutions[folder] = "\n\n".join(content_list)

    # Alias references → docs (build_and_run skill uses {docs})
    substitutions["docs"] = substitutions.get("references", "")

    # ── Map extra_context from prior steps into skill substitutions ────────────
    if extra_context:
        context_map = {
            "scripts": "scripts_block",
            "description": "description",
            "explanation": "explanation",
            "plan_json": "plan_json",
        }
        for src_key, dest_key in context_map.items():
            if src_key in extra_context:
                val = extra_context[src_key]
                if isinstance(val, list):
                    substitutions[dest_key] = "\n".join(str(v) for v in val)
                else:
                    substitutions[dest_key] = str(val)

        # Error context → debug and review skills
        if "last_execution_error" in extra_context:
            err = extra_context["last_execution_error"]
            failed = err.get("failed_scripts", [])
            substitutions["error_context"] = (
                f"EXECUTION FAILED — {len(failed)} script(s) failed:\n"
                + "\n".join(failed)
            )

        # KPI context → optimize skill
        if "kpis" in extra_context:
            substitutions["kpi_context"] = json.dumps(extra_context["kpis"], indent=2)

        # Pass-through any remaining keys
        for k, v in extra_context.items():
            if k not in substitutions:
                substitutions[k] = str(v) if not isinstance(v, (dict, list)) else v

    # ── Format prompt ──────────────────────────────────────────────────────────
    prompt = _safe_format(skill.system_prompt_template, **substitutions)

    # ── Select model ───────────────────────────────────────────────────────────
    if skill_id in _PRO_SKILLS:
        model_name = "gemini-2.5-pro"
    else:
        model_name = select_model_for_query(query, override=skill.model_name)

    logger.info(f"[Executor] LLM CALL → skill='{skill_id}' model='{model_name}'")

    # ── LLM CALL #2 ───────────────────────────────────────────────────────────
    gen = get_generator(model_name)
    result = await gen.generate(prompt=prompt, response_schema=skill.output_schema)
    logger.info(f"[Executor] Skill '{skill_id}' DONE")

    # ── Post-process (static_fix for code-generating skills) ──────────────────
    if skill.post_processor is not None:
        result = skill.post_processor(result)

    return result.model_dump()
