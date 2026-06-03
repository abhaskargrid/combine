from pydantic import BaseModel, ConfigDict, Field


class ThroughputPoint(BaseModel):
    time: str
    value: float


class ResourceUtilizationPoint(BaseModel):
    name: str
    value: float
    color: str


class SimulationData(BaseModel):
    throughput: float
    utilization: float
    cycle_time: float = Field(alias="cycleTime", serialization_alias="cycleTime")
    wip: float
    energy: float
    throughput_timeline: list[ThroughputPoint] = Field(default_factory=list)
    resource_utilization: list[ResourceUtilizationPoint] = Field(default_factory=list)

    model_config = ConfigDict(populate_by_name=True)
