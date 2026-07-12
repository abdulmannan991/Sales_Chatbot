# AgenticEra Sales Companion — Deployment Guide

This guide walks you through deploying the Era Sales Companion application to a production environment.

## Architecture Overview

The application consists of two main parts:
1. **Backend**: FastAPI web service using OpenAI Agents SDK to talk to Gemini.
2. **Frontend**: Next.js (React) static/dynamic website with Tailwind CSS interface and a password-gate protection mechanism.

---

## Part 1: Backend Deployment

The backend of Era requires a Python runner environment (Python 3.10+).

### Option A: Deploy on Cloud Providers (Railway, Render, Fly.io)

1. Connect your Github Repository to your provider.
2. Select the `/backend` folder as the root directory of the application.
3. Configure the following environment variables on the hosting platform:
   - `GEMINI_API_KEY`: Your Google Gemini API Key.
   - `APP_PASSWORD`: The access password your sales team will enter.
   - `GEMINI_MODEL`: (Optional, defaults to `gemini-2.5-flash`).
4. Set the Start Command to:
   ```bash
   uvicorn main:app --host 0.0.0.0 --port $PORT
   ```
5. Record your public Backend URL, e.g. `https://era-backend.railway.app`

### Option B: Deploy on a Private VPS (pm2 + Nginx)

1. SSH into your VPS.
2. Navigate to your app backend folder and setup virtual environment:
   ```bash
   cd backend
   python3 -m venv venv
   source venv/bin/activate
   pip install -r requirements.txt
   ```
3. Set environment variables in systemd or PM2:
   ```bash
   pm2 start "uvicorn main:app --host 127.0.0.1 --port 8000" --name "era-backend"
   ```
4. Reverse-proxy Nginx to `http://127.0.0.1:8000` with SSL enabled.

---

## Part 2: Frontend Deployment

The frontend of Era is built with Next.js and compiled into a production package.

### Option A: Deploy on Vercel

1. Import your repository on Vercel.
2. Set the root directory of the project to `/frontend`.
3. Add the following environment variable:
   - `NEXT_PUBLIC_API_URL`: Set this to your live Backend URL (e.g. `https://era-backend.railway.app`).
4. Deploy the application. Vercel will output a live domain (e.g. `https://sales.agenticera.com` or `https://era.vercel.app`).

### Option B: Deploy on VPS (PM2/Node)

1. In your frontend directory on the server, create a `.env.local` containing:
   ```env
   NEXT_PUBLIC_API_URL=https://your-backend-subdomain.domain.com
   ```
2. Install dependencies, build the static client and start:
   ```bash
   npm install
   npm run build
   pm2 start "npm run start -- -p 3000" --name "era-frontend"
   ```
3. Route Nginx traffic from your subdomain to `http://127.0.0.1:3000`.

---

## Part 3: Security Hardening

- **CORS Protection**: Once your live frontend URL is finalized, edit `backend/main.py` and replace `allow_origins=["*"]` with your specific frontend domain:
  ```python
  allow_origins=["https://sales.agenticera.com"]
  ```
- **Password Rotation**: Keep the `APP_PASSWORD` environment variable secure. You can change it anytime on the hosting provider and restart the backend to lock out older sessions.
