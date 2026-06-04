from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.core.config import validate_settings
from backend.routes.auth import router as auth_router
from backend.routes.chat import router as chat_router
from backend.routes.health import router as health_router
from backend.routes.sessions import router as sessions_router
from backend.routes.plant import router as plant_router

app = FastAPI()
validate_settings()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(auth_router, prefix="/auth")
app.include_router(sessions_router)
app.include_router(chat_router)
app.include_router(plant_router)
