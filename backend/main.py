import os
from typing import List, Optional

from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from agent import era_agent, create_era_agent
from agents import Runner
from pathlib import Path

app = FastAPI(title="AgenticEra Internal Sales Assistant")

# Tighten allow_origins to your deployed frontend URL once you have it.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

APP_PASSWORD = os.getenv("APP_PASSWORD")
WORKSPACE_ROOT = Path(__file__).parent.parent
FILE_MAP = {
    "backend-main": "backend/main.py",
    "backend-agent": "backend/agent.py",
    "backend-prompt": "backend/system_prompt.md",
    "backend-req": "backend/requirements.txt",
    "backend-env": "backend/.env.example",
    "frontend-page": "frontend/app/page.tsx",
    "frontend-chat": "frontend/components/ChatWindow.tsx",
    "frontend-gate": "frontend/components/PasswordGate.tsx",
    "docs-deploy": "docs-deploy/deploy_guide.md"
}


class ChatTurn(BaseModel):
    role: str  # "user" or "assistant"
    content: str


class ChatRequest(BaseModel):
    message: str
    history: List[ChatTurn] = []


def _check_password(x_app_password: Optional[str]) -> None:
    if not APP_PASSWORD:
        # No password configured — fine for local dev, not recommended for
        # a public deploy. Set APP_PASSWORD in production.
        return
    if x_app_password != APP_PASSWORD:
        raise HTTPException(status_code=401, detail="Invalid password")


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/auth/check")
async def auth_check(x_app_password: Optional[str] = Header(default=None)):
    _check_password(x_app_password)
    has_key = bool(os.getenv("GEMINI_API_KEY"))
    return {"ok": True, "has_gemini_key": has_key}


@app.get("/api/code-files")
async def get_code_files(x_app_password: Optional[str] = Header(default=None)):
    _check_password(x_app_password)
    
    response = {}
    for file_id, rel_path in FILE_MAP.items():
        file_path = WORKSPACE_ROOT / rel_path
        if file_path.exists() and file_path.is_file():
            try:
                response[file_id] = {
                    "path": rel_path,
                    "content": file_path.read_text(encoding="utf-8")
                }
            except Exception as e:
                response[file_id] = {
                    "path": rel_path,
                    "content": f"Error reading file: {str(e)}"
                }
        else:
            response[file_id] = {
                "path": rel_path,
                "content": f"File {rel_path} not found."
            }
    return response


@app.post("/chat")
async def chat(
    req: ChatRequest,
    x_app_password: Optional[str] = Header(default=None),
    x_gemini_api_key: Optional[str] = Header(default=None)
):
    _check_password(x_app_password)

    try:
        agent_to_run = create_era_agent(api_key=x_gemini_api_key)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    input_items = [{"role": turn.role, "content": turn.content} for turn in req.history]
    input_items.append({"role": "user", "content": req.message})

    async def event_stream():
        try:
            result = Runner.run_streamed(agent_to_run, input=input_items)
            async for event in result.stream_events():
                # Text deltas come through as raw response events from the
                # underlying model stream.
                if event.type == "raw_response_event":
                    delta = getattr(event.data, "delta", None)
                    if isinstance(delta, str) and delta:
                        yield delta
        except Exception as exc:  # surface errors into the stream instead of a silent cutoff
            yield f"\n\n[Error: {str(exc)}]"

    return StreamingResponse(event_stream(), media_type="text/plain; charset=utf-8")

