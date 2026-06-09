from fastapi import APIRouter
from backend.agents.agents import PLANT_MODEL, SIMTALK_CODE

router = APIRouter(tags=["plant"])


@router.get("/plant-model")
def get_plant_model() -> dict:
    """Return the current plant model (nodes + relationships).

    This endpoint serves the hardcoded PLANT_MODEL from agents.py today.
    Once the agent pipeline is live, swap PLANT_MODEL for the agent's output.
    """
    return PLANT_MODEL


@router.get("/simtalk")
def get_simtalk() -> dict:
    """Return the current default simtalk code."""
    return {"code": SIMTALK_CODE}
