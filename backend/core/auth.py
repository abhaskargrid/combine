"""
auth.py — FastAPI dependency for authenticating requests via Supabase JWT.

Usage:
    from backend.core.auth import get_current_user

    @router.get("/resource")
    def read_resource(current_user: dict = Depends(get_current_user)):
        # current_user = {"id": "<uuid>", "email": "<email>"}
        ...
"""
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from backend.db.client import supabase

# Requires a Bearer token — returns 403 automatically if header is missing
_bearer = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(_bearer),
) -> dict:
    """Validate the Supabase JWT and return the authenticated user dict.

    Raises:
        HTTPException 401: when the token is missing, invalid, or expired.
    """
    token = credentials.credentials
    try:
        response = supabase.auth.get_user(token)
        user = response.user
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired token.",
            )
        return {"id": str(user.id), "email": user.email}
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token.",
        )
