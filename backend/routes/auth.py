from typing import Any

import requests
from fastapi import APIRouter, HTTPException

from backend.core.config import SUPABASE_KEY, SUPABASE_URL
from backend.schemas.auth import AuthResponse, UserLogin

router = APIRouter(tags=["auth"])


def _auth_headers() -> dict[str, str]:
    return {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}",
        "Content-Type": "application/json",
    }


def _auth_base_url() -> str:
    return f"{SUPABASE_URL.rstrip('/')}/auth/v1"


def _parse_error(response: requests.Response) -> str:
    try:
        payload: dict[str, Any] = response.json()
        return payload.get("msg") or payload.get("error_description") or payload.get("message") or response.text
    except Exception:
        return response.text or "Authentication failed"


def _build_auth_response(payload: dict[str, Any]) -> AuthResponse:
    user = payload.get("user") or {}
    session = payload.get("session")
    return AuthResponse(
        user={
            "id": user.get("id"),
            "email": user.get("email"),
            "role": user.get("role"),
        },
        session=(
            {
                "access_token": session.get("access_token"),
                "token_type": session.get("token_type", "bearer"),
                "refresh_token": session.get("refresh_token"),
            }
            if isinstance(session, dict)
            else None
        ),
    )


@router.post("/signup", response_model=AuthResponse)
def signup(user: UserLogin) -> AuthResponse:
    response = requests.post(
        f"{_auth_base_url()}/signup",
        headers=_auth_headers(),
        json={"email": user.email, "password": user.password},
        timeout=30,
    )

    if not response.ok:
        raise HTTPException(status_code=response.status_code, detail=_parse_error(response))

    return _build_auth_response(response.json())


@router.post("/login", response_model=AuthResponse)
def login(user: UserLogin) -> AuthResponse:
    response = requests.post(
        f"{_auth_base_url()}/token?grant_type=password",
        headers=_auth_headers(),
        json={"email": user.email, "password": user.password},
        timeout=30,
    )

    if not response.ok:
        raise HTTPException(status_code=response.status_code, detail=_parse_error(response))

    return _build_auth_response(response.json())
