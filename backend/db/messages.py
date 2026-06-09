import json
from typing import Any

from fastapi import HTTPException

from backend.core.config import CHAT_HISTORY_TABLE, REDIS_TTL_SECONDS
from backend.db.client import response_data, supabase
from backend.db.redis_client import get_redis_client
from backend.schemas.session import ChatMessage


def normalize_message(row: dict[str, Any]) -> ChatMessage:
    sender = row.get("sender")
    if not sender:
        role = row.get("role")
        if role in {"user", "ai"}:
            sender = role
        else:
            sender = "user" if row.get("user_id") else "ai"

    return ChatMessage(
        id=row.get("id"),
        sender=sender,
        text=row.get("text") or row.get("content") or "",
        created_at=row.get("created_at"),
        code=row.get("code"),
    )


def insert_chat_message(payload: dict[str, Any]) -> dict[str, Any]:
    payload_variants = [
        {
            "session_id": payload["session_id"],
            "user_id": payload.get("user_id"),
            "role": payload.get("sender"),
            "content": payload.get("text"),
            "code": payload.get("code"),
        },
        {
            "session_id": payload["session_id"],
            "user_id": payload.get("user_id"),
            "role": payload.get("sender"),
            "content": payload.get("text"),
        },
    ]

    last_error = None
    for variant in payload_variants:
        clean_variant = {key: value for key, value in variant.items() if value is not None}
        try:
            response = supabase.table(CHAT_HISTORY_TABLE).insert(clean_variant).select("*").execute()
            data = response_data(response)
            if isinstance(data, list) and data:
                _cache_message_to_redis(payload["session_id"], data[0])
                return data[0]
            if isinstance(data, dict):
                _cache_message_to_redis(payload["session_id"], data)
                return data
        except Exception as exc:
            last_error = exc

    raise HTTPException(status_code=500, detail=f"Unable to save message: {last_error}")


def get_messages_for_session(session_id: str) -> list[ChatMessage]:
    try:
        response = (
            supabase.table(CHAT_HISTORY_TABLE)
            .select("*")
            .eq("session_id", session_id)
            .order("created_at")
            .execute()
        )
        data = response_data(response) or []
        return [normalize_message(row) for row in data]
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Unable to load session messages: {exc}") from exc


def _cache_message_to_redis(session_id: str, message_data: dict[str, Any]) -> None:
    try:
        redis_client = get_redis_client()
        redis_key = f"session:{session_id}:messages"
        # Push the new message to the list
        redis_client.rpush(redis_key, json.dumps(message_data))
        # Keep only the last 4 messages
        redis_client.ltrim(redis_key, -4, -1)
        # Set the TTL (e.g. 6 hours)
        redis_client.expire(redis_key, REDIS_TTL_SECONDS)
    except Exception as exc:
        print(f"Failed to cache message to Redis: {exc}")


def get_recent_messages_from_redis(session_id: str) -> list[ChatMessage]:
    try:
        redis_client = get_redis_client()
        redis_key = f"session:{session_id}:messages"
        messages_json = redis_client.lrange(redis_key, 0, -1)
        
        messages = []
        for msg_json in messages_json:
            msg_data = json.loads(msg_json)
            messages.append(normalize_message(msg_data))
            
        return messages
    except Exception as exc:
        print(f"Failed to retrieve messages from Redis: {exc}")
        return []
