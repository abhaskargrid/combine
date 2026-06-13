"""
backend_agent/main.py
─────────────────────────────────────────────────────────────────────────────
FastAPI Application — AI Harness Agentic Backend

SAME API SURFACE AS backend_skills/main.py — frontend works without changes.

Endpoints:
  POST  /api/v1/chat/message         — start an agentic workflow
  GET   /api/v1/chat/status/{wf_id}  — poll workflow status + result
  GET   /api/v1/skills               — list available skills
  POST  /api/v1/execute              — execute pre-generated scripts
  GET   /api/v1/session/state        — current PS state
  DELETE /api/v1/session/reset       — reset session
  GET   /health                      — liveness check

NEW IN THIS VERSION:
  • /api/v1/chat/status returns 'kpis' field in result (from get_kpis tool)
  • Skill prefix parsing: "Optimizer Agent: ..." → routes to optimize skill
  • "Debugger Agent: ..." → routes to debug skill
─────────────────────────────────────────────────────────────────────────────
"""

import logging
import os
import uuid

import uvicorn
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from temporalio.client import Client

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger("main")

app = FastAPI(
    title="AI Harness Agentic API",
    description="Single-agent + multi-skill Plant Simulation copilot",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

TEMPORAL_HOST = os.getenv("TEMPORAL_HOST", "localhost:7233")
TASK_QUEUE = os.getenv("TEMPORAL_TASK_QUEUE", "copilot-task-queue")

# Skill prefix → skill_id routing (for power users typing agent prefixes)
_SKILL_PREFIXES = {
    "Builder Agent:": "build_and_run",
    "Coder Agent:": "build_and_run",
    "Reviewer Agent:": "review",
    "Optimizer Agent:": "optimize",      # NEW
    "Debugger Agent:": "debug",           # NEW
    "Explainer Agent:": "explain",
}


async def _get_client() -> Client:
    try:
        return await Client.connect(TEMPORAL_HOST)
    except Exception as exc:
        logger.error(f"[API] Cannot connect to Temporal at {TEMPORAL_HOST}: {exc}")
        raise HTTPException(
            status_code=503,
            detail=f"Temporal server unreachable at {TEMPORAL_HOST}.",
        )


@app.get("/health")
async def health():
    return {"status": "ok", "service": "AI Harness Agentic Backend", "version": "2.0.0"}


@app.get("/api/v1/skills")
async def list_skills():
    """Return available skills for the frontend skill selector bar."""
    from skills.registry import list_available_skills
    skills = list_available_skills()
    return [
        {
            "id": s.id,
            "display_name": s.display_name,
            "description": s.description,
            "available": s.available,
            "executes_in_ps": s.executes_in_ps,
        }
        for s in skills
    ]


@app.post("/api/v1/chat/message")
async def send_message(body: dict):
    """
    Start a CopilotWorkflow for the user's query.

    Body: { "query": str, "session_id": str, "skill": str (optional, default="auto") }
    Returns: { "workflow_id": str, "status": "STARTED" }
    """
    query = body.get("query", "").strip()
    session_id = body.get("session_id", str(uuid.uuid4()))
    skill = body.get("skill", "auto")

    if not query:
        raise HTTPException(status_code=400, detail="query must not be empty.")

    # Parse skill prefixes
    for prefix, target_skill in _SKILL_PREFIXES.items():
        if query.startswith(prefix):
            skill = target_skill
            query = query[len(prefix):].strip()
            break

    logger.info(f"[API] /chat/message | session={session_id} skill={skill} query='{query[:60]}'")

    client = await _get_client()
    workflow_id = f"copilot-{session_id}-{uuid.uuid4().hex[:8]}"

    try:
        await client.start_workflow(
            "CopilotWorkflow",
            {"session_id": session_id, "query": query, "skill": skill},
            id=workflow_id,
            task_queue=TASK_QUEUE,
        )
        logger.info(f"[API] Workflow started → {workflow_id}")
        return {"workflow_id": workflow_id, "status": "STARTED"}
    except Exception as exc:
        logger.error(f"[API] Failed to start workflow: {exc}")
        raise HTTPException(status_code=500, detail=str(exc))


@app.get("/api/v1/chat/status/{workflow_id}")
async def get_status(workflow_id: str):
    """
    Poll workflow status and result.

    Returns:
        {
          "workflow_id": str,
          "status":      "RUNNING" | "COMPLETED" | "FAILED",
          "result":      dict | null,   ← includes 'kpis' field when available
          "error":       str | null
        }
    """
    logger.debug(f"[API] /chat/status/{workflow_id}")
    client = await _get_client()

    try:
        handle = client.get_workflow_handle(workflow_id)
        desc = await handle.describe()
        status_str = desc.status.name

        result = None
        error = None

        if status_str == "COMPLETED":
            result = await handle.result()
            logger.info(f"[API] Workflow {workflow_id} COMPLETED. success={result.get('success')}")
        elif status_str == "FAILED":
            try:
                await handle.result()
            except Exception as exc:
                error = str(exc)
            logger.warning(f"[API] Workflow {workflow_id} FAILED: {error}")

        return {
            "workflow_id": workflow_id,
            "status": status_str,
            "result": result,
            "error": error,
        }
    except Exception as exc:
        logger.error(f"[API] Status check failed for {workflow_id}: {exc}")
        raise HTTPException(status_code=404, detail=str(exc))


@app.post("/api/v1/execute")
async def execute_scripts(body: dict):
    """Execute pre-generated SimTalk scripts directly in PS."""
    scripts = body.get("scripts", [])
    session_id = body.get("session_id", "")

    if not scripts:
        raise HTTPException(status_code=400, detail="scripts must not be empty.")

    client = await _get_client()
    workflow_id = f"execute-{session_id}-{uuid.uuid4().hex[:8]}"

    try:
        await client.start_workflow(
            "CopilotWorkflow",
            {
                "session_id": session_id,
                "query": "execute pre-generated scripts",
                "skill": "build_and_run",
                "scripts": scripts,
            },
            id=workflow_id,
            task_queue=TASK_QUEUE,
        )
        return {"workflow_id": workflow_id, "status": "STARTED"}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.get("/api/v1/session/state")
async def get_session_state():
    """Return current PS simulation state."""
    try:
        client = await _get_client()
        workflow_id = f"get-state-{uuid.uuid4().hex[:8]}"
        state_info = await client.execute_workflow(
            "GetStateWorkflow",
            id=workflow_id,
            task_queue=TASK_QUEUE,
        )
        return state_info.get("current_state", {"objects": [], "connections": []})
    except Exception as exc:
        logger.error(f"[API] Failed to get session state: {exc}")
        return {"objects": [], "connections": []}


@app.get("/plant-model")
async def get_plant_model():
    """Get plant model topology for the frontend flowchart component."""
    try:
        client = await _get_client()
        workflow_id = f"get-state-{uuid.uuid4().hex[:8]}"
        state_info = await client.execute_workflow(
            "GetStateWorkflow",
            id=workflow_id,
            task_queue=TASK_QUEUE,
        )
        state = state_info.get("current_state", {"objects": [], "connections": []})
    except Exception as exc:
        logger.error(f"[API] Failed to get plant model: {exc}")
        return {"nodes": [], "relationships": []}

    nodes = []
    for obj in state.get("objects", []):
        t = obj.get("type", "")
        if t == "Source":
            label = "Source"
        elif t in ["Drain", "Sink"]:
            label = "Sink"
        elif t in ["Buffer", "Store", "PlaceBuffer"]:
            label = "Buffer"
        elif t in ["Station", "SingleProc", "ParallelStation", "AssemblyStation", "DismantleStation"]:
            label = "Station"
        else:
            label = "Station"
        nodes.append({"name": obj.get("name"), "label": label})

    relationships = [
        {"from": c.get("source"), "to": c.get("target")}
        for c in state.get("connections", [])
    ]

    return {"nodes": nodes, "relationships": relationships}


@app.delete("/api/v1/session/reset")
async def reset_session():
    """Clear session state and disconnect from PS."""
    try:
        client = await _get_client()
        reset_wf_id = f"reset-{uuid.uuid4().hex[:8]}"
        await client.execute_workflow(
            "ResetSessionWorkflow",
            id=reset_wf_id,
            task_queue=TASK_QUEUE,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
    return {"status": "reset", "message": "Session cleared. Next query will re-initialize PS."}


if __name__ == "__main__":
    logger.info("[API] Starting AI Harness Agentic Backend on http://0.0.0.0:8000")
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=False)
