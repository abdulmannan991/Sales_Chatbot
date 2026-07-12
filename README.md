# Era — AgenticEra Internal Sales Assistant

An internal chatbot for AgenticEra's salesperson. He pastes a client's question
(technical or not) and gets a plain-English answer plus a ready line to say
back to the client. Not client-facing — protected by a shared password.

## What's inside

```
backend/     FastAPI + OpenAI Agents SDK (configured for Gemini)
frontend/    Next.js chat UI with a password gate
```

## 1. Run it locally

### Backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# edit .env: add your GEMINI_API_KEY (from https://aistudio.google.com/apikey)
# and set APP_PASSWORD to whatever password you want the salesperson to use
uvicorn main:app --reload --port 8000
```

Backend now runs at `http://localhost:8000`. Check `http://localhost:8000/health`.

### Frontend

```bash
cd frontend
npm install
cp .env.local.example .env.local
# NEXT_PUBLIC_API_URL should point at your backend (localhost:8000 for now)
npm run dev
```

Frontend runs at `http://localhost:3000`. Open it, enter the password you set
in `APP_PASSWORD`, and start chatting.

## 2. Update the assistant's knowledge

Everything the bot knows about AgenticEra lives in `backend/system_prompt.md`.
Edit that file any time your services, projects, or messaging change — no code
changes needed. Restart the backend after editing to pick up changes.

## 3. Deploy so you can share a link

**Backend** — deploy `backend/` to Railway, Render, or your own VPS:
- Set `GEMINI_API_KEY` and `APP_PASSWORD` as environment variables on the host
- Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
- Note the deployed URL, e.g. `https://era-backend.up.railway.app`

**Frontend** — deploy `frontend/` to Vercel:
- Import the `frontend/` folder as a project
- Set `NEXT_PUBLIC_API_URL` to your deployed backend URL
- Deploy — Vercel gives you a shareable link, e.g. `https://era.vercel.app`

Once both are live, that Vercel link is what you give the salesperson. He'll
enter the password once (stored in his browser) and can use it from his phone
or laptop on calls.

### If deploying on your own VPS instead

You already run a VPS (used for the real estate project). You can host both
pieces there instead of Railway/Vercel:
- Backend: run with `uvicorn` behind a process manager (e.g. `pm2` or a
  `systemd` service), reverse-proxied through Nginx on a subdomain
- Frontend: `npm run build && npm run start`, also reverse-proxied through
  Nginx on a subdomain (or the same domain under a different path)
- Point `NEXT_PUBLIC_API_URL` at the backend's public subdomain

## 4. Security notes

- `APP_PASSWORD` is a simple shared secret — good enough for "don't let this
  wander to strangers," not bank-grade. Don't put anything in the system
  prompt you wouldn't want leaking if the password got shared.
- Once you have a real deployed frontend URL, tighten `allow_origins` in
  `backend/main.py` from `"*"` to that exact URL.

## Tested

Both backend and frontend were built and smoke-tested locally end-to-end
(server startup, `/health`, `/auth/check` with correct and incorrect
passwords, and a full production `next build`). The one thing not testable
without a real key is an actual Gemini response — that'll work as soon as a
valid `GEMINI_API_KEY` is in `.env`.
