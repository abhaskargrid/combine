from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter()

# Data models for the auth requests
class UserAuth(BaseModel):
    email: str
    password: str

@router.post("/signup")
async def signup(user: UserAuth):
    # This is a placeholder for your future Supabase signup logic
    return {"message": "User created successfully", "email": user.email}

@router.post("/login")
async def login(user: UserAuth):
    # This is a placeholder for your future Supabase login logic
    if user.email == "test@test.com" and user.password == "password":
        return {"access_token": "mock-jwt-token-123", "token_type": "bearer"}
    
    raise HTTPException(status_code=401, detail="Invalid credentials")