"""Compatibility shim so `backend.main` resolves when launched from `backend/`."""

from __future__ import annotations

from pathlib import Path

__path__ = [str(Path(__file__).resolve().parent)]
