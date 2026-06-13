# backend_agent — Fully Agentic AI Harness

## How This Differs from `backend_skills`

| | `backend_skills` (old) | `backend_agent` (new) |
|---|---|---|
| Orchestrator routing | Hardcoded RULE A/B/C | LLM reasons freely with full error context |
| Error handling | Script failures logged, never fed back | Errors go into agent context → self-correction |
| Tool calling | "action enum" decision schema | Real tool definitions with structured inputs/outputs |
| Loop termination | Fixed rules | LLM decides when goal is achieved |
| Missing skills | Debug/Optimize schemas exist but no skill.md | Debug + Optimize skills fully implemented |
| KPI extraction | Not implemented | `get_kpi_activity` reads PS statistics |
| Model selection | Always flash | Flash for simple tasks, Pro for complex reasoning |

## Architecture

```
User Query
    │
    ▼
FastAPI (main.py)
    │  starts workflow
    ▼
Temporal: CopilotWorkflow   ← durable, retryable loop
    │
    ├─ [Step 0] get_ps_state_activity        ← read current PS canvas
    │
    └─ while not done (max 12 steps):
         │
         ├─ run_orchestrator_activity         ← LLM TOOL CALL #1
         │   Orchestrator sees:               (decides what to do next)
         │   • user goal
         │   • what was done + results
         │   • errors from last step
         │   • available tools
         │   Returns: ToolCall(tool_name, arguments)
         │
         ├─ TOOL: run_skill                   ← LLM TOOL CALL #2
         │   • build_and_run  → plan + SimTalk scripts
         │   • explain        → natural language answer
         │   • review         → audit + fix scripts
         │   • debug          → trace errors, find root cause
         │   • optimize       → parameter sweep recommendations
         │
         ├─ TOOL: execute_scripts             ← COM call to Plant Simulation
         │   Runs SimTalk in PS, returns success/failure per script
         │
         ├─ TOOL: get_kpis                    ← reads PS statistics objects
         │   Returns throughput, utilization, WIP after simulation
         │
         └─ TOOL: done                        ← LLM says "goal achieved"

```

## Key Files

```
backend_agent/
├── README.md                    ← this file
├── main.py                      ← FastAPI app (same API surface as backend_skills)
├── worker.py                    ← Temporal worker (registers all activities)
├── start_all.py                 ← starts Temporal + FastAPI + Worker
│
├── core/                        ← shared infrastructure (copied + improved)
│   ├── gemini_client.py         ← Gemini client (adds model selection logic)
│   ├── ps_session.py            ← COM singleton (unchanged from backend_skills)
│   ├── docs_loader.py           ← shared SimTalk reference docs
│   └── static_validator.py     ← post-processor for generated scripts
│
├── models/
│   └── schemas.py               ← ALL Pydantic schemas incl. ToolCall, KPIResult
│
├── tools/                       ← TOOL DEFINITIONS (the core of the agentic system)
│   ├── __init__.py
│   ├── registry.py              ← ToolRegistry: maps tool_name → handler function
│   ├── tool_executor.py         ← dispatches ToolCall to the right handler
│   │
│   ├── ps_tools.py              ← Plant Simulation tools
│   │   • execute_scripts_tool   ← runs SimTalk in PS
│   │   • get_ps_state_tool      ← scans PS canvas
│   │   • get_kpis_tool          ← reads PS statistics (NEW)
│   │
│   └── skill_tools.py           ← LLM skill tools
│       • run_skill_tool         ← calls any registered skill via ExecutorAgent
│
├── skills/                      ← skill definitions (prompt templates)
│   ├── __init__.py
│   ├── registry.py              ← SkillRegistry (same pattern as backend_skills)
│   ├── build_and_run/skill.md   ← Build + Generate SimTalk
│   ├── explain/skill.md         ← Natural language Q&A
│   ├── review/skill.md          ← Script audit + fix
│   ├── debug/skill.md           ← NEW: Error trace + root cause
│   └── optimize/skill.md        ← NEW: Parameter sweep recommendations
│
├── agents/
│   ├── orchestrator_agent.py    ← THE BRAIN: LLM picks next tool (no rules)
│   └── executor_agent.py        ← runs any skill (single LLM call per skill)
│
├── activities/
│   ├── agent_activities.py      ← Temporal wrappers for orchestrator + skill execution
│   └── ps_activities.py         ← Temporal wrappers for PS tools + KPI extraction
│
└── workflows/
    └── copilot_workflow.py      ← Temporal agentic loop (uses tool registry)
```
