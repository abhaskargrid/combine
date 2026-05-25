from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class UserLogin(BaseModel):
    email: str
    password: str

class ChatMessage(BaseModel):
    sender: str  # 'user' or 'ai'
    text: str
    timestamp: datetime = datetime.now()

class SessionBase(BaseModel):
    id: str
    user_id: str
    created_at: datetime = datetime.now()
    messages: List[ChatMessage] = []