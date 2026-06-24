# Domain Context

## Portfolio Intent
This repository is a gold-standard full-stack training example for evaluator platforms. It proves the required stack end to end: Next.js SSR/API routes, Tailwind UI, Redis sessions/cache/pub-sub, and PostgreSQL relational persistence.

## Domain Language
- **Server**: monitored host, VM, container node, or API runtime.
- **Metric sample**: time-series health reading from a server agent.
- **Incident**: operational event that requires triage.
- **SLA risk**: percentage of servers or incidents likely to breach operational targets.
- **Health score**: 0–100 score derived from resource utilization, latency, and incident state.

## Implementation Patterns
- Use Zod for request validation.
- Use parameterized SQL through `pg` only.
- Resolve current user through Redis before SQL access.
- Use short-lived Redis caches for analytics and invalidate on writes.
- Use Redis Pub/Sub for real-time browser synchronization via SSE.
- Keep business logic pure and covered by Vitest.

## Quality Gates
- `npm run typecheck`
- `npm test`
- `npm run build`
