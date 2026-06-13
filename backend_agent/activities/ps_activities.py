"""
backend_agent/activities/ps_activities.py
─────────────────────────────────────────────────────────────────────────────
TEMPORAL ACTIVITIES — Plant Simulation COM Operations

WHAT ARE TEMPORAL ACTIVITIES?
  Activities are the units of work in a Temporal workflow.
  Each activity runs in the worker process (which has the COM connection to PS).
  If an activity fails, Temporal retries it automatically.
  If the whole machine crashes, Temporal replays the workflow from the last checkpoint.

WHY TEMPORAL FOR COM?
  Plant Simulation COM (win32com) is single-threaded and tied to one Windows process.
  Temporal's worker process model isolates COM to one process, preventing crashes
  from affecting the FastAPI server or the orchestration logic.

ACTIVITIES IN THIS FILE:
  1. execute_scripts_activity — runs SimTalk scripts in PS, returns success/error per script
  2. get_ps_state_activity    — scans the PS canvas, returns current objects/connections
  3. get_kpi_activity         — NEW: reads PS statistics after simulation runs
  4. reset_ps_activity        — clears session state

WHAT'S NEW vs backend_skills/activities/ps_activities.py:
  • get_kpi_activity: reads PS statistics objects (throughput, utilization, WIP)
  • execute_scripts_activity: returns structured ExecutionError objects for failed scripts
    so the orchestrator can feed them back to debug/review skills
─────────────────────────────────────────────────────────────────────────────
"""

import logging
import json

import pythoncom
from temporalio import activity

logger = logging.getLogger("ps_activities")


# ══════════════════════════════════════════════════════════════════════════════
# ACTIVITY 1: Execute SimTalk Scripts in Plant Simulation
# ══════════════════════════════════════════════════════════════════════════════

@activity.defn
async def execute_scripts_activity(payload: dict) -> dict:
    """
    Execute SimTalk scripts in Plant Simulation via COM.

    WHAT THIS DOES:
      1. Initializes COM on this Temporal worker thread
      2. Gets the persistent PS COM singleton
      3. Executes each script via ps.ExecuteSimTalk()
      4. Collects success/failure per script
      5. Updates in-memory session state based on the plan (adds/removes objects)

    WHAT'S NEW vs backend_skills version:
      • Returns 'failed_scripts' list — a structured list of ONLY the failed scripts
        with their error messages. The workflow injects this into the agent context
        as 'last_execution_error' so the orchestrator can decide to call debug/review.
      • Error categorization: syntax errors vs simulation errors
        (helps the orchestrator pick the right fix skill)

    Input payload:
        scripts      (list[str]) — SimTalk scripts to run
        plan         (dict)      — plan with objects_to_create, connections_to_add, etc.
        frame_path   (str)       — PS frame path

    Output:
        {
          "success":        bool,
          "log":            list[str],    — one entry per script with ✅/❌ prefix
          "failed_scripts": list[dict],   — NEW: [{script, error, index}] for failures only
          "new_state":      dict          — updated session state
        }
    """
    from core.ps_session import get_ps, get_state, update_state

    scripts: list[str] = payload["scripts"]
    plan_dict: dict = payload["plan"]
    frame_path: str = payload["frame_path"]

    activity.logger.info(
        f"[Activity:ExecuteScripts] Running {len(scripts)} scripts on frame={frame_path}"
    )

    # Initialize COM for this Temporal worker thread
    try:
        pythoncom.CoInitialize()
    except Exception:
        pass  # Already initialized on this thread

    ps, frame = get_ps()
    log: list[str] = []
    failed_scripts: list[dict] = []  # NEW: structured failures for agent feedback
    all_ok = True

    for i, script in enumerate(scripts, 1):
        activity.logger.info(f"[Activity:ExecuteScripts] Script {i}/{len(scripts)}: {script[:80]}")
        try:
            ps.SetPathContext(frame_path)
            ps.ExecuteSimTalk(script)
            log.append(f"✅ [{i}] OK: {script}")
            activity.logger.info(f"[Activity:ExecuteScripts] ✅ Script {i} OK")
        except Exception as exc:
            exc_str = str(exc)
            if "already exists" in exc_str:
                # Not a real error — PS reports "already exists" for idempotent creates
                log.append(f"✅ [{i}] OK (already exists): {script}")
                activity.logger.info(f"[Activity:ExecuteScripts] ⚠ Script {i} already done")
            else:
                log.append(f"❌ [{i}] FAILED: {script} — Error: {exc}")
                activity.logger.error(f"[Activity:ExecuteScripts] ❌ Script {i} FAILED: {exc}")
                all_ok = False

                # NEW: Collect structured failure info for agent self-correction
                failed_scripts.append({
                    "script": script,
                    "error_message": exc_str,
                    "script_index": i,
                })
            # Always continue — don't abort on one failure

    # ── Update in-memory state ─────────────────────────────────────────────────
    current_state = get_state()
    new_objects = list(current_state.get("objects", []))
    new_connections = list(current_state.get("connections", []))

    for obj in plan_dict.get("objects_to_create", []):
        if not any(o["name"] == obj["name"] for o in new_objects):
            new_objects.append(obj)

    for name in plan_dict.get("objects_to_delete", []):
        new_objects = [o for o in new_objects if o["name"] != name]
        new_connections = [
            c for c in new_connections
            if c["source"] != name and c["target"] != name
        ]

    for conn in plan_dict.get("connections_to_add", []):
        pair = (conn["source"], conn["target"])
        if not any((c["source"], c["target"]) == pair for c in new_connections):
            new_connections.append(conn)

    new_state = {"objects": new_objects, "connections": new_connections}
    update_state(new_state)

    activity.logger.info(
        f"[Activity:ExecuteScripts] Done. success={all_ok} | "
        f"State: {len(new_objects)} objects, {len(new_connections)} connections. "
        f"Failures: {len(failed_scripts)}"
    )

    return {
        "success": all_ok,
        "log": log,
        "failed_scripts": failed_scripts,  # NEW: for agent self-correction
        "new_state": new_state,
    }


# ══════════════════════════════════════════════════════════════════════════════
# ACTIVITY 2: Read Current PS Canvas State
# ══════════════════════════════════════════════════════════════════════════════

@activity.defn
async def get_ps_state_activity() -> dict:
    """
    Scan the Plant Simulation canvas and return the current state.

    WHAT THIS DOES:
      Performs a live COM scan of the PS model canvas, reading all objects,
      their attributes (process times, capacities, etc.), and connections.
      This ensures the agent always has an accurate view of what's in PS —
      including any manual changes the user made directly in PS.

    Returns:
        {"current_state": {"objects": [...], "connections": [...]}, "frame_path": str}
    """
    from core.ps_session import get_ps, scan_ps_state, update_state
    import pythoncom

    try:
        pythoncom.CoInitialize()
    except Exception:
        pass

    ps, frame_path = get_ps()
    latest_state = scan_ps_state(ps, frame_path)
    update_state(latest_state)

    activity.logger.info(
        f"[Activity:GetPSState] Scanned: "
        f"{len(latest_state.get('objects', []))} objects, "
        f"{len(latest_state.get('connections', []))} connections"
    )

    return {
        "current_state": latest_state,
        "frame_path": frame_path,
    }


# ══════════════════════════════════════════════════════════════════════════════
# ACTIVITY 3: Extract KPIs from PS Statistics (NEW)
# ══════════════════════════════════════════════════════════════════════════════

@activity.defn
async def get_kpi_activity() -> dict:
    """
    Read simulation KPIs from Plant Simulation statistics objects after a simulation run.

    WHY THIS IS NEW AND IMPORTANT:
      This is the missing piece that enables the "Simulate → Observe → Optimize" loop
      described in the concept magazine (Section 06 — Autonomous Experimentation).

      Without KPIs, the agent can only confirm "scripts ran successfully."
      With KPIs, the agent can:
        • Identify the current throughput
        • Find the bottleneck station (highest utilization)
        • See WIP accumulation in buffers
        • Then call the 'optimize' skill to recommend improvements
        • Then execute those improvements and check KPIs again

    HOW IT WORKS:
      Plant Simulation stores statistics in objects accessible via COM.
      We read from standard PS statistics paths:
        • .Statistics.Throughput (if a Statistics object exists)
        • Or by reading Drain.stat.count (total parts output)
        • Station.stat.utilizationPercent (utilization %)
        • Buffer.stat.avgContents (average WIP)

    Returns:
        {
          "kpis": dict,              — raw KPI values by object name
          "total_throughput": float, — total parts produced
          "bottleneck": str,         — highest-utilization station name
          "stations": list[dict],    — per-station KPIs
          "extraction_error": str    — if partial extraction failed
        }
    """
    from core.ps_session import get_ps, get_state
    import pythoncom

    try:
        pythoncom.CoInitialize()
    except Exception:
        pass

    activity.logger.info("[Activity:GetKPIs] Extracting simulation KPIs from PS")

    try:
        ps, frame_path = get_ps()
    except Exception as exc:
        return {
            "kpis": {},
            "total_throughput": None,
            "bottleneck": None,
            "stations": [],
            "extraction_error": f"Could not connect to PS: {exc}",
        }

    current_state = get_state()
    objects = current_state.get("objects", [])

    kpis = {}
    station_kpis = []
    total_throughput = 0.0
    bottleneck_name = None
    max_util = 0.0
    extraction_errors = []

    for obj in objects:
        name = obj["name"]
        cls = obj.get("type", "")

        # ── Station KPIs ───────────────────────────────────────────────────────
        if cls in ["Station", "SingleProc", "ParallelStation", "AssemblyStation"]:
            station_data = {"name": name}

            # Utilization
            for util_attr in ["stat.utilizationPercent", "stat.WorkingPercent"]:
                try:
                    val = float(ps.GetValue(f"{frame_path}.{name}.{util_attr}"))
                    station_data["utilization_pct"] = round(val, 2)
                    kpis[f"{name}.utilization"] = round(val, 2)
                    if val > max_util:
                        max_util = val
                        bottleneck_name = name
                    break
                except Exception:
                    pass

            # Throughput (parts processed)
            for th_attr in ["stat.count", "stat.ThroughPut"]:
                try:
                    val = float(ps.GetValue(f"{frame_path}.{name}.{th_attr}"))
                    station_data["throughput"] = round(val, 2)
                    break
                except Exception:
                    pass

            # Blocked time
            for blocked_attr in ["stat.blockedPercent", "stat.BlockedPercent"]:
                try:
                    val = float(ps.GetValue(f"{frame_path}.{name}.{blocked_attr}"))
                    station_data["blocked_pct"] = round(val, 2)
                    break
                except Exception:
                    pass

            # Failed/down time
            for fail_attr in ["stat.failedPercent", "stat.FailedPercent"]:
                try:
                    val = float(ps.GetValue(f"{frame_path}.{name}.{fail_attr}"))
                    station_data["failed_pct"] = round(val, 2)
                    break
                except Exception:
                    pass

            if len(station_data) > 1:  # has more than just the name
                station_kpis.append(station_data)

        # ── Drain KPIs — total output throughput ──────────────────────────────
        elif cls in ["Drain", "Sink"]:
            for count_attr in ["stat.count", "stat.Count"]:
                try:
                    val = float(ps.GetValue(f"{frame_path}.{name}.{count_attr}"))
                    total_throughput += val
                    kpis[f"{name}.count"] = val
                    break
                except Exception:
                    pass

        # ── Buffer KPIs — WIP ─────────────────────────────────────────────────
        elif cls in ["Buffer", "Store", "PlaceBuffer"]:
            for wip_attr in ["stat.avgContents", "stat.AverageContents"]:
                try:
                    val = float(ps.GetValue(f"{frame_path}.{name}.{wip_attr}"))
                    kpis[f"{name}.avg_wip"] = round(val, 2)
                    break
                except Exception:
                    pass

    activity.logger.info(
        f"[Activity:GetKPIs] Extracted: "
        f"throughput={total_throughput:.1f} "
        f"bottleneck={bottleneck_name} "
        f"stations={len(station_kpis)}"
    )

    return {
        "kpis": kpis,
        "total_throughput": total_throughput if total_throughput > 0 else None,
        "bottleneck": bottleneck_name,
        "stations": station_kpis,
        "extraction_error": "; ".join(extraction_errors) if extraction_errors else None,
    }


# ══════════════════════════════════════════════════════════════════════════════
# ACTIVITY 4: Reset Session
# ══════════════════════════════════════════════════════════════════════════════

@activity.defn
async def reset_ps_activity() -> None:
    """
    Clear in-memory session state (does NOT close PS).
    """
    from core.ps_session import reset_state
    reset_state()
    activity.logger.info("[Activity:ResetPS] Session state cleared.")


# ══════════════════════════════════════════════════════════════════════════════
# ACTIVITY 5: Run Simulation and Return Statistics (NEW)
# ══════════════════════════════════════════════════════════════════════════════

@activity.defn
async def run_simulation_activity(payload: dict) -> dict:
    """
    Run the Plant Simulation and block until completion, then return statistics.

    WHY THIS EXISTS:
      The user can ask "run the simulation and show me the output."
      Previously there was no way to trigger this from the agentic loop —
      only the CLI script (plant_sim_setup_and_run_cli.py) could do it.
      This activity ports that logic into a proper Temporal activity so the
      orchestrator can call it as a tool named 'run_simulation'.

    HOW IT WORKS:
      1. Reset the simulation (EventController.reset)
      2. Set end time to 8 simulation hours
      3. Disable real-time mode (run at max speed)
      4. Start simulation (EventController.start)
      5. Poll IsRunning until False (or 30-second safety timeout)
      6. Read statistics from all canvas objects (stations, buffers, drains)

    Input payload:
        duration_seconds (int, optional) — simulation end time in seconds.
                                           Default 28800 (= 8 hours)

    Output:
        {
          "success":    bool,
          "message":    str,           — human-readable summary
          "results":    dict,          — per-object statistics
          "throughput": float | None,  — total parts from Drain objects
        }
    """
    import time as _time
    import pythoncom
    from core.ps_session import get_ps

    try:
        pythoncom.CoInitialize()
    except Exception:
        pass

    try:
        ps, frame_path = get_ps()
    except Exception as exc:
        return {
            "success": False,
            "message": f"Could not connect to Plant Simulation: {exc}",
            "results": {},
            "throughput": None,
        }

    duration_seconds: int = payload.get("duration_seconds", 28800)
    activity.logger.info(
        f"[Activity:RunSimulation] Starting simulation — "
        f"frame={frame_path} duration={duration_seconds}s"
    )

    def _run(script: str):
        ps.SetPathContext(frame_path)
        ps.ExecuteSimTalk(script)

    # ── 1. Reset ────────────────────────────────────────────────────────────
    reset_ok = False
    for reset_script in ["EventController.reset;", "EventController.resetSimulation;"]:
        try:
            _run(reset_script)
            reset_ok = True
            break
        except Exception:
            continue
    if not reset_ok:
        try:
            ps.ResetSimulation()
            reset_ok = True
        except Exception as exc:
            return {
                "success": False,
                "message": f"Failed to reset simulation: {exc}",
                "results": {},
                "throughput": None,
            }
    activity.logger.info("[Activity:RunSimulation] Reset OK")

    # ── 2. Set end time ─────────────────────────────────────────────────────
    for end_script in [
        f"EventController.End := {duration_seconds};",
        f'EventController.End := "08:00:00.0000";',
        f'EventController.end := "08:00:00.0000";',
    ]:
        try:
            _run(end_script)
            break
        except Exception:
            continue

    # ── 3. Disable real-time mode ───────────────────────────────────────────
    for rt_script in ["EventController.RealTime := false;", "EventController.realTime := false;"]:
        try:
            _run(rt_script)
            break
        except Exception:
            continue

    # ── 4. Start simulation ─────────────────────────────────────────────────
    start_ok = False
    for start_script in ["EventController.start;", "EventController.startSimulation;"]:
        try:
            _run(start_script)
            start_ok = True
            break
        except Exception:
            continue
    if not start_ok:
        try:
            ps.StartSimulation()
        except Exception as exc:
            return {
                "success": False,
                "message": f"Failed to start simulation: {exc}",
                "results": {},
                "throughput": None,
            }

    activity.logger.info("[Activity:RunSimulation] 🚀 Simulation running…")

    # ── 5. Wait for completion ──────────────────────────────────────────────
    start_wall = _time.time()
    timeout_secs = 60.0
    while True:
        running = False
        try:
            running = ps.GetValue(f"{frame_path}.EventController.IsRunning")
        except Exception:
            try:
                running = ps.GetValue("EventController.IsRunning")
            except Exception:
                running = False

        if not running:
            break

        if _time.time() - start_wall > timeout_secs:
            activity.logger.warning("[Activity:RunSimulation] Safety timeout — stopping simulation")
            try:
                ps.StopSimulation()
            except Exception:
                pass
            break

        _time.sleep(0.5)

    activity.logger.info("[Activity:RunSimulation] ✅ Simulation finished")

    # ── 6. Read statistics ──────────────────────────────────────────────────
    results: dict = {}
    total_throughput = 0.0

    from core.ps_session import get_state
    state = get_state()
    objects = state.get("objects", [])

    for obj in objects:
        name = obj["name"]
        cls  = obj.get("type", "")
        obj_stats: dict = {"class": cls}

        if cls in ("Station", "SingleProc", "ParallelStation", "AssemblyStation"):
            for attr, label in [
                ("statWorkingPortion",  "working_pct"),
                ("statWaitingPortion",  "waiting_pct"),
                ("statBlockedPortion",  "blocked_pct"),
                ("statWorkingTimePercent", "working_pct"),
                ("statWaitingTimePercent", "waiting_pct"),
                ("statBlockedTimePercent", "blocked_pct"),
            ]:
                try:
                    val = ps.GetValue(f"{frame_path}.{name}.{attr}")
                    obj_stats[label] = round(float(val) * 100, 2) if "Portion" in attr else round(float(val), 2)
                    break  # only first successful
                except Exception:
                    continue

        elif cls in ("Source",):
            try:
                obj_stats["parts_out"] = int(ps.GetValue(f"{frame_path}.{name}.statNumOut"))
            except Exception:
                pass

        elif cls in ("Drain", "Sink"):
            for attr in ("statNumIn", "numMU"):
                try:
                    val = int(ps.GetValue(f"{frame_path}.{name}.{attr}"))
                    obj_stats["throughput"] = val
                    total_throughput += val
                    break
                except Exception:
                    continue
            for attr in ("meanLifeTime", "statMeanLifeTime"):
                try:
                    lt = ps.GetValue(f"{frame_path}.{name}.{attr}")
                    obj_stats["mean_life_time"] = float(lt)
                    break
                except Exception:
                    continue

        elif cls in ("Buffer", "Store", "PlaceBuffer"):
            try:
                obj_stats["capacity"] = int(ps.GetValue(f"{frame_path}.{name}.capacity"))
            except Exception:
                pass
            for attr in ("statNumIn", "statMeanNumMU"):
                try:
                    val = ps.GetValue(f"{frame_path}.{name}.{attr}")
                    key = "parts_entered" if "NumIn" in attr else "avg_content"
                    obj_stats[key] = round(float(val), 2)
                except Exception:
                    continue

        if len(obj_stats) > 1:
            results[name] = obj_stats

    message = (
        f"Simulation complete. Total throughput: {int(total_throughput)} parts. "
        + ", ".join(
            f"{n}: {v.get('working_pct','?')}% utilization"
            for n, v in results.items()
            if "working_pct" in v
        )
    )

    activity.logger.info(
        f"[Activity:RunSimulation] throughput={total_throughput:.0f} "
        f"objects_with_stats={len(results)}"
    )

    return {
        "success": True,
        "message": message,
        "results": results,
        "throughput": total_throughput if total_throughput > 0 else None,
    }
