"""
Agent setup for AgenticEra's internal sales assistant ("Era").

Uses the OpenAI Agents SDK, pointed at Gemini via Gemini's OpenAI-compatible
endpoint instead of OpenAI directly. This lets us use the Agents SDK's
Runner/streaming interface while the actual model calls go to Gemini.
"""

import os
from pathlib import Path
from typing import Optional

from agents import Agent, OpenAIChatCompletionsModel, set_tracing_disabled
from openai import AsyncOpenAI

# Tracing tries to upload to OpenAI's dashboard by default — disable since
# we're not using OpenAI as the model provider.
set_tracing_disabled(True)

GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai/"


def _load_system_prompt() -> str:
    prompt_path = Path(__file__).parent / "system_prompt.md"
    return prompt_path.read_text(encoding="utf-8")


def create_era_agent(api_key: Optional[str] = None) -> Agent:
    key = api_key or os.getenv("GEMINI_API_KEY")
    if not key:
        raise RuntimeError(
            "GEMINI_API_KEY is not set. Please set it in backend/.env or configure it in the UI Settings."
        )

    _gemini_client = AsyncOpenAI(
        base_url=GEMINI_BASE_URL,
        api_key=key,
    )

    _model = OpenAIChatCompletionsModel(
        model=GEMINI_MODEL,
        openai_client=_gemini_client,
    )

    return Agent(
        name="Era",
        instructions=_load_system_prompt(),
        model=_model,
    )


# For backward compatibility, define a default era_agent
era_agent = None
default_key = os.getenv("GEMINI_API_KEY")
if default_key:
    try:
        era_agent = create_era_agent(default_key)
    except Exception:
        pass

