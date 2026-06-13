from pydantic import BaseModel

from backend.agents.agents import SIMTALK_CODE
from backend.schemas.simulation import SimulationData


class AgentSimulationResult(BaseModel):
    reply: str
    simtalk_code: str
    simulation_data: SimulationData


def run_simulation_agent(user_text: str, user_id: str, session_id: str, agent: str = None) -> AgentSimulationResult:
    """Temporary adapter for the real simulation agent.

    Replace this with the agent call when the agent is wired in.
    """
    throughput = 850
    utilization = 91.2
    cycle_time = 42
    wip = 17
    energy = 133

    reply = f"[{agent}] processed: {user_text}" if agent else "Agent-generated simulation response."

    return AgentSimulationResult(
        reply=reply,
        simtalk_code=SIMTALK_CODE,
        simulation_data=SimulationData(
            throughput=throughput,
            utilization=utilization,
            cycle_time=cycle_time,
            wip=wip,
            energy=energy,
            throughput_timeline=[
                {"time": "00:00", "value": 0},
                {"time": "00:20", "value": 500},
                {"time": "00:40", "value": 600},
                {"time": "01:00", "value": 800},
                {"time": "02:00", "value": throughput},
            ],
            resource_utilization=[
                {"name": "S1", "value": 88, "color": "#3b82f6"},
                {"name": "S2", "value": 92, "color": "#10b981"},
                {"name": "S3", "value": 94, "color": "#8b5cf6"},
            ],
        ),
    )
