"""
backend_agent/activities/llm_activities.py
─────────────────────────────────────────────────────────────────────────────
TEMPORAL ACTIVITIES — LLM Operations (Orchestrator + Skill Executor)

These are Temporal activity wrappers that make LLM calls retryable
and executable within the worker process.

LLM CALL #1: run_orchestrator_activity → orchestrator.run_orchestrator()
LLM CALL #2: run_skill_activity         → executor.run_executor()
─────────────────────────────────────────────────────────────────────────────
"""

import logging

from temporalio import activity

logger = logging.getLogger("llm_activities")


@activity.defn
async def run_orchestrator_activity(payload: dict) -> dict:
    """
    Temporal wrapper for the Orchestrator (LLM CALL #1).

    Called once per loop iteration from CopilotWorkflow.
    The orchestrator sees the full history and returns a ToolCall.

    Input:  {query, current_state, agent_trace, context, user_skill_hint}
    Output: {tool_name, skill_id, final_answer, reasoning}  ← ToolCall as dict
    """
    from agents.orchestrator import run_orchestrator

    query = payload["query"]
    current_state = payload.get("current_state", {})
    agent_trace = payload.get("agent_trace", [])
    context = payload.get("context", {})
    user_skill_hint = payload.get("user_skill_hint", "auto")

    activity.logger.info(
        f"[LLM] Orchestrator (CALL #1) | step={len(agent_trace)+1} query='{query[:60]}'"
    )

    decision = await run_orchestrator(
        query=query,
        current_state=current_state,
        agent_trace=agent_trace,
        context=context,
        user_skill_hint=user_skill_hint,
    )

    activity.logger.info(
        f"[LLM] Orchestrator → tool={decision.tool_name} skill={decision.skill_id}"
    )

    return decision.model_dump()


@activity.defn
async def run_skill_activity(payload: dict) -> dict:
    """
    Temporal wrapper for the Skill Executor (LLM CALL #2).

    Called when the orchestrator returns tool_name='run_skill'.
    Loads the skill's prompt template and calls Gemini with the appropriate schema.

    Input:  {skill_id, query, current_state, frame_path, extra_context}
    Output: Skill output dict (varies by skill: BuildAndRunOutput, ExplainOutput, etc.)
    """
    from agents.executor import run_executor

    skill_id = payload["skill_id"]
    query = payload["query"]
    current_state = payload["current_state"]
    frame_path = payload["frame_path"]
    extra_context = payload.get("extra_context")

    activity.logger.info(
        f"[LLM] Executor (CALL #2) | skill='{skill_id}' query='{query[:60]}'"
    )

    result = await run_executor(
        skill_id=skill_id,
        query=query,
        current_state=current_state,
        frame_path=frame_path,
        extra_context=extra_context,
    )

    activity.logger.info(
        f"[LLM] Executor done | skill='{skill_id}' output_keys={list(result.keys())}"
    )

    return result
