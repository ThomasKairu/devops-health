CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'operator' CHECK (role IN ('operator', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS servers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  hostname TEXT NOT NULL,
  region TEXT NOT NULL,
  environment TEXT NOT NULL CHECK (environment IN ('production', 'staging', 'development')),
  service_tier TEXT NOT NULL DEFAULT 'standard' CHECK (service_tier IN ('critical', 'standard', 'batch')),
  check_interval_seconds INTEGER NOT NULL DEFAULT 30 CHECK (check_interval_seconds >= 10),
  status TEXT NOT NULL DEFAULT 'unknown' CHECK (status IN ('healthy', 'warning', 'critical', 'unknown')),
  health_score INTEGER NOT NULL DEFAULT 0 CHECK (health_score BETWEEN 0 AND 100),
  cpu_percent NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (cpu_percent BETWEEN 0 AND 100),
  memory_percent NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (memory_percent BETWEEN 0 AND 100),
  disk_percent NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (disk_percent BETWEEN 0 AND 100),
  latency_ms INTEGER NOT NULL DEFAULT 0 CHECK (latency_ms >= 0),
  uptime_seconds BIGINT NOT NULL DEFAULT 0 CHECK (uptime_seconds >= 0),
  last_seen_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS metric_samples (
  id BIGSERIAL PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  server_id UUID NOT NULL REFERENCES servers(id) ON DELETE CASCADE,
  cpu_percent NUMERIC(5,2) NOT NULL CHECK (cpu_percent BETWEEN 0 AND 100),
  memory_percent NUMERIC(5,2) NOT NULL CHECK (memory_percent BETWEEN 0 AND 100),
  disk_percent NUMERIC(5,2) NOT NULL CHECK (disk_percent BETWEEN 0 AND 100),
  latency_ms INTEGER NOT NULL CHECK (latency_ms >= 0),
  network_rx_kbps INTEGER NOT NULL DEFAULT 0 CHECK (network_rx_kbps >= 0),
  network_tx_kbps INTEGER NOT NULL DEFAULT 0 CHECK (network_tx_kbps >= 0),
  uptime_seconds BIGINT NOT NULL DEFAULT 0 CHECK (uptime_seconds >= 0),
  sampled_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  server_id UUID NOT NULL REFERENCES servers(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'critical')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'acknowledged', 'resolved')),
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'metric-threshold')),
  root_cause TEXT,
  opened_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  acknowledged_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT resolved_requires_timestamp CHECK (status <> 'resolved' OR resolved_at IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS audit_events (
  id BIGSERIAL PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  action TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_users_email_lower ON users (lower(email));
CREATE INDEX IF NOT EXISTS idx_servers_owner_status ON servers (owner_id, status);
CREATE INDEX IF NOT EXISTS idx_servers_owner_environment ON servers (owner_id, environment);
CREATE UNIQUE INDEX IF NOT EXISTS idx_servers_owner_hostname_unique ON servers (owner_id, hostname);
CREATE INDEX IF NOT EXISTS idx_servers_last_seen ON servers (last_seen_at DESC);
CREATE INDEX IF NOT EXISTS idx_metric_samples_server_time ON metric_samples (server_id, sampled_at DESC);
CREATE INDEX IF NOT EXISTS idx_metric_samples_owner_time ON metric_samples (owner_id, sampled_at DESC);
CREATE INDEX IF NOT EXISTS idx_incidents_owner_status_severity ON incidents (owner_id, status, severity);
CREATE INDEX IF NOT EXISTS idx_incidents_server_status ON incidents (server_id, status);
CREATE INDEX IF NOT EXISTS idx_incidents_opened_at ON incidents (opened_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_events_owner_time ON audit_events (owner_id, created_at DESC);
