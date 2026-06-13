# AI Harness — Backend Agent: Complete Reference

> **Architecture**: Single agent + multiple skills (NOT multi-agent).  
> One LLM loop (Orchestrator) decides what to do. Specialist skills (LLMs) do the work.  
> Plant Simulation is driven via COM from the Worker process.

---

## 1. Directory Map — Every File and What It Does

```
backend_agent/
│
├── main.py                        # FastAPI REST server (entry point for the UI)
├── worker.py                      # Temporal worker (entry point for PS COM access)
├── start_all.py                   # Starts Temporal, worker, and FastAPI together
│
├── agents/
│   ├── orchestrator.py            # LLM CALL #1 — "What tool do I call next?"
│   └── executor.py                # LLM CALL #2 — "Run this skill and produce output"
│
├── activities/
│   ├── llm_activities.py          # Temporal wrappers for orchestrator + executor
│   └── ps_activities.py           # Temporal wrappers for all COM / Plant Sim calls
│
├── workflows/
│   └── copilot_workflow.py        # The agentic loop (Temporal workflow)
│
├── core/
│   ├── ps_session.py              # Plant Simulation COM singleton (ONE per process)
│   ├── gemini_client.py           # Gemini LLM client (handles structured output)
│   └── static_validator.py        # SimTalk script post-processor (fixes common errors)
│
├── skills/
│   ├── registry.py                # Scans skills/ folder, registers all skills by ID
│   ├── build_and_run/skill.md     # Prompt for CREATE/MODIFY/DELETE + code generation
│   ├── explain/skill.md           # Prompt for answering questions about the model
│   ├── review/skill.md            # Prompt for script auditing (pre/post execution)
│   ├── debug/skill.md             # Prompt for deadlock/blocking analysis
│   └── optimize/skill.md          # Prompt for KPI analysis + parameter recommendations
│
└── models/
    └── schemas.py                 # All Pydantic schemas (LLM output contracts + API types)
```

---

## 2. Request Flow — What Happens When You Send a Query

### Entry Point: `main.py` (FastAPI)

```
POST /api/v1/chat/message  { query, session_id, skill }
```

1. **main.py** receives the HTTP request.
2. Parses the skill hint (e.g., "Builder Agent: ..." → skill=`build_and_run`).
3. Starts a **Temporal Workflow** (`CopilotWorkflow`) with `{session_id, query, skill}`.
4. Returns `{workflow_id}` immediately — the frontend polls for results.

```
GET /api/v1/chat/status/{workflow_id}
```

5. **main.py** queries Temporal for workflow status.
6. When the workflow is `COMPLETED`, returns the result `{answer, description, kpis, ...}`.

---

## 3. The Agentic Loop — `copilot_workflow.py`

The workflow is the **brain of the system**. It runs in a loop until the Orchestrator says `"done"`.

```
Temporal Workflow: CopilotWorkflow
─────────────────────────────────────
Step 0:  get_ps_state_activity()       → Read what's on the PS canvas right now
         ↓ Returns: {objects, connections, frame_path}

LOOP (max 12 iterations):
  Step N.1: run_orchestrator_activity(query, state, history, context)
             → LLM CALL #1: "What tool do I call next?"
             → Returns: ToolCall {tool_name, skill_id, reasoning}

  Step N.2: Dispatch based on tool_name:
    ├── "run_skill"         → run_skill_activity(skill_id, query, state)
    │                          → LLM CALL #2: run the skill, return structured output
    ├── "execute_scripts"   → execute_scripts_activity(scripts, plan, frame_path)
    │                          → COM CALL: ps.ExecuteSimTalk() each script
    ├── "run_simulation"    → run_simulation_activity()          ← NEW
    │                          → COM CALL: reset + start EventController, wait, collect stats
    ├── "get_kpis"          → get_kpi_activity()
    │                          → COM CALL: read PS statistics objects
    └── "done"              → Break loop, return final_answer to user

END:  Return {answer, description, kpis, agent_trace}
```

**Key insight**: The Orchestrator LLM sees the entire history (what tools ran, what succeeded/failed) and picks the next tool. There are **no hardcoded routing rules** — the LLM reasons freely.

---

## 4. Tool Calling — Where It Happens and Why

### Tool #1 — `run_skill` (LLM Call)

**Where**: `activities/llm_activities.py` → `run_skill_activity()` → `agents/executor.py` → `run_executor()`

**What**: Calls a skill's prompt template with context, gets structured output from Gemini.

**Why tool calling?**: Instead of one giant LLM call, each specialist skill has a focused prompt and Pydantic schema. This forces the LLM to return structured JSON (e.g., `BuildAndRunOutput` with `scripts: list[str]`).

**How the prompt is assembled** (in `executor.py`):
```python
substitutions = {
    "query":          user query,
    "state_json":     current canvas objects as JSON,
    "frame_path":     ".Models.Model" (PS frame path),
    "next_x":         next free canvas X position,
    "position_grid":  grid of available positions for new objects,
    "error_context":  any failed scripts from previous step,
    "kpi_context":    KPIs if extracted,
    ...
}
prompt = skill.system_prompt_template.format(**substitutions)
result = gemini.generate(prompt, response_schema=skill.output_schema)
```

**Skills and their output schemas**:

| Skill ID | When Used | Output Schema |
|---|---|---|
| `build_and_run` | CREATE/MODIFY/DELETE objects | `BuildAndRunOutput` → `scripts: list[str]` |
| `explain` | Questions about the model | `ExplainOutput` → `answer: str` |
| `review` | Check scripts before/after execution | `ReviewOutput` → `fixed_scripts: list[str]` |
| `debug` | Simulation errors, deadlocks | `DebugOutput` → `corrected_scripts: list[str]` |
| `optimize` | Performance improvement | `OptimizeOutput` → `scripts_to_apply: list[str]` |

---

### Tool #2 — `execute_scripts` (COM Call)

**Where**: `activities/ps_activities.py` → `execute_scripts_activity()`

**What**: Takes `scripts: list[str]` from context, runs each via `ps.ExecuteSimTalk(script)`.

**Why separate from `run_skill`?**: The LLM (skill) generates the scripts in step N. The COM execution is step N+1. This separation means:
- The Orchestrator can insert a **review** step between generation and execution.
- Failures are captured per-script and fed back to the Orchestrator for self-correction.

**Error feedback loop**:
```
execute_scripts fails:
  → context["last_execution_error"] = { "failed_scripts": [...], "error_count": N }
  → Next Orchestrator iteration sees this error
  → Orchestrator calls run_skill/review or run_skill/debug
  → Fixed scripts replace the old ones
  → execute_scripts is called again
```

---

### Tool #3 — `run_simulation` (COM Call) — NEW

**Where**: `activities/ps_activities.py` → `run_simulation_activity()`

**What**: Triggered when user says "run the simulation / simulate / show me output."

**How it works**:
1. `EventController.reset;` — reset sim state
2. `EventController.End := 28800;` — set 8 hours end time
3. `EventController.RealTime := false;` — max speed
4. `EventController.start;` — start
5. Poll `EventController.IsRunning` until `False` (60s wall-clock safety timeout)
6. Read per-object stats: `statWorkingPortion`, `statNumIn`, `capacity`, etc.

**Returns**: `{success, message, results: {ObjectName: {class, working_pct, throughput, ...}}, throughput}`

**Why this is new**: Previously only `plant_sim_setup_and_run_cli.py` could run the simulation. Now it's a proper agentic tool the Orchestrator can call.

---

### Tool #4 — `get_kpis` (COM Call)

**Where**: `activities/ps_activities.py` → `get_kpi_activity()`

**What**: Reads PS statistics objects after a simulation run.

**Difference from `run_simulation`**:
- `run_simulation` — **triggers** the run AND reads stats
- `get_kpis` — only **reads** stats (assumes simulation already ran)

---

### Tool #5 — `get_ps_state` (COM Call, always first)

**Where**: `activities/ps_activities.py` → `get_ps_state_activity()` → `core/ps_session.py` → `scan_ps_state()`

**What**: Scans the live PS canvas via `frame.numNodes` + `frame.node(i).name/class/XPos/YPos`.

**When**: Always called as **Step 0** of every workflow, and again after `execute_scripts` succeeds.

---

## 5. COM Singleton — `core/ps_session.py`

**The most critical file in the system.** Holds ONE Plant Simulation COM object for the entire lifetime of the worker process.

```python
_ps     # The win32com COM object
_frame  # ".Models.Model" (the canvas frame path)
_state  # In-memory snapshot of {objects, connections}
```

### `get_ps()` — How PS is Initialised

```
get_ps() called:
  ├── If _ps is cached:
  │     ├── Health check: _ps.GetValue(f"{_frame}.name")
  │     │     ├── OK → return cached (_ps, _frame)
  │     │     └── FAIL → try re-discovering frame on same COM object
  │     │           ├── Frame found → update _frame, return (_ps, _frame)
  │     │           └── Not found → _ps = None (will re-init below)
  │
  └── If _ps is None:
        ├── Try GetActiveObject(progid)  → attach to existing running PS
        └── If not found → Dispatch(progid)  → launch NEW PS instance
              ↓
              NewModel() → create empty canvas
              _discover_frame() → find ".Models.Model"
              Return (_ps, _frame)
```

**Why `GetActiveObject` matters**: Plant Simulation does NOT always register itself in the Windows Running Object Table (ROT), so `GetActiveObject` can fail even when PS is open. This is why `Dispatch()` may open a new instance.

**Fix applied**: `reset_state()` no longer clears `_ps` and `_frame`. Resetting the API session state now only clears the in-memory object list — the COM connection stays alive and pointing to the same PS window.

---

## 6. Skills Registry — `skills/registry.py`

Every skill is a **folder** under `skills/` containing a `skill.md` file.

`skill.md` has YAML front matter + the prompt template body:
```yaml
---
id: build_and_run
display_name: "Build & Run"
output_schema: BuildAndRunOutput
model_name: gemini-2.5-flash
executes_in_ps: true
---
You are a Plant Simulation expert...
Use frame path: {frame_path}
Canvas grid positions for new objects:
{position_grid}
```

**Adding a new skill**: Create `skills/my_skill/skill.md` with the front matter. The registry picks it up automatically. No code changes needed.

---

## 7. Complete Flow Examples

### Example A: "Create a two-station assembly with source, drain, and one buffer between stations"

```
Step 0:  get_ps_state_activity()
         → PS is empty: {objects: [], connections: []}

Step 1:  run_orchestrator_activity(query, state={empty})
         → Orchestrator: "Need to build. Call run_skill/build_and_run"
         → ToolCall {tool_name: "run_skill", skill_id: "build_and_run"}

Step 2:  run_skill_activity("build_and_run", query, state)
         → executor.py builds prompt with:
              frame_path = ".Models.Model"
              position_grid = "Object 1: x=100,y=150 | Object 2: x=300,y=150 | ..."
         → Gemini returns BuildAndRunOutput:
              objects_to_create: [Source_1, Station_1, Buffer_1, Station_2, Drain_1]
              scripts: [
                ".MaterialFlow.Source.createObject(.Models.Model, 100, 150, 'Source_1');",
                ".MaterialFlow.Station.createObject(.Models.Model, 300, 150, 'Station_1');",
                ".MaterialFlow.Buffer.createObject(.Models.Model, 500, 150, 'Buffer_1');",
                ".MaterialFlow.Station.createObject(.Models.Model, 700, 150, 'Station_2');",
                ".MaterialFlow.Drain.createObject(.Models.Model, 900, 150, 'Drain_1');",
                ".MaterialFlow.Connector.connect(.Models.Model.Source_1, .Models.Model.Station_1);",
                ".MaterialFlow.Connector.connect(.Models.Model.Station_1, .Models.Model.Buffer_1);",
                ".MaterialFlow.Connector.connect(.Models.Model.Buffer_1, .Models.Model.Station_2);",
                ".MaterialFlow.Connector.connect(.Models.Model.Station_2, .Models.Model.Drain_1);"
              ]
         → context["scripts"] = [above scripts]

Step 3:  run_orchestrator_activity(query, trace=[build_and_run done])
         → Orchestrator: "Scripts ready. Call execute_scripts"
         → ToolCall {tool_name: "execute_scripts"}

Step 4:  execute_scripts_activity(scripts, frame=".Models.Model")
         → For each script: ps.SetPathContext(".Models.Model"); ps.ExecuteSimTalk(script)
         → All 9 scripts succeed
         → State updated: 5 objects, 4 connections
         → get_ps_state_activity() auto-called → confirms objects on canvas

Step 5:  run_orchestrator_activity(query, trace=[build_and_run, execute_scripts✅])
         → Orchestrator: "Objects created, connections made. Goal achieved."
         → ToolCall {tool_name: "done", final_answer: "The two-station assembly..."}

RESULT: UI shows "The two-station assembly with source, drain, and buffer has been created."
```

---

### Example B: "Run the simulation and give me the output"

```
Step 0:  get_ps_state_activity()
         → Canvas has: [Source_1, Station_1, Buffer_1, Station_2, Drain_1]

Step 1:  run_orchestrator_activity(query="run the simulation...")
         → Orchestrator: "User wants simulation results. Call run_simulation."
         → ToolCall {tool_name: "run_simulation"}

Step 2:  run_simulation_activity({duration_seconds: 28800})
         → ps.ExecuteSimTalk("EventController.reset;")
         → ps.ExecuteSimTalk("EventController.End := 28800;")
         → ps.ExecuteSimTalk("EventController.RealTime := false;")
         → ps.ExecuteSimTalk("EventController.start;")
         → Poll: ps.GetValue(".Models.Model.EventController.IsRunning")
           ... wait until False ...
         → Read stats:
              Station_1: statWorkingPortion = 0.92 → 92%
              Station_2: statWorkingPortion = 0.98 → 98% (bottleneck)
              Drain_1:   statNumIn = 240 (total throughput)
         → context["simulation_results"] = { Station_1: {...}, Station_2: {...}, ... }
         → context["simulation_throughput"] = 240

Step 3:  run_orchestrator_activity(trace=[run_simulation✅])
         → Orchestrator: "Simulation done, have stats. Summarize with explain skill."
         → ToolCall {tool_name: "run_skill", skill_id: "explain"}

Step 4:  run_skill_activity("explain", query, extra_context={simulation_results: {...}})
         → Gemini summarizes results in plain English
         → context["answer"] = "The simulation ran for 8 hours. Station_2 is the bottleneck..."

Step 5:  run_orchestrator_activity(trace=[run_simulation, explain])
         → Orchestrator: "Answer ready. Goal achieved."
         → ToolCall {tool_name: "done", final_answer: context["answer"]}

RESULT: UI shows detailed simulation statistics.
```

---

## 8. SimTalk Script Rules (Why Scripts Look the Way They Do)

Plant Simulation's SimTalk 2.0 requires:

| Rule | Correct | Wrong |
|---|---|---|
| Absolute path (no `root.`) | `.Models.Model.Station_1` | `root.Models.Model.Station_1` |
| createObject path | `.MaterialFlow.Source.createObject(frame, x, y, "name")` | `Source.new(...)` |
| Semicolons required | `Station_1.procTime := 60.0;` | `Station_1.procTime := 60.0` |
| Library prefix | `.MaterialFlow.Connector.connect(src, dst)` | `connect(src, dst)` |

The `static_validator.py` post-processes scripts from the LLM to auto-fix common errors (e.g., strips `root.` prefix).

---

## 9. Key Files for Debugging

| Symptom | File to Check |
|---|---|
| New PS instance opens every query | `core/ps_session.py` → `get_ps()` health check, `reset_state()` |
| "unknown identifier X" SimTalk error | `static_validator.py` + skill prompt in `skills/build_and_run/skill.md` |
| Wrong object position (stacking) | `agents/executor.py` → `_compute_next_position()` |
| Orchestrator picks wrong tool | `agents/orchestrator.py` → `_TOOL_DESCRIPTIONS` + prompt constraints |
| Skill generates wrong schema | `models/schemas.py` + `skills/*/skill.md` front matter |
| Activity not registered | `worker.py` → activities list |
| Tool not dispatched in loop | `workflows/copilot_workflow.py` → `elif tool_name == "..."` |

---

## 10. How to Add a New Tool (e.g., "clear_canvas")

1. **Add activity** in `activities/ps_activities.py`:
   ```python
   @activity.defn
   async def clear_canvas_activity() -> dict:
       ...
   ```

2. **Register in worker** (`worker.py` activities list):
   ```python
   clear_canvas_activity,
   ```

3. **Add to ToolCall schema** (`models/schemas.py`):
   ```python
   tool_name: Literal["...", "clear_canvas", "done"]
   ```

4. **Describe to Orchestrator** (`agents/orchestrator.py` → `_TOOL_DESCRIPTIONS`):
   ```
   Tool: clear_canvas
     Purpose: Delete all objects from the PS canvas.
     When: User says "clear", "reset canvas", "start fresh".
   ```

5. **Dispatch in workflow** (`workflows/copilot_workflow.py`):
   ```python
   elif tool_name == "clear_canvas":
       result = await workflow.execute_activity(clear_canvas_activity, ...)
   ```
