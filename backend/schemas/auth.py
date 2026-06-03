from pydantic import BaseModel


class UserLogin(BaseModel):
    email: str
    password: str


class AuthUser(BaseModel):
    id: str
    email: str | None = None
    role: str | None = None


class AuthSession(BaseModel):
    access_token: str
    token_type: str = "bearer"
    refresh_token: str | None = None


class AuthResponse(BaseModel):
    user: AuthUser
    session: AuthSession | None = None
