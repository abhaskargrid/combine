from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class UserLogin(BaseModel):
    email: str
    password: str


class SessionCreateRequest(BaseModel):
    user_id: str


class MessageCreateRequest(BaseModel):
    user_id: str
    text: str


class ChatMessage(BaseModel):
    id: str | None = None
    sender: str
    text: str
    created_at: datetime | None = None
    code: str | None = None


class SessionBase(BaseModel):
    id: str
    user_id: str
    created_at: datetime | None = None
    messages: list[ChatMessage] = Field(default_factory=list)


class ChatResponse(BaseModel):
    user_message: ChatMessage
    reply_message: ChatMessage
    reply: str
    code: str
    simtalk_code: str | None = None
    simulation_data: dict[str, Any]
    session: SessionBase
