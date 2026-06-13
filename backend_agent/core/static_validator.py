"""
backend/core/static_validator.py
─────────────────────────────────────────────────────────────────────────────
STATIC VALIDATOR — Deterministic SimTalk Script Checker
─────────────────────────────────────────────────────────────────────────────
Extracted from the old ReviewerAgent. Replaces the 4th LLM call with fast,
deterministic regex checks and auto-fixes.

Two main functions:
  static_issues(scripts) → list[str]   — find problems (no fix)
  static_fix(result)     → result      — auto-fix known patterns in-place

No LLM involved — pure regex. Runs in <1ms.
─────────────────────────────────────────────────────────────────────────────
"""

import re
import logging

logger = logging.getLogger("static_validator")

# ── Known bad patterns — regex → human description ────────────────────────────

_BAD_PATTERNS = [
    (r"\.delete\b(?!Object)", "Use .deleteObject instead of .delete (SimTalk 1.x)"),
    (r"\.successor\s*:=", "Use Connector.connect() instead of .successor (SimTalk 1.x)"),
    (r"Connector\.createObject", "Connector has no createObject — call .connect() directly"),
    (r"\.routingStrategy", "routingStrategy does not exist on Station in PS 25.x"),
    (r"\.(predecessor|successor)\b", "predecessor/successor are not valid Connector attributes. Use succ/pred on connected objects, or query succConnector."),
    (r"\.numObjects\b", "numObjects is not a valid attribute of Frame/Model."),
    (r"\bbreak\b", "Use exitLoop instead of break in SimTalk loops."),
    # Class Library Prefix Corrections
    (r"\.MaterialFlow\.(FluidSource|FluidDrain|Pipe|Tank|Mixer|ContinuousMixer|Portioner|DePortioner|PatchMatrix|MaterialsTable)\b",
     "Fluids classes must use .Fluids.<Class> prefix instead of .MaterialFlow.<Class>"),
    (r"\.MaterialFlow\.(Method|Variable|DataTable|DataList|DataStack|DataQueue|TimeSequence|Trigger|Generator|AttributeExplorer|FileLink|FileInterface)\b",
     "InformationFlow classes must use .InformationFlow.<Class> prefix instead of .MaterialFlow.<Class>"),
    (r"\.MaterialFlow\.(Comment|Display|Chart|SankeyDiagram|CostAnalyzer|HtmlReport|Dialog|Checkbox|Button|DropDownList)\b",
     "UserInterface classes must use .UserInterface.<Class> prefix instead of .MaterialFlow.<Class>"),
    (r"\.MaterialFlow\.(Workplace|FootPath|Footpath|WorkerPool|Exporter|Broker|AGVPool|Marker|ShiftCalendar|LockoutZone)\b",
     "Resources classes must use .Resources.<Class> prefix instead of .MaterialFlow.<Class>"),
    # SingleProc correction for newer versions of PS
    (r"\.MaterialFlow\.SingleProc\b", "Use .MaterialFlow.Station instead of .MaterialFlow.SingleProc (SingleProc is deprecated/unavailable in newer PS)"),
    # str_to_obj wrapping requirements
    (r"(?<!str_to_obj\(\")(?<!str_to_obj\(')\.InformationFlow\.(Method|Variable)\b",
     "Method and Variable classes cannot accept createObject directly. Wrap with str_to_obj()"),
    (r"(?<!str_to_obj\(\")(?<!str_to_obj\(')\.UserInterface\.(Comment|Display|Chart|SankeyDiagram|CostAnalyzer|HtmlReport|Dialog|Checkbox|Button|DropDownList)\b",
     "UserInterface classes should be wrapped with str_to_obj()"),
    # Case sensitivity
    (r"\bString\s*\(", "Use lowercase 'string()' instead of capitalized 'String()' for type conversion"),
]

# ── Auto-fixable patterns — regex → replacement ────────────────────────────────
# Applied in order; simple substitutions only.

_AUTO_FIXES = [
    # .delete → .deleteObject (only when not already .deleteObject)
    (r"\.delete\b(?!Object)", ".deleteObject"),
    # String( → string(
    (r"\bString\s*\(", "string("),
    # break → exitLoop (inside loops only — best effort)
    (r"\bbreak\b", "exitLoop"),
    # MaterialFlow.FluidSource etc → Fluids.FluidSource
    (r"\.MaterialFlow\.(FluidSource|FluidDrain|Pipe|Tank|Mixer|ContinuousMixer|Portioner|DePortioner|PatchMatrix|MaterialsTable)\b",
     lambda m: f".Fluids.{m.group(1)}"),
    # MaterialFlow.Workplace etc → Resources.Workplace
    (r"\.MaterialFlow\.(Workplace|FootPath|Footpath|WorkerPool|Exporter|Broker|AGVPool|Marker|ShiftCalendar|LockoutZone)\b",
     lambda m: f".Resources.{m.group(1)}"),
    # MaterialFlow.Comment etc → UserInterface.Comment
    (r"\.MaterialFlow\.(Comment|Display|Chart|SankeyDiagram|CostAnalyzer|HtmlReport|Dialog|Checkbox|Button|DropDownList)\b",
     lambda m: f".UserInterface.{m.group(1)}"),
    # MaterialFlow.Method etc → InformationFlow.Method
    (r"\.MaterialFlow\.(Method|Variable|DataTable|DataList|DataStack|DataQueue|TimeSequence|Trigger|Generator|AttributeExplorer|FileLink|FileInterface)\b",
     lambda m: f".InformationFlow.{m.group(1)}"),
    # MaterialFlow.SingleProc → MaterialFlow.Station (SingleProc is not available in newer PS)
    (r"\.MaterialFlow\.SingleProc\b", ".MaterialFlow.Station"),
]


def static_issues(scripts: list[str]) -> list[str]:
    """
    Run fast regex checks on a list of SimTalk scripts.
    Returns a list of human-readable issue descriptions.
    Does NOT modify the scripts.
    """
    issues = []
    for i, script in enumerate(scripts, 1):
        for pattern, msg in _BAD_PATTERNS:
            if re.search(pattern, script):
                issues.append(f"Script {i}: {msg} — '{script[:80]}'")
    return issues


def static_fix(scripts: list[str]) -> list[str]:
    """
    Auto-fix known bad patterns in SimTalk scripts.
    Returns a new list of fixed scripts.
    Simple substitution only — does not understand semantics.
    """
    fixed = []
    for script in scripts:
        s = script
        for pattern, replacement in _AUTO_FIXES:
            if callable(replacement):
                s = re.sub(pattern, replacement, s)
            else:
                s = re.sub(pattern, replacement, s)
        fixed.append(s)
    return fixed


def validate_and_fix(scripts: list[str]) -> tuple[list[str], list[str]]:
    """
    Run static checks, auto-fix what can be fixed, then re-check.
    Returns (fixed_scripts, remaining_issues).
    """
    # First pass: find issues
    before_issues = static_issues(scripts)
    if before_issues:
        logger.warning(f"[StaticValidator] Found {len(before_issues)} issues before fix")

    # Auto-fix
    fixed = static_fix(scripts)

    # Re-check after fix
    remaining = static_issues(fixed)
    if remaining:
        logger.warning(f"[StaticValidator] {len(remaining)} issues remain after auto-fix")
    else:
        logger.info("[StaticValidator] ✅ All scripts pass after auto-fix")

    return fixed, remaining
