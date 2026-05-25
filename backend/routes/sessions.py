from fastapi import APIRouter, HTTPException
from schemas.models import SessionBase
import uuid
from datetime import datetime

router = APIRouter()

# Mock Database for demonstration
db_sessions = {}

@router.post("/", response_model=SessionBase)
async def create_session(user_id: str = "demo_user"):
    session_id = str(uuid.uuid4())
    new_session = SessionBase(id=session_id, user_id=user_id)
    db_sessions[session_id] = new_session
    return new_session

@router.get("/{session_id}", response_model=SessionBase)
async def get_session(session_id: str):
    if session_id not in db_sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    return db_sessions[session_id]

@router.delete("/{session_id}")
async def delete_session(session_id: str):
    if session_id in db_sessions:
        del db_sessions[session_id]
        return {"status": "deleted"}
    raise HTTPException(status_code=404, detail="Session not found")