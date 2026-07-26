# PollPulse

**PollPulse** is a real-time, anonymous audience-polling app. An owner builds a survey, publishes it behind a shareable link (or QR code), and drives it live: participants join with no login, vote on the currently-presented question, and everyone watches the results update **instantly** as votes come in.

It’s built as a full-stack app (Angular + Spring Boot) with a **Redis hot-path + Postgres source-of-truth** architecture and **WebSocket fan-out** for the live experience.

---

## ✨ Features

- **Four question types** — open text (word cloud), single choice, multiple choice, and rating.
- **Live, owner-driven flow** — the owner *presents* one question at a time; participants can’t skip ahead.
- **Real-time results** — bar charts (single/multi), running average (rating), and a word cloud (open text) that update live over WebSockets.
- **Anonymous but abuse-resistant voting** — one vote per participant per question (Redis-backed dedup / idempotency).
- **Live presence counter** — “👁 N connected”, broadcast to everyone in real time.
- **QR-code join** — participants scan to join instantly.
- **Survey lifecycle** — `DRAFT → LIVE → CLOSED`, with server-enforced rules (edit only in draft, invalidate link on close).
- **Owner accounts** — JWT auth (register / login), and each owner sees and manages only their **own** surveys.
- **Dashboard** — searchable, status-filterable list of your polls; view results of any past (closed) poll.
- **Durable results** — aggregates are computed from Postgres (source of truth), so history survives cache eviction.

---

## 🧱 Tech stack

| Layer | Technology |
|---|---|
| **Frontend** | Angular 20 (standalone components + signals), RxJS, `@stomp/rx-stomp` (STOMP over WebSocket), `qrcode`, SCSS |
| **Backend** | Spring Boot 4 (Java 21), Spring Security (JWT), Spring WebSocket (STOMP), Spring Data JPA / Hibernate, Flyway |
| **Database** | PostgreSQL |
| **Cache / Realtime** | Redis — atomic vote counters, Pub/Sub fan-out across instances, vote dedup, presence |
| **Auth** | JWT (`jjwt`) + BCrypt |
| **Deployment** | Vercel (frontend) · Render (backend, Docker) · Neon (Postgres) · Upstash (Redis) |

---

## 🏗️ Architecture

```mermaid
graph LR
    O[Owner console<br/>Angular] -- HTTPS + WSS --> API[Spring Boot API]
    P[Participants<br/>Angular] -- HTTPS + WSS --> API
    API <--> PG[(PostgreSQL<br/>source of truth)]
    API <--> R[(Redis<br/>counters · Pub/Sub · presence)]
```

**How the live path works**
1. A participant’s vote hits the REST API.
2. The API checks a **Redis dedup key** (one vote per participant/question), increments **atomic Redis counters**, and persists the response to **Postgres**.
3. The new aggregate is **published to a Redis Pub/Sub channel** → every API instance receives it → each forwards it to its local STOMP subscribers.
4. All connected clients on `/topic/surveys/{slug}` get the update over WebSocket — the chart moves instantly, no matter which server they’re connected to.

Redis is the fast hot path (counters + fan-out + presence); **Postgres is the durable source of truth** used for owner/past-survey results.


## 🚀 Running locally

### Prerequisites
- **Java 21+** (the project targets Java 21)
- **Node.js 20+** and the Angular CLI
- **PostgreSQL 16** and **Redis 7** running locally (native installs or Docker)


### 1. Start the backend  → http://localhost:8080
```bash
cd backend/Pollpulse-API/pollpulse-api
./mvnw spring-boot:run
```
- Uses the dev config in `application.properties` (Postgres `pollpulse`, Redis `localhost:6379`).
- Verify: `curl http://localhost:8080/actuator/health` → `{"status":"UP"}`
- > Tip: if your default `java` is older than 21, point `JAVA_HOME` at a JDK 21+ before running Maven.

### 2. Start the frontend  → http://localhost:4200
```bash
cd frontend/pollpulse-web
npm install
npm start
```

### 3. Try it
1. Open http://localhost:4200 → **register** an owner.
2. Create a poll → add questions → **Publish**.
3. Copy the share link (or scan the QR) in another tab/device — that’s the participant view.
4. Back in the console, **Present** a question → vote as the participant → watch results and the count update live.