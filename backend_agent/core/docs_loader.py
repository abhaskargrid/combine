"""
backend/core/docs_loader.py
─────────────────────────────────────────────────────────────────────────────
Loads README.md and SIMTALK_REFERENCE.md from the workspace root once and
caches them. Loaded dynamically so agents get the correct, extensive reference docs.
─────────────────────────────────────────────────────────────────────────────
"""

import logging
import os

logger = logging.getLogger("docs_loader")

# Workspace root is two levels up from this file's folder (backend/core/)
_WORKSPACE_ROOT = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "..")
)

# Local docs directory inside backend/core/
_LOCAL_DOCS_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "docs")
)

_readme: str = ""
_simtalk_ref: str = ""
_shared_context: str = ""
_loaded: bool = False


def _load() -> None:
    global _readme, _simtalk_ref, _shared_context, _loaded
    if _loaded:
        return

    # Load workspace-level documentation
    for attr, filename in [("_readme", "README.md"), ("_simtalk_ref", "SIMTALK_REFERENCE.md")]:
        path = os.path.join(_WORKSPACE_ROOT, filename)
        try:
            with open(path, "r", encoding="utf-8") as f:
                globals()[attr] = f.read()
            logger.info(f"[Docs] Loaded workspace doc {filename} ({len(globals()[attr])} chars)")
        except FileNotFoundError:
            logger.warning(f"[Docs] Workspace doc {filename} not found at {path} — using empty.")

    # Load local shared context
    shared_path = os.path.join(_LOCAL_DOCS_DIR, "shared_context.md")
    try:
        with open(shared_path, "r", encoding="utf-8") as f:
            _shared_context = f.read()
        logger.info(f"[Docs] Loaded local shared_context.md ({len(_shared_context)} chars)")
    except FileNotFoundError:
        logger.warning(f"[Docs] local shared_context.md not found at {shared_path} — using empty.")

    _loaded = True


def get_readme() -> str:
    _load()
    return _readme


def get_simtalk_ref() -> str:
    _load()
    return _simtalk_ref


def get_shared_context() -> str:
    _load()
    return _shared_context


def get_build_rules() -> str:
    return get_readme()


def get_simtalk_code() -> str:
    return get_simtalk_ref()


def get_build_and_run_docs() -> str:
    _load()
    return (
        "=== OBJECT PLANNING RULES ===\n"
        + _readme
        + "\n\n=== SIMTALK CODE GENERATION RULES ===\n"
        + _simtalk_ref
    )


def get_combined_docs() -> str:
    return get_build_and_run_docs()


def get_docs_for_skill(skill_id: str) -> str:
    """
    Returns the appropriate reference docs for a given skill.
    Reduces prompt size by only loading what's needed.
    """
    mapping = {
        "build": get_build_rules,
        "code": get_simtalk_code,
        "build_and_run": get_build_and_run_docs,
        "auto": get_build_and_run_docs,
        "explain": lambda: "",   # explain only needs current_state
        "review": lambda: "",    # review only needs current_state
        "debug": get_simtalk_code,
        "optimize": lambda: "",
    }
    fn = mapping.get(skill_id, lambda: "")
    return fn()
