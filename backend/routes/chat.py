from fastapi import APIRouter

from db.supabase import get_session_or_404, insert_chat_message, normalize_message
from schemas.models import ChatResponse, MessageCreateRequest, SessionCreateRequest
from routes.sessions import create_session

router = APIRouter(tags=["chat"])


def _mock_simulation_response() -> tuple[str, str, dict[str, float | int]]:
    simtalk_code = """is
do
    local stn : object;
    stn := root.MaterialFlow.Station.createObject(.Models.Model, 200, 200, "AuthTestStation");
end;"""
    reply = "Super Agent will be called here to generate and run the simulation workflow."
    simulation_data = {
        "throughput": 850,
        "utilization": 91.2,
        "cycleTime": 42,
        "wip": 17,
        "energy": 133,
    }
    return reply, simtalk_code, simulation_data


@router.post("/sessions/{session_id}/messages", response_model=ChatResponse)
def create_message(session_id: str, req: MessageCreateRequest) -> ChatResponse:
    get_session_or_404(session_id)

    user_row = insert_chat_message(
        {
            "session_id": session_id,
            "user_id": req.user_id,
            "sender": "user",
            "text": req.text,
        }
    )

    ai_reply, mock_simtalk_code, simulation_data = _mock_simulation_response()
    ai_row = insert_chat_message(
        {
            "session_id": session_id,
            "user_id": req.user_id,
            "sender": "ai",
            "text": ai_reply,
            "code": mock_simtalk_code,
        }
    )

    return ChatResponse(
        user_message=normalize_message(user_row),
        reply_message=normalize_message(ai_row),
        reply=ai_reply,
        code=mock_simtalk_code,
        simtalk_code=mock_simtalk_code,
        simulation_data=simulation_data,
        session=get_session_or_404(session_id),
    )


@router.post("/chat", response_model=ChatResponse)
def process_chat(req: MessageCreateRequest) -> ChatResponse:
    temp_session = create_session(SessionCreateRequest(user_id=req.user_id))
    return create_message(temp_session.id, req)
