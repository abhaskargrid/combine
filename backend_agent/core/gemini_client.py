"""
backend_agent/core/gemini_client.py
─────────────────────────────────────────────────────────────────────────────
Gemini Client — LLM interface for all agent and skill calls.

WHY MODEL SELECTION?
  The concept magazine (Section 08) mentions "extended thinking" for complex tasks.
  Simple questions (explain, review) → gemini-2.5-flash   (fast, cheap)
  Complex optimization/planning    → gemini-2.5-pro       (more reasoning power)

  The select_model_for_query() function implements this automatically.
─────────────────────────────────────────────────────────────────────────────
"""

import os
import logging
from typing import TypeVar

from google import genai
from google.genai import types
from pydantic import BaseModel

logger = logging.getLogger("gemini_client")

# Keywords that trigger the more powerful model for complex reasoning
_COMPLEXITY_KEYWORDS = {
    "maximize", "minimize", "optimize", "best configuration",
    "parameter sweep", "pareto", "sensitivity analysis",
    "find optimal", "experiment", "what if", "trade-off",
    "debug", "deadlock", "why is", "root cause", "blocking chain",
}


def select_model_for_query(query: str, override: str | None = None) -> str:
    """
    Dynamically select the Gemini model based on query complexity.

    WHY THIS MATTERS:
      Using Pro for every call is ~10x more expensive and slower.
      Simple Q&A and code generation work fine with Flash.
      Optimization and debugging benefit from Pro's deeper reasoning.

    Args:
        query:    The user's natural language query.
        override: Explicit model name from skill.md front matter (takes priority).

    Returns:
        Model name string for the Gemini API.
    """
    if override and override not in ("auto", ""):
        return override

    query_lower = query.lower()
    if any(kw in query_lower for kw in _COMPLEXITY_KEYWORDS):
        logger.info(f"[GeminiClient] Complex query detected → using gemini-2.5-pro")
        return "gemini-2.5-pro"

    return "gemini-2.5-flash"


def init_gemini_client() -> genai.Client:
    """Initialize the Gemini client via Vertex AI."""
    project_id = (
        os.environ.get("GOOGLE_CLOUD_PROJECT")
        or os.environ.get("GCP_PROJECT_ID", "gd-gcp-internship-ds")
    )
    location = (
        os.environ.get("GOOGLE_CLOUD_LOCATION")
        or os.environ.get("GCP_LOCATION", "us-central1")
    )
    return genai.Client(vertexai=True, project=project_id, location=location)


SchemaModelT = TypeVar("SchemaModelT", bound=BaseModel)


class GeminiStructuredGenerator:
    """
    Async wrapper around the Gemini API that returns validated Pydantic models.

    HOW IT WORKS:
      1. Sends a plain-text prompt to Gemini
      2. Forces structured JSON output via response_schema (Pydantic model)
      3. Validates and returns a typed Pydantic object

    WHY STRUCTURED OUTPUT?
      Gemini's response_schema mode forces the LLM to output valid JSON
      matching the schema. This eliminates JSON parsing errors and gives us
      type-safe data. It's equivalent to OpenAI's "structured outputs" mode.

    Usage:
        gen = GeminiStructuredGenerator(model_name="gemini-2.5-flash")
        result: MyModel = await gen.generate(prompt=..., response_schema=MyModel)
    """

    def __init__(self, model_name: str = "gemini-2.5-flash") -> None:
        self._client = init_gemini_client()
        self._model_name = model_name
        logger.info(f"[GeminiClient] Initialized with model={model_name}")

    async def generate(
        self,
        prompt: str,
        response_schema: type[SchemaModelT],
    ) -> SchemaModelT:
        """
        Call Gemini and parse the structured JSON response.

        The LLM CALL happens here. Every LLM invocation in the system
        goes through this method — making it easy to add logging, retries,
        or cost tracking in one place.
        """
        logger.debug(
            f"[GeminiClient] LLM CALL → model={self._model_name} "
            f"schema={response_schema.__name__} prompt_len={len(prompt)}"
        )
        response = await self._client.aio.models.generate_content(
            model=self._model_name,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=response_schema,
                temperature=0.2,
            ),
        )
        result = response_schema.model_validate_json(response.text)
        logger.debug(f"[GeminiClient] LLM CALL DONE → schema={response_schema.__name__}")
        return result


# ── Shared singleton generators (one per model, cached) ───────────────────────

_generators: dict[str, GeminiStructuredGenerator] = {}


def get_generator(model_name: str) -> GeminiStructuredGenerator:
    """Get or create a cached generator for the given model."""
    if model_name not in _generators:
        _generators[model_name] = GeminiStructuredGenerator(model_name=model_name)
    return _generators[model_name]
