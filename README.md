# Real-Time DevOps Server Health Monitor & Incident Dashboard

A production-quality web application built exactly for the AfterQuery full-stack requirements: **Next.js**, **Tailwind CSS**, **Redis**, and **PostgreSQL**. The app monitors infrastructure health, stores time-series metrics, manages incident workflows, and uses Redis for sessions, caching, and real-time data synchronization.

> Portfolio signal: this is not a visual mockup. It includes authentication, SQL CRUD, Redis-backed sessions, Redis dashboard caching, Redis pub/sub real-time updates, PostgreSQL migrations, Docker Compose, seeded demo data, and automated tests for business logic.

## Required Stack Compliance

| Requirement | Implementation |
|---|---|
| Next.js | App Router, SSR protected pages, API route handlers, Server Components |
| Tailwind CSS | Responsive utility-first dashboard, forms, incident lanes, status cards |
| Redis | Session store, dashboard aggregate cache, incident counter invalidation, pub/sub event bus |
| SQL Database | PostgreSQL schema with relational tables, indexes, constraints, and optimized aggregate queries |

## Core Features

- **User authentication**: signup, login, logout, HTTP-only session cookie, Redis session TTL.
- **Server CRUD**: create, read, update, delete monitored infrastructure records in PostgreSQL.
- **Metrics ingestion**: authenticated endpoint persists samples and updates server snapshots.
- **Automatic incidents**: health engine opens/resolves incidents from CPU, memory, disk, and latency thresholds.
- **Real-time dashboard**: Redis Pub/Sub feeds Server-Sent Events; UI refreshes without manual reload.
- **Reporting analytics**: health score, SLA risk, incident counts, MTTA, MTTR, trend chart, incident pipeline.
- **Production hygiene**: Alpine Dockerfile, Docker Compose, `.env.example`, SQL migrations, seed script, CI quality gate.

## Architecture Overview

```text
Browser UI
  -> Next.js Server Component / API Route
    -> Redis session lookup
      -> Redis dashboard cache lookup
        -> PostgreSQL query on cache miss
          -> Redis cache set
            -> SSR page or JSON response
```

Write path:

```text
POST /api/metrics/ingest
  -> validate payload with Zod
    -> PostgreSQL transaction inserts metric and updates server
      -> health engine classifies status
        -> incident is opened/updated/resolved
          -> Redis dashboard cache invalidated
            -> Redis pub/sub event published
              -> browser EventSource refreshes dashboard
```

## Repository Layout

```text
src/app/                 # Next.js pages and API route handlers
src/components/          # Tailwind UI and client-side real-time components
src/lib/auth/            # Redis-backed sessions and password hashing
src/lib/db/              # PostgreSQL pool and row mappers
src/lib/redis/           # Redis client, cache, keys, pub/sub helpers
src/lib/repositories/    # SQL data access layer
src/lib/services/        # Business logic, incident engine, dashboard cache orchestration
db/migrations/           # PostgreSQL schema
scripts/                 # migrate and seed scripts
tests/                   # Vitest coverage for business logic and validation
Dockerfile
compose.yaml
```

## Prerequisites

- Node.js 20+
- Docker Compose v2+ for PostgreSQL and Redis
- PostgreSQL 16+ and Redis 7+ if running services manually

## Environment Setup

```bash
cp .env.example .env
```

For local non-Docker development, update `.env` to:

```text
DATABASE_URL=postgresql://ops:ops@localhost:5432/ops_monitor
REDIS_URL=redis://localhost:6379
```

## Run with Docker Compose

```bash
cp .env.example .env
docker compose up --build
```

In another terminal, run migrations and seed demo data inside the app container:

```bash
docker compose exec app npm run db:migrate
docker compose exec app npm run db:seed
```

Open:

```text
http://localhost:3000
```

Demo credentials after seeding:

```text
ops@example.com / Str0ngPass!2026
```

## Run Locally Against Dockerized PostgreSQL and Redis

Start dependencies:

```bash
docker compose up -d postgres redis
```

Install and prepare the app:

```bash
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

Open `http://localhost:3000`.

## Automated Tests

```bash
npm run typecheck
npm test
npm run build
```

The tests cover:

- health classification and automatic incident escalation
- SLA risk and dashboard summary logic
- Zod validation for auth, server CRUD, and metric ingestion

## API Examples

Create a server after logging in through the browser:

```bash
curl -X POST http://localhost:3000/api/servers \
  -H 'content-type: application/json' \
  -b cookies.txt -c cookies.txt \
  -d '{
    "name":"Payments API",
    "hostname":"payments-api-01.internal",
    "region":"eu-west-1",
    "environment":"production",
    "serviceTier":"critical",
    "checkIntervalSeconds":30
  }'
```

Ingest a metric sample:

```bash
curl -X POST http://localhost:3000/api/metrics/ingest \
  -H 'content-type: application/json' \
  -b cookies.txt \
  -d '{
    "serverId":"<server-uuid>",
    "cpuPercent":97,
    "memoryPercent":91,
    "diskPercent":88,
    "latencyMs":1500,
    "networkRxKbps":18000,
    "networkTxKbps":12000,
    "uptimeSeconds":90000
  }'
```

That write persists to PostgreSQL, opens/updates an incident, invalidates Redis dashboard cache, and publishes a Redis event consumed by the UI.

## Database Notes

The migration creates:

- `users`
- `servers`
- `metric_samples`
- `incidents`
- `audit_events`

Indexes are included for owner-scoped reads, status filtering, metric time windows, incident workflow lanes, and audit event history.

## Production Considerations

- Use managed PostgreSQL and managed Redis with TLS in production.
- Set `SESSION_COOKIE_NAME`, `SESSION_TTL_SECONDS`, and secure environment-specific URLs.
- Put Next.js behind HTTPS so secure cookies are enforced.
- Add an external monitoring agent or scheduled job to post metrics to `/api/metrics/ingest`.
- Keep Redis TTLs short for analytics caches so dashboards remain fast but fresh.
