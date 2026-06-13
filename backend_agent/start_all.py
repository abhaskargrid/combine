"""
backend_agent/start_all.py
─────────────────────────────────────────────────────────────────────────────
Startup script — launches all three processes needed:
  1. Temporal server (temporal server start-dev)
  2. FastAPI server (uvicorn main:app)
  3. Temporal worker (python worker.py)
─────────────────────────────────────────────────────────────────────────────
"""

import subprocess
import sys
import os
import time
import logging

logging.basicConfig(level=logging.INFO, format="%(asctime)s | %(message)s")
logger = logging.getLogger("start_all")

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


def run_process(name: str, cmd: list[str], cwd: str = BASE_DIR):
    logger.info(f"[StartAll] Starting {name}: {' '.join(cmd)}")
    proc = subprocess.Popen(
        cmd,
        cwd=cwd,
        stdout=sys.stdout,
        stderr=sys.stderr,
        env={**os.environ, "PYTHONPATH": BASE_DIR},
    )
    return proc


if __name__ == "__main__":
    processes = []

    # 1. Temporal server
    temporal = run_process(
        "Temporal Server",
        ["temporal", "server", "start-dev", "--port", "7233"],
    )
    processes.append(temporal)
    logger.info("[StartAll] Waiting for Temporal to start...")
    time.sleep(5)

    # 2. FastAPI server
    api = run_process(
        "FastAPI",
        [sys.executable, "-m", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"],
    )
    processes.append(api)

    # 3. Temporal worker
    worker = run_process(
        "Temporal Worker",
        [sys.executable, "worker.py"],
    )
    processes.append(worker)

    logger.info("[StartAll] ✅ All processes started.")
    logger.info("[StartAll]   • Temporal UI:  http://localhost:8233")
    logger.info("[StartAll]   • FastAPI:      http://localhost:8000")
    logger.info("[StartAll]   • Worker:       running (task queue: copilot-task-queue)")

    try:
        for p in processes:
            p.wait()
    except KeyboardInterrupt:
        logger.info("[StartAll] Shutting down...")
        for p in processes:
            p.terminate()
