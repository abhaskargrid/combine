from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from routes.sessions import db_sessions
from schemas.models import ChatMessage

router = APIRouter()

class PromptRequest(BaseModel):
    text: str

@router.post("/{session_id}")
async def invoke_super_agent(session_id: str, request: PromptRequest):
    if session_id not in db_sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    
    # 1. Save User Message
    user_msg = ChatMessage(sender="user", text=request.text)
    db_sessions[session_id].messages.append(user_msg)

    # 2. CALL YOUR SUPER AGENT HERE
    # from agents.super_agent import run_agent
    # agent_response = run_agent(request.text, history=db_sessions[session_id].messages)
    
    # Mocking the agent response for now:
    mock_reply = f"Super Agent received: {request.text}. Running simulation..."
    
    # 3. Save AI Message
    ai_msg = ChatMessage(sender="ai", text=mock_reply)
    db_sessions[session_id].messages.append(ai_msg)

    return {"reply": mock_reply, "simulation_data": {"throughput": 850, "utilization": 91.2}}