"""
backend_agent/models/schemas.py
─────────────────────────────────────────────────────────────────────────────
ALL Pydantic schemas for the agentic system.

WHY SEPARATE SCHEMAS?
  Pydantic models serve two purposes here:
  1. Structured output contracts for LLM calls (Gemini forces JSON via schema)
  2. Data transfer objects between Temporal activities

KEY NEW ADDITIONS vs backend_skills:
  • ToolCall          — the Orchestrator returns this to say "call tool X with args Y"
  • KPIResult         — structured KPIs read from PS statistics after simulation
  • DebugOutput       — root cause analysis for simulation errors
  • OptimizeOutput    — parameter sweep results and recommendations
  • ExecutionError    — structured error from script execution (fed back to agent)
─────────────────────────────────────────────────────────────────────────────
"""

from typing import List, Literal, Optional, Dict, Any
from pydantic import BaseModel, Field


# ══════════════════════════════════════════════════════════════════════════════
# SIMULATION MODEL PRIMITIVES
# ══════════════════════════════════════════════════════════════════════════════

class SimObject(BaseModel):
    """A Plant Simulation object (Station, Buffer, Source, Drain, etc.)"""
    type: str = Field(
        ...,
        description=(
            "Fully-qualified Plant Simulation class name INCLUDING the library prefix. "
            "Examples: 'Station', 'Buffer', 'Source', 'Drain', 'Store' for MaterialFlow; "
            "'FluidSource', 'FluidDrain', 'Tank' for Fluids; "
            "'Worker', 'WorkerPool', 'Vehicle' for Resources."
        ),
    )
    library: str = Field(
        "MaterialFlow",
        description=(
            "Which SimTalk library owns this class. Must be exactly one of: "
            "'MaterialFlow', 'Fluids', 'Resources', 'InformationFlow', 'UserInterface'. "
            "Determines the createObject class path prefix."
        ),
    )
    name: str = Field(..., description="Unique object name in the PS frame.")
    x: Optional[int] = Field(100, description="X canvas position in pixels.")
    y: Optional[int] = Field(150, description="Y canvas position in pixels.")
    capacity: Optional[int] = Field(None, description="Buffer/Store capacity if applicable.")
    procTime: Optional[float] = Field(None, description="Station process time.")
    recoveryTime: Optional[float] = Field(None, description="Station recovery time.")
    setupTime: Optional[float] = Field(None, description="Station setup time.")
    availability: Optional[float] = Field(None, description="Station availability (0-1).")
    bufferType: Optional[str] = Field(None, description="Buffer storage strategy: Queue or Stack.")


class SimConnection(BaseModel):
    """A directed material flow connection between two PS objects."""
    source: str = Field(..., description="Name of the source object.")
    target: str = Field(..., description="Name of the target object.")


# ══════════════════════════════════════════════════════════════════════════════
# TOOL CALLING — THE CORE AGENTIC PRIMITIVE
#
# WHY TOOL CALLING?
#   The Orchestrator LLM doesn't return a fixed "action" enum anymore.
#   Instead it returns a ToolCall: which tool to use and what arguments to pass.
#   This is exactly how Claude/GPT tool use works — the LLM picks a function,
#   we execute it, return the result, and ask the LLM what to do next.
#
#   Available tools and their arguments:
#   ┌─────────────────┬────────────────────────────────────────────────┐
#   │ Tool Name       │ Arguments                                      │
#   ├─────────────────┼────────────────────────────────────────────────┤
#   │ run_skill       │ skill_id: str (which skill to execute)         │
#   │ execute_scripts │ (none — uses scripts already in context)       │
#   │ get_kpis        │ (none — reads PS statistics after simulation)  │
#   │ done            │ final_answer: str (what to tell the user)      │
#   └─────────────────┴────────────────────────────────────────────────┘
# ══════════════════════════════════════════════════════════════════════════════

class ToolCall(BaseModel):
    """
    The Orchestrator LLM returns this at every step of the agentic loop.
    It selects ONE tool to call and provides the required arguments.

    This replaces the old OrchestratorDecision which had hardcoded RULE A/B/C.
    Now the LLM reasons freely about what tool to use next.
    """
    tool_name: Literal["run_skill", "execute_scripts", "get_kpis", "run_simulation", "done"] = Field(
        ...,
        description=(
            "Which tool to call next:\n"
            "  run_skill       — execute a registered skill (build_and_run, explain, review, debug, optimize)\n"
            "  execute_scripts — run SimTalk scripts already in context in Plant Simulation\n"
            "  get_kpis        — read KPI statistics from PS after simulation runs\n"
            "  run_simulation  — reset + start + wait for the PS simulation, then return object statistics\n"
            "  done            — goal is achieved, return final_answer to the user"
        ),
    )
    skill_id: Optional[str] = Field(
        None,
        description="Required when tool_name='run_skill'. Which skill to execute.",
    )
    final_answer: Optional[str] = Field(
        None,
        description="Required when tool_name='done'. The complete answer/summary to return to the user.",
    )
    reasoning: str = Field(
        ...,
        description=(
            "Step-by-step reasoning for why this tool was chosen. "
            "Think through: what was done, what succeeded, what failed, what is still needed."
        ),
    )


# ══════════════════════════════════════════════════════════════════════════════
# EXECUTION ERROR — fed back to the agent for self-correction
# ══════════════════════════════════════════════════════════════════════════════

class ExecutionError(BaseModel):
    """
    Structured error from a script execution step.

    WHY THIS EXISTS:
      In backend_skills, errors were just logged. The Orchestrator never saw them.
      Now errors are structured and injected into the agent context so the LLM
      can reason about what went wrong and call the 'debug' or 'review' skill.
    """
    script: str = Field(..., description="The SimTalk script that failed.")
    error_message: str = Field(..., description="The error message from Plant Simulation.")
    script_index: int = Field(..., description="1-based index of the failed script.")


# ══════════════════════════════════════════════════════════════════════════════
# KPI RESULT — extracted from PS statistics after simulation
# ══════════════════════════════════════════════════════════════════════════════

class StationKPI(BaseModel):
    """KPIs for a single station extracted from PS statistics."""
    name: str
    utilization_pct: Optional[float] = Field(None, description="Station utilization %")
    throughput: Optional[float] = Field(None, description="Parts processed")
    avg_wait_time: Optional[float] = Field(None, description="Average entity wait time (seconds)")
    blocked_pct: Optional[float] = Field(None, description="% time station was blocked")
    failed_pct: Optional[float] = Field(None, description="% time station was failed/down")


class KPIResult(BaseModel):
    """
    KPIs extracted from Plant Simulation statistics objects after a simulation run.

    WHY THIS EXISTS:
      The concept magazine's vision is: agent runs simulation → reads results → decides next action.
      Without KPIs, the agent can only confirm scripts ran — not whether the simulation performed well.
      This enables the "Simulate → Optimize" loop described in Section 08 of the concept magazine.
    """
    total_throughput: Optional[float] = Field(None, description="Total parts produced by all Drain objects")
    simulation_time: Optional[float] = Field(None, description="Simulated time in seconds")
    stations: List[StationKPI] = Field(default_factory=list, description="Per-station KPIs")
    bottleneck: Optional[str] = Field(None, description="Name of the highest-utilization station")
    raw_data: Dict[str, Any] = Field(default_factory=dict, description="Raw KPI values from PS")
    extraction_error: Optional[str] = Field(None, description="Error if KPI extraction partially failed")


# ══════════════════════════════════════════════════════════════════════════════
# SKILL OUTPUT SCHEMAS
# Each skill's LLM call is constrained to one of these schemas.
# The Gemini API uses the schema to force structured JSON output.
# ══════════════════════════════════════════════════════════════════════════════

class BuildAndRunOutput(BaseModel):
    """
    Output from the build_and_run skill.
    Combines planning (what objects to create) + code generation (SimTalk scripts).
    Used for CREATE / MODIFY / DELETE operations.
    """
    objects_to_create: List[SimObject] = Field(default_factory=list)
    connections_to_add: List[SimConnection] = Field(default_factory=list)
    objects_to_delete: List[str] = Field(default_factory=list)
    scripts: List[str] = Field(
        ...,
        description=(
            "Ordered list of complete, executable SimTalk 2.0 statements. "
            "Each item is a single semicolon-terminated statement. "
            "Order: deletions first → creates → connections."
        ),
    )
    description: str = Field(..., description="Human-readable plan summary.")
    explanation: str = Field(..., description="Plain-English explanation of the scripts.")


class ExplainOutput(BaseModel):
    """Output from the explain skill. Pure natural language answer."""
    answer: str = Field(
        ...,
        description="The natural-language answer to the user's question. Use markdown formatting."
    )


class IssueItem(BaseModel):
    """A single issue found during script review."""
    description: str = Field(..., description="What the issue is.")
    severity: Literal["HIGH", "MEDIUM", "LOW"] = Field(..., description="Severity level.")
    fix: str = Field(..., description="Concrete suggestion to fix this issue.")


class ReviewOutput(BaseModel):
    """
    Output from the review skill.
    The review skill audits generated SimTalk scripts BEFORE execution.
    If the orchestrator sees execution errors, it calls review to fix them AFTER.
    """
    approved: bool = Field(..., description="True if all scripts are correct and safe to execute.")
    issues: List[IssueItem] = Field(default_factory=list, description="Issues found.")
    fixed_scripts: List[str] = Field(..., description="Corrected scripts (same as input if no changes).")
    explanation: str = Field(..., description="Summary of what was checked and what was fixed.")


class DebugOutput(BaseModel):
    """
    Output from the debug skill.

    WHY THIS SKILL EXISTS:
      The concept magazine (Section 05) describes an AI that traces event logs,
      identifies circular deadlocks, and explains blocking chains.
      When execute_scripts returns errors, the orchestrator calls debug to:
      1. Understand WHAT went wrong (root cause)
      2. Suggest HOW to fix it (fix_options)
      3. Optionally generate corrected scripts (corrected_scripts)
    """
    root_cause: str = Field(..., description="The root cause of the error or deadlock.")
    chain: List[str] = Field(
        default_factory=list,
        description="The error/blocking chain step by step (e.g. Station_3 → Buffer_4 → Station_4).",
    )
    fix_options: List[str] = Field(
        default_factory=list,
        description="Concrete fix options with expected impact.",
    )
    corrected_scripts: List[str] = Field(
        default_factory=list,
        description="If the error is in the SimTalk scripts, provide corrected versions here.",
    )
    explanation: str = Field(..., description="Full explanation of what happened and why.")


class OptimizeOutput(BaseModel):
    """
    Output from the optimize skill.

    WHY THIS SKILL EXISTS:
      The concept magazine (Section 06) describes AI that autonomously runs parameter sweeps,
      configures Latin Hypercube sampling, and reports Pareto fronts.
      In our single-agent architecture, the optimize skill:
      1. Analyzes current KPIs and the user's optimization goal
      2. Recommends what parameters to change and by how much
      3. Generates SimTalk scripts to implement the recommended configuration
      The agent then executes those scripts and calls get_kpis again to measure improvement.
    """
    parameters_to_vary: List[Dict[str, Any]] = Field(
        default_factory=list,
        description="Decision variables: [{name, current_value, recommended_value, unit}]",
    )
    recommendation: str = Field(
        ...,
        description="The primary recommended configuration change with expected impact.",
    )
    scripts_to_apply: List[str] = Field(
        default_factory=list,
        description="SimTalk scripts to implement the recommended changes.",
    )
    expected_improvement: str = Field(
        ...,
        description="Expected KPI improvement if recommendation is applied (e.g. '+15% throughput').",
    )
    summary: str = Field(..., description="Overall optimization analysis summary.")


# ══════════════════════════════════════════════════════════════════════════════
# FASTAPI REQUEST/RESPONSE SCHEMAS
# ══════════════════════════════════════════════════════════════════════════════

class ChatMessage(BaseModel):
    query: str = Field(..., description="Natural language instruction from the user.")
    session_id: str = Field(..., description="Unique session identifier.")
    skill: str = Field(
        "auto",
        description="Skill hint: 'auto' lets the agent decide, or specify a skill name.",
    )


class SkillInfo(BaseModel):
    """Skill metadata for the frontend skill selector."""
    id: str
    display_name: str
    description: str
    available: bool
    executes_in_ps: bool


# ══════════════════════════════════════════════════════════════════════════════
# LEGACY COMPAT — kept so worker.py imports don't break during transition
# ══════════════════════════════════════════════════════════════════════════════

class BuildPlanOutput(BaseModel):
    """Kept for backward compatibility with 'build' skill if used."""
    objects_to_create: List[SimObject] = Field(default_factory=list)
    connections_to_add: List[SimConnection] = Field(default_factory=list)
    objects_to_delete: List[str] = Field(default_factory=list)
    description: str = Field(...)


class CodeOutput(BaseModel):
    """Kept for backward compatibility with 'code' skill if used."""
    scripts: List[str] = Field(...)
    explanation: str = Field(...)
