from datetime import datetime

from pydantic import BaseModel, Field

from backend.schemas.simulation import SimulationData


class ChatMessage(BaseModel):
    id: str | None = None
    sender: str
    text: str
    created_at: datetime | None = None
    code: str | None = None




class SessionUpdateRequest(BaseModel):
    project_name: str


class SessionBase(BaseModel):
    id: str
    user_id: str
    project_name: str = "Enter your project name"
    created_at: datetime | None = None
    messages: list[ChatMessage] = Field(default_factory=list)


class ChatResponse(BaseModel):
    user_message: ChatMessage
    reply_message: ChatMessage
    simtalk_code: str | None = None
    simulation_data: SimulationData
    session: SessionBase
