# Architecture: Real-Time DevOps Server Health Monitor & Incident Dashboard

## Component Map
| Component | Responsibility | Technology |
|---|---|---|
| Protected dashboard routes | SSR authenticated operations UI | Next.js App Router Server Components |
| Interactive panels/forms | Client-side refresh, SSE subscription, CRUD forms | React components inside Next.js |
| API route handlers | Auth, CRUD, metrics ingestion, dashboard data, SSE stream | Next.js Route Handlers |
| Session layer | Session lookup, rotation, logout invalidation | Redis |
| Cache layer | Dashboard aggregate cache and incident counters | Redis |
| Real-time bus | Metric and incident events per user channel | Redis Pub/Sub + Server-Sent Events |
| Persistence layer | Relational source of truth | PostgreSQL |
| Styling | Responsive operational UI | Tailwind CSS |
| Business logic | Health classification, incident escalation, SLA analytics | TypeScript service modules |

## Data Flow

```text
Browser UI
  → Next.js route handler/server component
    → Redis session lookup (`session:<id>`)
      → Redis cache lookup (`dashboard:<userId>`)
        → PostgreSQL query on cache miss
          → Redis cache set with short TTL
            → JSON response / SSR render
```

Metrics ingestion write path:

```text
Monitoring agent / demo simulator
  → POST /api/metrics/ingest
    → validate payload with Zod
      → PostgreSQL transaction: insert metric + update server snapshot
        → incident engine evaluates thresholds
          → PostgreSQL upsert/open incident when needed
            → Redis cache invalidation
              → Redis publish (`ops:user:<userId>`) metric_update / incident_update
                → Browser EventSource receives event and refreshes dashboard
```

## Database Design

Core tables:
- `users`
- `servers`
- `metric_samples`
- `incidents`
- `audit_events`

Performance indexes:
- `servers(owner_id, status)`
- `metric_samples(server_id, sampled_at DESC)`
- `metric_samples(owner_id, sampled_at DESC)`
- `incidents(owner_id, status, severity)`
- `incidents(server_id, status)`
- `audit_events(owner_id, created_at DESC)`

## Security Decisions
- Passwords are hashed with PBKDF2-HMAC using per-user salt.
- Session IDs are cryptographically random and stored only as HTTP-only cookies.
- Session data is stored in Redis with TTL; logout deletes the Redis key.
- Every API route resolves the user from Redis before touching PostgreSQL.
- PostgreSQL queries always include `owner_id` for user-scoped resources.

## Real-Time Strategy
- Redis Pub/Sub is used as the real-time transport inside the backend.
- The browser consumes Server-Sent Events from `/api/events`.
- On every write, cache keys are invalidated before the event is published.
- The client refreshes `/api/dashboard` immediately after receiving an event.

## Caching Strategy
| Key | Purpose | TTL |
|---|---|---:|
| `session:<sessionId>` | user session state | 7 days |
| `dashboard:<userId>` | aggregated dashboard response | 20 seconds |
| `incident-count:<userId>` | fast badge counter for open incidents | 60 seconds |

## API Surface
```http
POST   /api/auth/signup
POST   /api/auth/login
POST   /api/auth/logout
GET    /api/auth/me
GET    /api/dashboard
GET    /api/events
GET    /api/servers
POST   /api/servers
GET    /api/servers/:id
PATCH  /api/servers/:id
DELETE /api/servers/:id
GET    /api/incidents
POST   /api/incidents
PATCH  /api/incidents/:id
POST   /api/metrics/ingest
```

## Architecture Boundaries
- Route handlers map HTTP to service calls.
- Services own business rules and cache invalidation.
- Repositories own SQL only.
- Redis module owns sessions/cache/pub-sub mechanics.
- UI never bypasses API/service contracts.
