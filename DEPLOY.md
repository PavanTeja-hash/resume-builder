# Deploying ResumeAI

Backend (Express API + PDF rendering) → **Render**. Frontend (Vite SPA) → **Vercel**. Database → **Neon** (already in use).

Deploy the backend first, because the frontend build needs its URL.

## 1. Backend on Render

1. Push the repo to GitHub (the `backend/` and `frontend/` folders at the root).
2. In Render, go to **New → Blueprint**, pick the repo, and Render reads `render.yaml`.
   Or do it by hand with **New → Web Service**:
   - Root directory: `backend`
   - Runtime: Node 20+
   - Build command: `npm ci`
   - Start command: `npm run migrate && npm start` (the migration is idempotent and safe on every deploy)
   - Health check path: `/api/health` (returns `503` if the database is unreachable)
3. Set the environment variables:

| Variable | Required | Value |
|---|---|---|
| `DATABASE_URL` | yes | Neon connection string (`…?sslmode=require`) |
| `JWT_SECRET` | yes | Long random string. The Blueprint generates one. **Changing it logs everyone out.** |
| `FRONTEND_URL` | yes | Your Vercel URL(s), comma-separated, no trailing slash: `https://your-app.vercel.app` |
| `NODE_ENV` | yes | `production` |
| `GROQ_API_KEY` | recommended | Groq key (primary AI) |
| `GEMINI_API_KEY` | recommended | Gemini key (AI fallback) |
| `TPO_INVITE_CODE` | for TPOs | Code placement officers enter at sign-up. Empty = TPO sign-up disabled. |
| `GROQ_MODEL` | no | Force a single Groq model |
| `CHROME_PATH` | no | Leave empty on Render. The bundled `@sparticuz/chromium` is used. |

`PORT` is set by Render automatically.

4. Deploy, then open `https://<your-service>.onrender.com/api/health`. It should return `{"status":"ok","db":"ok",…}`.
5. Check PDF rendering: download one resume PDF from the deployed app and watch the Render logs.

**Memory:** Chrome needs RAM. `@sparticuz/chromium` needs at least 512 MB and recommends about 1.6 GB, so **Standard (2 GB)** is the safe choice. Starter (512 MB) may work for light use. Applicant ZIPs render PDFs one at a time to keep memory flat. The free plan sleeps when idle, so the first request after a sleep takes about 30–60 s.

**Rate limit:** the API allows 300 requests per 15 minutes per IP. A whole campus behind one college Wi-Fi IP can hit that during a drive. Raise `max` in `backend/src/index.js` if that happens.

## 2. Frontend on Vercel

1. In Vercel, go to **Add New → Project**, pick the repo, and set **Root Directory** to `frontend`.
   The framework (Vite), build command and output directory come from `frontend/vercel.json`.
2. Environment variable (used at **build** time):

| Variable | Value |
|---|---|
| `VITE_API_URL` | Your Render URL, e.g. `https://resume-builder-api.onrender.com` (`/api` is added automatically) |

3. Deploy. `vercel.json` rewrites every route to `index.html`, so deep links such as `/builder/…` and `/r/<slug>` work after a refresh.
4. Copy the final Vercel URL into the backend's `FRONTEND_URL` on Render and redeploy the backend. Add a custom domain too if you use one.

## 3. After the first deploy

- Sign up as **Placement cell** with `TPO_INVITE_CODE` to create a college. Students then pick that college at sign-up (or later, on their dashboard).
- Shared resume links look like `https://<frontend>/r/<slug>`. They are read-only, marked `noindex`, and stop working as soon as the student turns sharing off.

## Local development

```bash
cd backend  && cp .env.example .env   # fill in the values
npm install && npm run migrate && npm run dev     # http://localhost:5000
cd ../frontend && npm install && npm run dev       # http://localhost:5173 (proxies /api)
```

Secrets live only in `backend/.env` (git-ignored). The frontend only ever sees `VITE_API_URL`.
