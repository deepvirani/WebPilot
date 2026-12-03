import os
from pathlib import Path

import httpx
from dotenv import dotenv_values
from fastapi import HTTPException
from google import genai
from google.genai.errors import APIError
from google.genai.types import GenerateContentConfig
from pydantic import BaseModel

PROJECT_ROOT = Path(__file__).resolve().parents[2]
ENV_FILES = (PROJECT_ROOT / "backend" / ".env", PROJECT_ROOT / ".env")
PLACEHOLDER_API_KEY = "replace_with_your_key_when_needed"
DEFAULT_GEMINI_MODEL = "gemini-4-hydrogen"


def get_config_value(name: str) -> str | None:
    environment_value = os.getenv(name)
    if environment_value and environment_value.strip() != PLACEHOLDER_API_KEY:
        return environment_value.strip()

    for env_file in ENV_FILES:
        file_value = dotenv_values(env_file).get(name)
        if isinstance(file_value, str) and file_value.strip():
            if file_value.strip() != PLACEHOLDER_API_KEY:
                return file_value.strip()
    return None


def generate_structured_response(
    contents: str,
    response_schema: type[BaseModel],
    system_instruction: str,
    *,
    max_output_tokens: int = 2048,
) -> str:
    api_key = get_config_value("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="Set GEMINI_API_KEY in backend/.env or the project-root .env to use Gemini features.",
        )

    model = get_config_value("GEMINI_MODEL") or DEFAULT_GEMINI_MODEL
    client = genai.Client(api_key=api_key)
    try:
        response = client.models.generate_content(
            model=model,
            contents=contents,
            config=GenerateContentConfig(
                system_instruction=system_instruction,
                response_mime_type="application/json",
                response_schema=response_schema,
                temperature=0.2,
                max_output_tokens=max_output_tokens,
            ),
        )
    except APIError as error:
        if error.code == 404:
            detail = (
                f"Gemini model '{model}' was not found or is unavailable to this API key. "
                "Check GEMINI_MODEL and model access."
            )
        elif error.code == 503:
            detail = (
                "Gemini is temporarily unavailable (HTTP 503), usually because the service "
                "or selected model is overloaded. Wait briefly, then try again."
            )
        else:
            detail = (
                f"Gemini request failed with status {error.code}. "
                "Check the API key, model access, and request settings."
            )
        raise HTTPException(
            status_code=502,
            detail=detail,
        ) from error
    except httpx.HTTPError as error:
        raise HTTPException(
            status_code=502,
            detail="Could not connect to Gemini. Check the backend network connection and try again.",
        ) from error
    finally:
        client.close()

    if not response.text:
        raise HTTPException(
            status_code=502,
            detail="Gemini returned an empty response.",
        )
    return response.text
