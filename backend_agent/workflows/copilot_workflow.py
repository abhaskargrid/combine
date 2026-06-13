"""
backend_agent/workflows/copilot_workflow.py
─────────────────────────────────────────────────────────────────────────────
TEMPORAL WORKFLOW — CopilotWorkflow (The Agentic Loop)

WHAT IS A TEMPORAL WORKFLOW?
  A workflow is a durable, fault-tolerant orchestration function.
  If the server crashes mid-run, Temporal replays all the completed activities
  and resumes from the last checkpoint — automatically.
  This makes it perfect for long-running agentic loops.

WHAT THIS WORKFLOW DOES:
  Implements the Read → Configure → Simulate → Observe → Optimize loop
  described in the concept magazine (Section 08 — Agent Loop).

  Every iteration:
    1. Ask the Orchestrator LLM: "what tool should I call next?" (LLM CALL #1)
    2. Execute that tool (either another LLM call, or a PS COM call)
    3. Merge the result into accumulated context
    4. Repeat until the orchestrator says "done"

WHAT CHANGED vs backend_skills/workflows/copilot_workflow.py:
  OLD:
    • The workflow had its own routing logic (if action == "run_skill" ...)
    • Execution errors were NOT fed back to the orchestrator
    • No KPI step — the loop always ended after explain

  NEW:
    • The workflow is a pure dispatcher — zero routing logic inside it
    • After execute_scripts, failures are structured into context["last_execution_error"]
    • KPI extraction is a first-class tool (get_kpis)
    • The orchestrator sees errors and KPIs and decides what to do next
    • Optimize skill output scripts are executed the same way as build_and_run scripts
─────────────────────────────────────────────────────────────────────────────
"""

from datetime import timedelta

from temporalio import workflow
from temporalio.common import RetryPolicy

with workflow.unsafe.imports_passed_through():
    from activities.llm_activities import (
        run_orchestrator_activity,
        run_skill_activity,
    )
    from activities.ps_activities import (
        execute_scripts_activity,
        get_ps_state_activity,
        get_kpi_activity,
        reset_ps_activity,
        run_simulation_activity,
    )

# Safety guard — maximum loop iterations
MAX_STEPS = 12


@workflow.defn
class CopilotWorkflow:
    """
    Agentic loop: tool-calling workflow driven entirely by the Orchestrator LLM.

    Input:  {"session_id": str, "query": str, "skill": str}
    Output: {
        "success": bool,
        "log": list[str],
        "agent_trace": list[dict],   — every tool call + result
        "description": str,          — human-readable summary
        "answer": str,               — final answer from explain/done
        "kpis": dict,                — KPIs if extracted
        "skill_used": str,
    }

    The 'skill' field is a hint to the orchestrator:
      "auto"   → orchestrator decides freely
      any name → orchestrator is told the user prefers this skill
    """

    @workflow.run
    async def run(self, payload: dict) -> dict:
        session_id: str = payload["session_id"]
        query: str = payload["query"]
        skill_hint: str = payload.get("skill", "auto")

        workflow.logger.info(
            f"[Workflow] START | session={session_id} skill_hint={skill_hint} "
            f"query='{query[:80]}'"
        )

        # ── Accumulating state ─────────────────────────────────────────────────
        agent_trace: list[dict] = []
        context: dict = {}          # carries all accumulated data between steps
        exec_result: dict = {"success": True, "log": []}

        # ── Step 0: Read current PS state ─────────────────────────────────────
        # WHY: The agent needs to know what's currently in the simulation
        #      before deciding what to do. Always read state first.
        try:
            state_info = await workflow.execute_activity(
                get_ps_state_activity,
                start_to_close_timeout=timedelta(seconds=15),
                retry_policy=RetryPolicy(maximum_attempts=2),
            )
            current_state = state_info["current_state"]
            frame_path = state_info["frame_path"]
            workflow.logger.info(
                f"[Workflow] PS state: {len(current_state.get('objects', []))} objects, "
                f"frame={frame_path}"
            )
        except Exception as exc:
            workflow.logger.warning(
                f"[Workflow] PS state unavailable: {exc}. Using empty state."
            )
            current_state = {"objects": [], "connections": []}
            frame_path = ".Models.Model"

        # ── Handle pre-generated scripts (pass-through mode) ──────────────────
        pre_scripts = payload.get("scripts", [])
        if pre_scripts:
            workflow.logger.info(
                f"[Workflow] Pass-through: executing {len(pre_scripts)} pre-generated scripts"
            )
            exec_result = await workflow.execute_activity(
                execute_scripts_activity,
                {
                    "scripts": pre_scripts,
                    "plan": {"objects_to_create": [], "connections_to_add": [], "objects_to_delete": []},
                    "frame_path": frame_path,
                },
                start_to_close_timeout=timedelta(seconds=120),
            )
            return {
                "success": exec_result.get("success", False),
                "log": exec_result.get("log", []),
                "agent_trace": [{"tool": "execute_scripts", "status": "done", "output": exec_result}],
                "description": "Pre-generated scripts executed.",
                "answer": "",
                "kpis": {},
                "skill_used": "code",
            }

        # ══════════════════════════════════════════════════════════════════════
        # THE AGENTIC LOOP
        # ══════════════════════════════════════════════════════════════════════
        steps = 0

        while steps < MAX_STEPS:
            steps += 1
            workflow.logger.info(f"[Workflow] Loop iteration {steps}/{MAX_STEPS}")

            # ─────────────────────────────────────────────────────────────────
            # ORCHESTRATOR: Ask the LLM what tool to call next
            # This is where the intelligence lives. The LLM sees everything
            # and decides the next action without any hardcoded rules.
            # ─────────────────────────────────────────────────────────────────
            tool_call = await workflow.execute_activity(
                run_orchestrator_activity,
                {
                    "query": query,
                    "current_state": current_state,
                    "agent_trace": agent_trace,
                    "context": context,
                    "user_skill_hint": skill_hint,
                },
                start_to_close_timeout=timedelta(seconds=60),
                retry_policy=RetryPolicy(maximum_attempts=2),
            )

            tool_name = tool_call["tool_name"]
            reasoning = tool_call.get("reasoning", "")
            workflow.logger.info(
                f"[Workflow] Orchestrator → tool='{tool_name}' | {reasoning[:100]}"
            )

            # ─────────────────────────────────────────────────────────────────
            # DISPATCH: Execute the chosen tool
            # ─────────────────────────────────────────────────────────────────

            # ── TOOL: done ────────────────────────────────────────────────────
            if tool_name == "done":
                final_answer = tool_call.get("final_answer", "") or context.get("answer", "")
                if final_answer:
                    context["answer"] = final_answer
                workflow.logger.info("[Workflow] Orchestrator signalled DONE.")
                break

            # ── TOOL: run_skill ───────────────────────────────────────────────
            elif tool_name == "run_skill":
                skill_id = tool_call.get("skill_id") or "explain"
                workflow.logger.info(f"[Workflow] Executing skill '{skill_id}'")

                # Build extra_context: pass accumulated data from prior steps
                # into the skill. This is how the review skill sees the scripts
                # generated by build_and_run, and how debug sees execution errors.
                extra_context = {}
                for k, v in context.items():
                    if isinstance(v, list) and all(isinstance(x, str) for x in v):
                        extra_context[k] = "\n".join(v)
                    else:
                        extra_context[k] = str(v) if not isinstance(v, (dict, list)) else v

                skill_result = await workflow.execute_activity(
                    run_skill_activity,
                    {
                        "skill_id": skill_id,
                        "query": query,
                        "current_state": current_state,
                        "frame_path": frame_path,
                        "extra_context": extra_context,
                    },
                    start_to_close_timeout=timedelta(seconds=120),
                    retry_policy=RetryPolicy(maximum_attempts=1),
                )

                # Merge skill output into shared context
                context.update(skill_result)

                # If debug skill produced corrected_scripts, move them to scripts
                if skill_id == "debug" and skill_result.get("corrected_scripts"):
                    context["scripts"] = skill_result["corrected_scripts"]
                    workflow.logger.info(
                        f"[Workflow] Debug skill produced {len(skill_result['corrected_scripts'])} corrected scripts"
                    )

                # If optimize skill produced scripts_to_apply, make them available for execution
                if skill_id == "optimize" and skill_result.get("scripts_to_apply"):
                    context["scripts"] = skill_result["scripts_to_apply"]
                    workflow.logger.info(
                        f"[Workflow] Optimize skill produced {len(skill_result['scripts_to_apply'])} scripts to apply"
                    )

                # If review skill fixed scripts, replace the scripts in context
                if skill_id == "review" and skill_result.get("fixed_scripts"):
                    context["scripts"] = skill_result["fixed_scripts"]
                    workflow.logger.info(
                        f"[Workflow] Review skill produced {len(skill_result['fixed_scripts'])} fixed scripts"
                    )

                agent_trace.append({
                    "tool": tool_name,
                    "skill_id": skill_id,
                    "status": "done",
                    "output": skill_result,
                })
                workflow.logger.info(f"[Workflow] Skill '{skill_id}' complete")

            # ── TOOL: execute_scripts ──────────────────────────────────────────
            elif tool_name == "execute_scripts":
                scripts = context.get("scripts", [])
                if not scripts:
                    workflow.logger.warning(
                        "[Workflow] execute_scripts called but no scripts in context — skipping"
                    )
                    agent_trace.append({
                        "tool": tool_name,
                        "status": "skipped",
                        "output": {"reason": "No scripts in context"},
                    })
                    continue

                workflow.logger.info(f"[Workflow] Executing {len(scripts)} scripts in PS")

                exec_result = await workflow.execute_activity(
                    execute_scripts_activity,
                    {
                        "scripts": scripts,
                        "plan": {
                            "objects_to_create": context.get("objects_to_create", []),
                            "connections_to_add": context.get("connections_to_add", []),
                            "objects_to_delete": context.get("objects_to_delete", []),
                            "description": context.get("description", ""),
                        },
                        "frame_path": frame_path,
                    },
                    start_to_close_timeout=timedelta(seconds=120),
                    retry_policy=RetryPolicy(maximum_attempts=1),
                )

                execution_status = "done" if exec_result.get("success") else "error"
                agent_trace.append({
                    "tool": tool_name,
                    "status": execution_status,
                    "output": exec_result,
                })

                # ── KEY CHANGE: Feed errors back to the agent ─────────────────
                # In backend_skills, errors were logged and ignored.
                # Here we inject them into context so the orchestrator
                # sees them on the NEXT iteration and decides to fix them.
                if not exec_result.get("success"):
                    failed = exec_result.get("failed_scripts", [])
                    context["last_execution_error"] = {
                        "failed_scripts": [
                            f"Script [{f['script_index']}]: {f['script'][:80]} → Error: {f['error_message']}"
                            for f in failed
                        ],
                        "error_count": len(failed),
                    }
                    workflow.logger.warning(
                        f"[Workflow] Execution had {len(failed)} failures — "
                        "injecting into agent context for self-correction"
                    )
                else:
                    # Clear any previous error context on success
                    context.pop("last_execution_error", None)
                    workflow.logger.info("[Workflow] Execution succeeded")

                # Auto-refresh PS state after execution
                try:
                    state_info = await workflow.execute_activity(
                        get_ps_state_activity,
                        start_to_close_timeout=timedelta(seconds=15),
                        retry_policy=RetryPolicy(maximum_attempts=2),
                    )
                    current_state = state_info["current_state"]
                    workflow.logger.info(
                        f"[Workflow] State refreshed: "
                        f"{len(current_state.get('objects', []))} objects"
                    )
                except Exception as exc:
                    workflow.logger.warning(f"[Workflow] State refresh failed: {exc}")

            # ── TOOL: get_kpis ────────────────────────────────────────────────
            # NEW TOOL: reads PS statistics after simulation.
            # Enables the Simulate → Observe → Optimize loop.
            elif tool_name == "get_kpis":
                workflow.logger.info("[Workflow] Extracting KPIs from PS statistics")

                kpi_result = await workflow.execute_activity(
                    get_kpi_activity,
                    start_to_close_timeout=timedelta(seconds=30),
                    retry_policy=RetryPolicy(maximum_attempts=2),
                )

                # Merge KPIs into context so the optimize skill can read them
                context["kpis"] = kpi_result.get("kpis", {})
                context["total_throughput"] = kpi_result.get("total_throughput")
                context["bottleneck"] = kpi_result.get("bottleneck")
                context["stations_kpi"] = kpi_result.get("stations", [])

                agent_trace.append({
                    "tool": tool_name,
                    "status": "done",
                    "output": kpi_result,
                })
                workflow.logger.info(
                    f"[Workflow] KPIs extracted: "
                    f"throughput={kpi_result.get('total_throughput')} "
                    f"bottleneck={kpi_result.get('bottleneck')}"
                )

            # ── TOOL: run_simulation ──────────────────────────────────────────
            # NEW TOOL: runs the PS EventController, waits for completion,
            # and returns per-object statistics.
            # Triggered when user says "run the simulation / simulate / show results".
            elif tool_name == "run_simulation":
                workflow.logger.info("[Workflow] Running Plant Simulation and collecting stats")

                sim_result = await workflow.execute_activity(
                    run_simulation_activity,
                    {"duration_seconds": 28800},  # 8 simulation hours
                    start_to_close_timeout=timedelta(seconds=120),
                    retry_policy=RetryPolicy(maximum_attempts=1),
                )

                # Merge into context so explain skill can summarize the results
                context["simulation_results"] = sim_result.get("results", {})
                context["simulation_message"] = sim_result.get("message", "")
                context["simulation_throughput"] = sim_result.get("throughput")

                agent_trace.append({
                    "tool": tool_name,
                    "status": "done" if sim_result.get("success") else "error",
                    "output": sim_result,
                })
                workflow.logger.info(
                    f"[Workflow] Simulation done: success={sim_result.get('success')} "
                    f"throughput={sim_result.get('throughput')}"
                )

            else:
                workflow.logger.warning(
                    f"[Workflow] Unknown tool '{tool_name}' from orchestrator — stopping"
                )
                break

        # ── Build final response ───────────────────────────────────────────────
        answer = context.get("answer", "")
        description = (
            context.get("description")
            or context.get("summary")
            or context.get("explanation")
            or "Done."
        )
        kpis = {
            "total_throughput": context.get("total_throughput"),
            "bottleneck": context.get("bottleneck"),
            "stations": context.get("stations_kpi", []),
        }

        log_lines: list[str] = []
        if answer:
            log_lines.append(answer)
        elif exec_result.get("log"):
            log_lines.extend(exec_result["log"])
        else:
            log_lines.append(description)

        success = exec_result.get("success", True)

        workflow.logger.info(
            f"[Workflow] ✅ COMPLETE | session={session_id} steps={steps} success={success}"
        )

        return {
            "success": success,
            "log": log_lines,
            "agent_trace": agent_trace,
            "description": description,
            "answer": answer,
            "kpis": kpis,
            "skill_used": skill_hint,
        }


# ── Helper workflows ───────────────────────────────────────────────────────────

@workflow.defn
class GetStateWorkflow:
    """Simple workflow to query current PS state from the Worker process."""
    @workflow.run
    async def run(self) -> dict:
        return await workflow.execute_activity(
            get_ps_state_activity,
            start_to_close_timeout=timedelta(seconds=15),
            retry_policy=RetryPolicy(maximum_attempts=1),
        )


@workflow.defn
class ResetSessionWorkflow:
    """Simple workflow to reset session state from the Worker process."""
    @workflow.run
    async def run(self) -> None:
        await workflow.execute_activity(
            reset_ps_activity,
            start_to_close_timeout=timedelta(seconds=15),
            retry_policy=RetryPolicy(maximum_attempts=1),
        )
