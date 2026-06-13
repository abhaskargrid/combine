"""
backend_agent/skills/registry.py
─────────────────────────────────────────────────────────────────────────────
SKILL REGISTRY — Dynamically discovers and registers all skills.

HOW SKILLS WORK:
  Each skill is a folder under backend_agent/skills/ containing a skill.md file.
  The skill.md has YAML front matter (metadata) + the prompt template body.

  At runtime, the registry:
    1. Scans all subdirectories for skill.md files
    2. Parses front matter (id, display_name, model_name, output_schema, etc.)
    3. Maps output_schema name → actual Pydantic class from models.schemas
    4. Creates a Skill dataclass and registers it by ID

  This means adding a new skill is as simple as:
    • Create a folder: skills/my_skill/
    • Write skill.md with front matter + prompt
    • The registry picks it up automatically — no code changes needed

WHAT CHANGED vs backend_skills/skills/registry.py:
  • Maps new schemas: DebugOutput, OptimizeOutput
  • Post-processors: debug + optimize now also get static_fix if they produce scripts
─────────────────────────────────────────────────────────────────────────────
"""

from __future__ import annotations

import os
import re
import logging
from dataclasses import dataclass
from typing import Callable, Optional, Any
from pydantic import BaseModel

import models.schemas as schemas

logger = logging.getLogger("skill_registry")


@dataclass
class Skill:
    """Configuration for a single skill."""
    id: str                                     # "build_and_run", "explain", etc.
    display_name: str                           # Shown in the frontend skill selector
    description: str                            # Tooltip text
    system_prompt_template: str                 # The raw prompt template (with {placeholders})
    output_schema: type[BaseModel]              # Pydantic schema — forces structured LLM output
    model_name: str = "gemini-2.5-flash"        # Default: flash for speed
    executes_in_ps: bool = False                # Whether this skill's output runs in PS
    post_processor: Optional[Callable] = None   # Applied to LLM output (e.g. static_fix)
    filepath: str = ""                          # Absolute path to skill.md (for Tier 3 loading)
    available: bool = True                      # False for skills not yet implemented


# Global registry
_REGISTRY: dict[str, Skill] = {}


def register_skill(skill: Skill) -> None:
    _REGISTRY[skill.id] = skill
    logger.info(f"[SkillRegistry] Registered: {skill.id} (from {skill.filepath})")


def get_skill(skill_id: str) -> Skill:
    """Get a skill by ID. Always reloads to pick up prompt changes without restart."""
    load_all_skills()
    if skill_id not in _REGISTRY:
        available = list(_REGISTRY.keys())
        raise ValueError(f"Skill '{skill_id}' not found. Available: {available}")
    return _REGISTRY[skill_id]


def list_available_skills() -> list[Skill]:
    if not _REGISTRY:
        load_all_skills()
    return list(_REGISTRY.values())


def list_active_skills() -> list[Skill]:
    if not _REGISTRY:
        load_all_skills()
    return [s for s in _REGISTRY.values() if s.available]


def _parse_front_matter(content: str) -> tuple[dict[str, Any], str]:
    """Parse YAML-like --- front matter from skill.md content."""
    metadata = {}
    body = content
    if content.startswith("---"):
        parts = content.split("---", 2)
        if len(parts) >= 3:
            fm_text = parts[1]
            body = parts[2].strip()
            for line in fm_text.splitlines():
                line = line.strip()
                if line and ":" in line:
                    key, val = line.split(":", 1)
                    key = key.strip()
                    val = val.strip().strip('"').strip("'")
                    if val.lower() == "true":
                        metadata[key] = True
                    elif val.lower() == "false":
                        metadata[key] = False
                    else:
                        metadata[key] = val
    return metadata, body


def _post_process_code(result: Any) -> Any:
    """Apply static_fix to scripts in code-generating skill outputs."""
    try:
        from core.static_validator import static_fix
        if hasattr(result, "scripts") and result.scripts:
            result.scripts = static_fix(result.scripts)
        if hasattr(result, "fixed_scripts") and result.fixed_scripts:
            result.fixed_scripts = static_fix(result.fixed_scripts)
        if hasattr(result, "scripts_to_apply") and result.scripts_to_apply:
            result.scripts_to_apply = static_fix(result.scripts_to_apply)
        if hasattr(result, "corrected_scripts") and result.corrected_scripts:
            result.corrected_scripts = static_fix(result.corrected_scripts)
    except Exception as e:
        logger.warning(f"[SkillRegistry] static_fix failed: {e}")
    return result


def load_all_skills() -> None:
    """Discover and register all skills from subdirectories containing skill.md."""
    skills_dir = os.path.dirname(os.path.abspath(__file__))
    logger.info(f"[SkillRegistry] Scanning: {skills_dir}")
    _REGISTRY.clear()

    # Skills that post-process their output to fix common SimTalk errors
    post_processors = {
        "build_and_run": _post_process_code,
        "review": _post_process_code,
        "debug": _post_process_code,
        "optimize": _post_process_code,
    }

    for name in sorted(os.listdir(skills_dir)):
        sub_dir = os.path.join(skills_dir, name)
        if not os.path.isdir(sub_dir):
            continue
        skill_file = os.path.join(sub_dir, "skill.md")
        if not os.path.isfile(skill_file):
            continue

        try:
            with open(skill_file, "r", encoding="utf-8") as f:
                content = f.read()

            metadata, body = _parse_front_matter(content)
            skill_id = metadata.get("id", name)

            schema_name = metadata.get("output_schema")
            if not schema_name:
                logger.warning(f"[SkillRegistry] Skill '{skill_id}' has no output_schema. Skipping.")
                continue

            output_schema = getattr(schemas, schema_name, None)
            if not output_schema:
                logger.warning(
                    f"[SkillRegistry] Schema '{schema_name}' not found in models.schemas. "
                    f"Skipping skill '{skill_id}'."
                )
                continue

            skill = Skill(
                id=skill_id,
                display_name=metadata.get("display_name", skill_id.capitalize()),
                description=metadata.get("description", ""),
                system_prompt_template=body,
                output_schema=output_schema,
                model_name=metadata.get("model_name", "gemini-2.5-flash"),
                executes_in_ps=metadata.get("executes_in_ps", False),
                post_processor=post_processors.get(skill_id),
                filepath=skill_file,
                available=metadata.get("available", True),
            )
            register_skill(skill)

        except Exception as e:
            logger.exception(f"[SkillRegistry] Failed to load skill from {skill_file}: {e}")


# Load on import
load_all_skills()
