'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiJson } from '@/components/api-client';
import { StatusBadge } from '@/components/ui/status-badge';
import type { DashboardData } from '@/types/domain';

function StatCard({ label, value, hint, tone = 'green' }: { label: string; value: string | number; hint: string; tone?: 'green' | 'amber' | 'red' | 'blue' }) {
  const toneMap = {
    green: 'text-ops-green',
    amber: 'text-ops-amber',
    red: 'text-ops-red',
    blue: 'text-ops-blue'
  };
  return (
    <article className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 shadow-glow">
      <p className="text-sm text-ops-muted">{label}</p>
      <p className={`mt-3 text-4xl font-black tracking-[-0.05em] ${toneMap[tone]}`}>{value}</p>
      <p className="mt-2 text-xs leading-5 text-slate-400">{hint}</p>
    </article>
  );
}

export function RealtimeDashboard({ initialData }: { initialData: DashboardData }) {
  const [data, setData] = useState(initialData);
  const [eventState, setEventState] = useState('connected to SSR snapshot');
  const [pending, setPending] = useState(false);

  const firstServer = data.servers[0];
  const openPipeline = useMemo(() => data.incidents.filter((incident) => incident.status !== 'resolved').slice(0, 6), [data.incidents]);

  async function refresh(reason: string) {
    const next = await apiJson<DashboardData>('/api/dashboard', { cache: 'no-store' });
    setData(next);
    setEventState(reason);
  }

  useEffect(() => {
    const events = new EventSource('/api/events');
    events.addEventListener('ops', (message) => {
      const payload = JSON.parse((message as MessageEvent).data) as { type: string };
      void refresh(`received ${payload.type} via Redis pub/sub`);
    });
    events.onerror = () => setEventState('SSE reconnecting…');
    return () => events.close();
  }, []);

  async function injectSpike() {
    if (!firstServer) return;
    setPending(true);
    try {
      await apiJson('/api/metrics/ingest', {
        method: 'POST',
        body: JSON.stringify({
          serverId: firstServer.id,
          cpuPercent: 97,
          memoryPercent: 91,
          diskPercent: 88,
          latencyMs: 1500,
          networkRxKbps: 18000,
          networkTxKbps: 12000,
          uptimeSeconds: firstServer.uptimeSeconds + 30
        })
      });
      await refresh('manual demo metric posted');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-white/10 bg-white/[0.04] p-4">
        <p className="text-sm text-ops-muted">Real-time state: <span className="font-bold text-ops-green">{eventState}</span></p>
        <button onClick={injectSpike} disabled={!firstServer || pending} className="rounded-2xl bg-ops-green px-4 py-3 text-sm font-black text-slate-950 disabled:cursor-not-allowed disabled:opacity-50">
          {pending ? 'Injecting…' : 'Inject demo metric spike'}
        </button>
      </div>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Health score" value={`${data.summary.averageHealthScore}/100`} hint="Weighted from CPU, memory, disk, and service-tier latency." />
        <StatCard label="Open incidents" value={data.summary.openIncidents} hint="Redis invalidates this count on every incident write." tone={data.summary.openIncidents > 0 ? 'red' : 'green'} />
        <StatCard label="SLA risk" value={`${data.summary.slaRiskPercent}%`} hint="Combines degraded servers with unresolved incident severity." tone={data.summary.slaRiskPercent > 50 ? 'red' : 'amber'} />
        <StatCard label="Avg latency" value={`${data.summary.averageLatencyMs}ms`} hint="Computed from PostgreSQL aggregate queries and cached in Redis." tone="blue" />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <article className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-black">Latency and utilization trend</h2>
            <span className="text-xs text-ops-muted">last 2 hours</span>
          </div>
          <div className="space-y-3">
            {data.trends.length ? data.trends.map((point) => (
              <div key={point.label} className="grid grid-cols-[4rem_1fr] items-center gap-3 text-sm">
                <span className="text-ops-muted">{point.label}</span>
                <div className="space-y-1">
                  <div className="h-2 rounded-full bg-slate-800"><div className="h-2 rounded-full bg-ops-green" style={{ width: `${Math.min(point.avgCpu, 100)}%` }} /></div>
                  <div className="h-2 rounded-full bg-slate-800"><div className="h-2 rounded-full bg-ops-blue" style={{ width: `${Math.min(point.avgMemory, 100)}%` }} /></div>
                  <div className="text-xs text-slate-500">CPU {point.avgCpu}% · Memory {point.avgMemory}% · Latency {point.avgLatency}ms</div>
                </div>
              </div>
            )) : <p className="rounded-2xl border border-dashed border-white/10 p-6 text-ops-muted">No metrics yet. Create a server, then inject a demo metric spike.</p>}
          </div>
        </article>

        <article className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
          <h2 className="mb-4 text-xl font-black">Incident pipeline</h2>
          <div className="space-y-3">
            {openPipeline.length ? openPipeline.map((incident) => (
              <div key={incident.id} className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <StatusBadge value={incident.severity} />
                  <StatusBadge value={incident.status} />
                </div>
                <p className="font-bold text-white">{incident.title}</p>
                <p className="mt-1 text-sm text-ops-muted">{incident.serverName ?? incident.serverId}</p>
              </div>
            )) : <p className="text-sm text-ops-muted">No active incidents. The pipeline is clear.</p>}
          </div>
        </article>
      </section>

      <section className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
        <h2 className="mb-4 text-xl font-black">Monitored servers</h2>
        <div className="grid gap-3 lg:grid-cols-2">
          {data.servers.map((server) => (
            <div key={server.id} className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-black text-white">{server.name}</p>
                  <p className="text-sm text-ops-muted">{server.hostname} · {server.region} · {server.environment}</p>
                </div>
                <StatusBadge value={server.status} />
              </div>
              <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs text-slate-400">
                <span>CPU <b className="block text-white">{server.cpuPercent}%</b></span>
                <span>MEM <b className="block text-white">{server.memoryPercent}%</b></span>
                <span>DISK <b className="block text-white">{server.diskPercent}%</b></span>
                <span>LAT <b className="block text-white">{server.latencyMs}ms</b></span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
