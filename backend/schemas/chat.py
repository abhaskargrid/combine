from pydantic import BaseModel


class MessageCreateRequest(BaseModel):
    user_id: str
    text: str
