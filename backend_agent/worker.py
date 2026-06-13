"""
backend_agent/worker.py
─────────────────────────────────────────────────────────────────────────────
TEMPORAL WORKER — Registers all workflows and activities.

WHY A SEPARATE WORKER PROCESS?
  The Temporal worker runs in a separate process from the FastAPI server.
  This is critical because:
    1. Plant Simulation COM is Windows-only and single-threaded
    2. The FastAPI server is async and can handle many requests
    3. Separating them means COM failures don't crash the API

  The worker process:
    • Connects to Temporal server
    • Registers all @workflow.defn and @activity.defn
    • Polls the Temporal task queue for work
    • Executes activities in the same process as PS COM

HOW ACTIVITIES MAP TO TOOL CALLS:
  run_orchestrator_activity  ← LLM CALL #1 (orchestrator brain)
  run_skill_activity         ← LLM CALL #2 (skill executor)
  execute_scripts_activity   ← COM call to Plant Simulation
  get_ps_state_activity      ← COM call to read PS canvas
  get_kpi_activity           ← COM call to read PS statistics (NEW)
  reset_ps_activity          ← COM call to reset session
─────────────────────────────────────────────────────────────────────────────
"""

import asyncio
import logging
import os

from dotenv import load_dotenv
from temporalio.client import Client
from temporalio.worker import Worker

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger("worker")

TEMPORAL_HOST = os.getenv("TEMPORAL_HOST", "localhost:7233")
TASK_QUEUE = os.getenv("TEMPORAL_TASK_QUEUE", "copilot-task-queue")


async def main():
    logger.info(f"[Worker] Connecting to Temporal at {TEMPORAL_HOST}")
    client = await Client.connect(TEMPORAL_HOST)

    # Import all workflows and activities
    from workflows.copilot_workflow import (
        CopilotWorkflow,
        GetStateWorkflow,
        ResetSessionWorkflow,
    )
    from activities.llm_activities import (
        run_orchestrator_activity,   # LLM CALL #1
        run_skill_activity,           # LLM CALL #2
    )
    from activities.ps_activities import (
        execute_scripts_activity,     # TOOL: execute_scripts (COM → PS)
        get_ps_state_activity,        # TOOL: read PS canvas (COM → PS)
        get_kpi_activity,             # TOOL: get_kpis (COM → PS statistics)
        reset_ps_activity,            # Reset COM session
        run_simulation_activity,      # TOOL: run_simulation (NEW)
    )

    logger.info(f"[Worker] Starting on task queue: {TASK_QUEUE}")
    logger.info("[Worker] Registered workflows: CopilotWorkflow, GetStateWorkflow, ResetSessionWorkflow")
    logger.info("[Worker] Registered activities: run_orchestrator, run_skill, execute_scripts, get_ps_state, get_kpi, reset_ps")

    async with Worker(
        client,
        task_queue=TASK_QUEUE,
        workflows=[CopilotWorkflow, GetStateWorkflow, ResetSessionWorkflow],
        activities=[
            run_orchestrator_activity,
            run_skill_activity,
            execute_scripts_activity,
            get_ps_state_activity,
            get_kpi_activity,
            reset_ps_activity,
            run_simulation_activity,  # NEW
        ],
        max_concurrent_activities=2,
        max_concurrent_workflow_tasks=4,
    ):
        logger.info("[Worker] ✅ Worker running — listening for tasks")
        await asyncio.Future()  # Run forever


if __name__ == "__main__":
    asyncio.run(main())
