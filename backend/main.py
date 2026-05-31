from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from core.config import validate_settings
from routes.auth import router as auth_router
from routes.chat import router as chat_router
from routes.sessions import router as sessions_router

app = FastAPI()
validate_settings()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/connect")
def connect_sim():
    return {"status": "Connection endpoint not implemented for macOS"}

app.include_router(auth_router, prefix="/auth")
app.include_router(sessions_router)
app.include_router(chat_router)
