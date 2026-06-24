# SPEC: Real-Time DevOps Server Health Monitor & Incident Dashboard

## Objective
Build a production-quality Next.js application that monitors server health in real time, manages incidents through an operational workflow, and demonstrates gold-standard architecture for Next.js, Tailwind CSS, Redis, and PostgreSQL.

## Target Evaluator Requirements
This application is designed for the AfterQuery full-stack track and intentionally uses only the required stack:

- **Framework**: Next.js App Router with server-rendered protected pages and API route handlers.
- **Styling**: Tailwind CSS utility-first responsive UI.
- **Caching & State**: Redis for user sessions, dashboard cache, incident counters, and real-time pub/sub events.
- **Database**: PostgreSQL SQL schema with optimized indexes and relational constraints.

## Core Entities
- **User**: an authenticated operations engineer with Redis-backed sessions.
- **Server**: monitored infrastructure node owned by a user.
- **MetricSample**: CPU, memory, disk, latency, network, and uptime measurements received from agents.
- **Incident**: operational issue created manually or automatically from health thresholds.
- **AuditEvent**: immutable activity record for operational accountability.

## Functional Requirements

### FR-001: Secure signup, login, logout, and session tracking
- **Given** a valid email, name, and password
- **When** a user signs up
- **Then** their password is hashed and a session ID is stored in Redis.
- **Acceptance**: the browser receives an HTTP-only cookie and protected pages redirect unauthenticated users to `/login`.

### FR-002: Server CRUD
- **Given** an authenticated user
- **When** they create, list, update, or delete monitored servers
- **Then** all operations are scoped to that user in PostgreSQL.
- **Acceptance**: users cannot access another user's servers.

### FR-003: Metrics ingestion
- **Given** a monitored server and metric payload
- **When** `/api/metrics/ingest` receives the sample
- **Then** the sample is persisted in PostgreSQL, the server snapshot is updated, Redis dashboard cache is invalidated, and a real-time event is published.

### FR-004: Automatic incident creation and workflow management
- **Given** critical server metrics
- **When** thresholds are breached
- **Then** the system opens or updates an incident and publishes an incident event.
- **Acceptance**: incidents support `open`, `acknowledged`, and `resolved` workflow states.

### FR-005: Real-time dashboard updates
- **Given** an authenticated browser session
- **When** metrics or incidents change
- **Then** the UI receives Redis-backed Server-Sent Events and refreshes dashboard data without manual reload.

### FR-006: Reporting and analytics
- **Given** a user's servers, metrics, and incidents
- **When** the dashboard loads
- **Then** it displays health score, open incidents, critical servers, SLA risk, MTTA/MTTR, incident pipeline, and latency trend data.

## Non-Functional Requirements

### NFR-001: Production containerization
- The app must include an Alpine-based multi-stage `Dockerfile` and `compose.yaml` with PostgreSQL and Redis.

### NFR-002: SQL performance
- Every frequent query must be backed by indexes on owner, status, server, and time dimensions.

### NFR-003: Security hygiene
- No secrets in code.
- `.env.example` documents runtime configuration.
- Sessions are HTTP-only, same-site, Redis-backed, and expiration-bound.

### NFR-004: Test automation
- Business logic, analytics, validation, and incident classification must be covered with Vitest.

### NFR-005: Professional documentation
- The repository must include `README.md`, `SPEC.md`, `ARCHITECTURE.md`, `CONTEXT.md`, and exact commands for setup, Docker, migrations, seeding, and tests.
