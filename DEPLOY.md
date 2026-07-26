# PollPulse — Free Production Deployment Runbook

```
Angular (Vercel)  ──HTTPS + WSS──►  Spring Boot (Fly.io)  ──►  Postgres (Neon)
                                            │
                                            └──►  Redis (Upstash)
```

All four services have a free tier. You create the accounts; the config files are already in the repo:
- Backend: `backend/Pollpulse-API/pollpulse-api/{Dockerfile, fly.toml, .dockerignore}` + `src/main/resources/application-prod.properties`
- Frontend: `frontend/pollpulse-web/{vercel.json}` + `src/environments/environment.prod.ts`

Deploy in this order: **Neon → Upstash → Fly (backend) → Vercel (frontend) → final CORS wiring**.

---

## 0. Install the CLIs

```bash
brew install flyctl        # Fly.io
npm  install -g vercel     # Vercel
# openssl is already on macOS (used to generate the JWT secret)
```

Generate a JWT secret now and keep it handy:
```bash
openssl rand -base64 48
```

---

## 1. Postgres — Neon

1. Sign up at https://neon.tech → **Create project** (name it `pollpulse`, any region).
2. On the project dashboard, open **Connection Details** and copy the **pooled** connection string. It looks like:
   ```
   postgresql://<user>:<password>@<host>-pooler.<region>.aws.neon.tech/<db>?sslmode=require
   ```
3. Split it into three values (you'll paste these into Fly in step 3):
   - `DB_USERNAME` = `<user>`
   - `DB_PASSWORD` = `<password>`
   - `DATABASE_URL` = `jdbc:postgresql://<host>-pooler.<region>.aws.neon.tech/<db>?sslmode=require`
     (note the **`jdbc:`** prefix and that user/password are NOT in this URL)

> You do **not** create tables or the `polling` schema by hand — Flyway (`V1`, `V2`) creates everything on first boot.

---

## 2. Redis — Upstash

1. Sign up at https://upstash.com → **Create Database** (Redis, any region, TLS enabled by default).
2. On the database page, find the connection URL with the **`rediss://`** (TLS) scheme:
   ```
   rediss://default:<password>@<host>.upstash.io:<port>
   ```
3. That whole string is your `REDIS_URL` (used in step 3).

> Upstash supports Pub/Sub (needed for the fan-out + presence counter). The free tier has a monthly command limit — fine for a demo.

---

## 3. Backend — Fly.io

```bash
cd backend/Pollpulse-API/pollpulse-api

fly auth signup          # or: fly auth login
fly launch --no-deploy   # detects the Dockerfile + fly.toml
#   → when prompted, KEEP the existing fly.toml/config, pick a UNIQUE app name and a region.
#   → if it renamed the app, note the name; it becomes https://<app-name>.fly.dev
```

Set all secrets (paste the values from steps 1–2; leave CORS as a placeholder for now):
```bash
fly secrets set \
  DATABASE_URL="jdbc:postgresql://<neon-host>-pooler.<region>.aws.neon.tech/<db>?sslmode=require" \
  DB_USERNAME="<neon-user>" \
  DB_PASSWORD="<neon-password>" \
  REDIS_URL="rediss://default:<upstash-password>@<host>.upstash.io:<port>" \
  POLLPULSE_JWT_SECRET="<paste openssl output>" \
  POLLPULSE_CORS_ORIGINS="https://placeholder.vercel.app"
```

Deploy:
```bash
fly deploy
```

Verify (watch Flyway run + app start):
```bash
fly logs                                   # look for "Successfully applied ... migration" + "Started PollpulseApiApplication"
curl https://<app-name>.fly.dev/actuator/health   # → {"status":"UP"}
```

**Note your backend URL:** `https://<app-name>.fly.dev`

---

## 4. Frontend — Vercel

1. Put the real backend URL into the prod environment file
   `frontend/pollpulse-web/src/environments/environment.prod.ts`:
   ```ts
   export const environment = {
     production: true,
     apiBaseUrl: 'https://<app-name>.fly.dev',
     wsUrl: 'wss://<app-name>.fly.dev/ws',
   };
   ```
2. Deploy:
   ```bash
   cd frontend/pollpulse-web
   vercel            # first run links the project (accept defaults; vercel.json handles build + SPA rewrites)
   vercel --prod     # production deployment
   ```
3. **Note your frontend URL:** `https://<your-app>.vercel.app`

---

## 5. Final wiring — point CORS at Vercel

Update the backend's allowed origin to the real Vercel URL (this redeploys the backend):
```bash
cd backend/Pollpulse-API/pollpulse-api
fly secrets set POLLPULSE_CORS_ORIGINS="https://<your-app>.vercel.app"
```

---

## 6. Smoke test the live app

Open `https://<your-app>.vercel.app` and:
1. Register an owner → you land on the dashboard.
2. Create a PollPulse → add questions → **Publish**.
3. Copy the share link (or scan the QR) in a second device/incognito tab.
4. In the owner console, **Present** a question → vote as the participant → watch the bar chart and the **👁 connected** count update live.

If all of that works over `https://` + `wss://`, you're fully deployed. 🎉

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| App OOMs on startup (`fly logs` shows Killed) | In `fly.toml` set `memory = "1gb"`, then `fly deploy` |
| `/actuator/health` 503 | Check `fly logs` — usually a bad `DATABASE_URL`/`REDIS_URL` secret |
| Login works but live results/presence don't | WebSocket blocked — confirm `wsUrl` is `wss://…/ws` and `min_machines_running = 1` |
| Browser console CORS error | `POLLPULSE_CORS_ORIGINS` must exactly equal the Vercel origin (no trailing slash) |
| Flyway error in logs | Ensure `DATABASE_URL` has `?sslmode=require` and the Neon role can CREATE SCHEMA |
| Deep link `/p/<slug>` 404 on refresh | Vercel not applying `vercel.json` rewrites — redeploy from `frontend/pollpulse-web` |

## Notes / free-tier limits
- Fly: one warm `shared-cpu-1x` machine keeps WebSockets alive. `auto_stop_machines = false` is intentional.
- Neon: use the **pooled** host; serverless Postgres has low connection limits (HikariCP defaults are fine).
- Upstash: monthly command cap on free tier; Pub/Sub + presence count against it but demo usage is small.
