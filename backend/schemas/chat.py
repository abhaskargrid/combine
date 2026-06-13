from pydantic import BaseModel
from typing import Optional


class MessageCreateRequest(BaseModel):
    text: str
    agent: Optional[str] = None
