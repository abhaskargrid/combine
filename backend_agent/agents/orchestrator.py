"""
backend_agent/agents/orchestrator.py
─────────────────────────────────────────────────────────────────────────────
ORCHESTRATOR — The Brain of the Agentic Loop

Called once per iteration. Receives everything done so far and decides
which tool to call next. No hardcoded rules — pure LLM reasoning.

LLM CALL #1 per loop iteration.
Output schema: ToolCall
─────────────────────────────────────────────────────────────────────────────
"""

import logging

from core.gemini_client import get_generator, select_model_for_query
from models.schemas import ToolCall

logger = logging.getLogger("orchestrator")

# ── Available tools shown to the LLM ─────────────────────────────────────────

_TOOL_DESCRIPTIONS = """
AVAILABLE TOOLS:
────────────────────────────────────────────────────────
Tool: run_skill
  Purpose: Execute a specialist skill (LLM call → structured output)
  Argument: skill_id — one of:
    • "build_and_run"  → CREATE / MODIFY / DELETE objects + generate SimTalk scripts.
                          Use when the user wants to add, change, or remove objects.
    • "explain"        → Answer QUESTIONS about the model, results, or changes.
                          Use when no PS changes are needed.
    • "review"         → Audit SimTalk scripts for correctness BEFORE or AFTER execution.
                          Use before execution to pre-validate, or AFTER execution fails
                          with script-level mistakes (wrong syntax, wrong attribute names).
    • "debug"          → Trace simulation logic errors, deadlocks, blocking chains.
                          Use when execution fails with SIMULATION errors (not syntax errors).
    • "optimize"       → Analyze KPIs and recommend parameter changes + generate fix scripts.
                          Use when user wants to improve performance metrics.

Tool: execute_scripts
  Purpose: Run SimTalk scripts in context inside Plant Simulation via COM.
  When: After build_and_run (or optimize/debug) has generated scripts ready to execute.
  Arguments: none (uses scripts already in accumulated context)

Tool: run_simulation
  Purpose: Reset + start the PS EventController, wait for it to finish, then return
           per-object statistics (utilization, throughput, buffer fill, etc.).
  When: The user says "run the simulation", "simulate", "show me results", or any
        phrasing that implies running the simulation and seeing output.
  Arguments: none (uses the objects already on the canvas)

Tool: get_kpis
  Purpose: Read KPI statistics from Plant Simulation after a simulation run.
  When: After run_simulation succeeds AND the user's goal involves performance metrics.
  Arguments: none

Tool: done
  Purpose: Signal goal is fully achieved.
  Argument: final_answer — complete response to return to the user.
────────────────────────────────────────────────────────
"""


def _format_step_history(agent_trace: list[dict]) -> str:
    if not agent_trace:
        return "  No steps taken yet — this is the first iteration."

    lines = []
    for i, step in enumerate(agent_trace, 1):
        tool = step.get("tool", "?")
        status = step.get("status", "?")
        output = step.get("output", {})

        lines.append(f"\nStep {i}: [{status.upper()}] tool='{tool}'")

        if tool == "run_skill":
            skill = step.get("skill_id", "?")
            lines.append(f"  Skill: {skill}")
            if "description" in output:
                lines.append(f"  Plan: {str(output['description'])[:120]}")
            if "scripts" in output:
                n = len(output["scripts"])
                lines.append(f"  Scripts generated: {n}")
                for j, s in enumerate(output["scripts"][:2], 1):
                    lines.append(f"    [{j}] {s[:100]}{'...' if len(s) > 100 else ''}")
            if "answer" in output:
                lines.append(f"  Answer: {str(output['answer'])[:150]}")
            if "root_cause" in output:
                lines.append(f"  Root cause: {str(output['root_cause'])[:150]}")
            if "recommendation" in output:
                lines.append(f"  Recommendation: {str(output['recommendation'])[:150]}")

        elif tool == "execute_scripts":
            log = output.get("log", [])
            success_count = sum(1 for l in log if "✅" in l)
            fail_count = sum(1 for l in log if "❌" in l)
            lines.append(f"  Result: {success_count} succeeded, {fail_count} failed")
            for l in log:
                if "❌" in l:
                    lines.append(f"  ❌ FAILED: {l[:200]}")

        elif tool == "get_kpis":
            bottleneck = output.get("bottleneck", "unknown")
            throughput = output.get("total_throughput", "N/A")
            lines.append(f"  Throughput: {throughput}")
            lines.append(f"  Bottleneck: {bottleneck}")
            for s in output.get("stations", [])[:3]:
                lines.append(f"  Station {s.get('name')}: util={s.get('utilization_pct')}%")

    return "\n".join(lines)


def _format_execution_errors(agent_trace: list[dict]) -> str:
    """Extract all errors from trace — injected as a dedicated section so the LLM can't miss them."""
    errors = []
    for step in agent_trace:
        if step.get("status") == "error":
            tool = step.get("tool", "?")
            for line in step.get("output", {}).get("log", []):
                if "❌" in line:
                    errors.append(f"  [{tool}] {line[:200]}")
    return "\n".join(errors) if errors else "  None — all steps completed successfully so far."


async def run_orchestrator(
    query: str,
    current_state: dict,
    agent_trace: list[dict],
    context: dict,
    user_skill_hint: str = "auto",
) -> ToolCall:
    """
    Decide what tool to call next.

    LLM CALL #1: gemini-2.5-flash or pro based on query complexity.
    Returns: ToolCall with tool_name, skill_id (if run_skill), reasoning.
    """
    tools_used = [step.get("tool", "") for step in agent_trace]
    step_num = len(agent_trace) + 1

    objects = current_state.get("objects", [])
    state_summary = (
        f"Objects ({len(objects)}): {[o['name'] for o in objects[:10]]}{'...' if len(objects) > 10 else ''}\n"
        f"Connections: {len(current_state.get('connections', []))}"
    )

    context_items = []
    if "scripts" in context:
        n = len(context["scripts"]) if isinstance(context["scripts"], list) else "?"
        context_items.append(f"scripts: {n} ready to execute")
    if "description" in context:
        context_items.append(f"plan: {str(context['description'])[:80]}")
    if "answer" in context:
        context_items.append("explain answer: ready")
    if "kpis" in context:
        context_items.append("kpis: extracted")
    if "root_cause" in context:
        context_items.append("debug analysis: ready")
    if "recommendation" in context:
        context_items.append("optimize recommendation: ready")
    context_summary = ", ".join(context_items) if context_items else "empty"

    skill_hint_note = ""
    if user_skill_hint and user_skill_hint != "auto":
        skill_hint_note = (
            f"\nUSER SKILL PREFERENCE: '{user_skill_hint}'. "
            f"Prefer this skill if appropriate, but use judgment."
        )

    prompt = f"""
You are the central AI of AI Harness — an intelligent copilot for Siemens Plant Simulation.
You control a single agentic loop that achieves the user's goal by calling tools.

═══════════════════════════════════════════════════════════
USER GOAL: "{query}"
{skill_hint_note}

CURRENT ITERATION: Step {step_num}
TOOLS USED SO FAR: {tools_used if tools_used else ["none yet"]}
═══════════════════════════════════════════════════════════

PLANT SIMULATION STATE:
{state_summary}

ACCUMULATED CONTEXT:
{context_summary}

STEP HISTORY (tool calls + results):
{_format_step_history(agent_trace)}

ACTIVE ERRORS (unresolved — must fix before calling 'done'):
{_format_execution_errors(agent_trace)}

{_TOOL_DESCRIPTIONS}

═══════════════════════════════════════════════════════════
DECIDE: Which ONE tool to call next?

THINK STEP BY STEP:
1. What is the user's goal?
2. What has been done and did it succeed?
3. Are there unresolved errors? If yes → fix them first (review or debug).
4. What is the logical next step?
5. Is the goal fully achieved? → use 'done'.

CONSTRAINTS:
  • Do NOT call execute_scripts if no scripts are in context.
  • Do NOT call 'done' if there are unresolved execution errors.
  • Do NOT repeat a tool that already succeeded (unless fixing an error).
  • Script syntax errors (unknown identifier, wrong type) → run_skill/review
  • Simulation logic errors (deadlock, blocking) → run_skill/debug
  • "run the simulation" / "simulate" / "show results" → run_simulation (NOT execute_scripts)
  • Question asked + explain ran → done
  • build_and_run ran + execute_scripts succeeded → run_skill/explain OR run_simulation OR done
  • run_simulation succeeded → run_skill/explain (summarize results) OR done
  • Maximum 12 steps — be efficient.
═══════════════════════════════════════════════════════════

Return JSON matching the ToolCall schema with your reasoning.
""".strip()

    model_name = select_model_for_query(query)
    gen = get_generator(model_name)

    logger.info(f"[Orchestrator] Step {step_num} | tools_used={tools_used} | model={model_name}")

    decision = await gen.generate(prompt=prompt, response_schema=ToolCall)

    logger.info(
        f"[Orchestrator] → tool={decision.tool_name} "
        f"skill={decision.skill_id} | {decision.reasoning[:100]}"
    )
    return decision
