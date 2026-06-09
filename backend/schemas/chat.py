from pydantic import BaseModel


class MessageCreateRequest(BaseModel):
    text: str
