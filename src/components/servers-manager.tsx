'use client';

import { FormEvent, useState } from 'react';
import { apiJson } from '@/components/api-client';
import { StatusBadge } from '@/components/ui/status-badge';
import type { Environment, ServerRecord, ServiceTier } from '@/types/domain';

export function ServersManager({ initialServers }: { initialServers: ServerRecord[] }) {
  const [servers, setServers] = useState(initialServers);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: 'Payments API Node',
    hostname: 'pay-api-01.internal',
    region: 'eu-west-1',
    environment: 'production' as Environment,
    serviceTier: 'critical' as ServiceTier,
    checkIntervalSeconds: 30
  });

  async function refresh() {
    setServers(await apiJson<ServerRecord[]>('/api/servers', { cache: 'no-store' }));
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    try {
      await apiJson<ServerRecord>('/api/servers', { method: 'POST', body: JSON.stringify(form) });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create server');
    }
  }

  async function patch(server: ServerRecord, patch: Partial<ServerRecord>) {
    await apiJson<ServerRecord>(`/api/servers/${server.id}`, { method: 'PATCH', body: JSON.stringify(patch) });
    await refresh();
  }

  async function remove(server: ServerRecord) {
    await apiJson(`/api/servers/${server.id}`, { method: 'DELETE' });
    await refresh();
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[0.75fr_1.25fr]">
      <form onSubmit={create} className="space-y-4 rounded-3xl border border-white/10 bg-white/[0.04] p-5">
        <h2 className="text-xl font-black">Register monitored server</h2>
        <label className="block text-sm text-ops-muted">Name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white" /></label>
        <label className="block text-sm text-ops-muted">Hostname<input value={form.hostname} onChange={(e) => setForm({ ...form, hostname: e.target.value })} className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white" /></label>
        <label className="block text-sm text-ops-muted">Region<input value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white" /></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm text-ops-muted">Environment<select value={form.environment} onChange={(e) => setForm({ ...form, environment: e.target.value as Environment })} className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white"><option>production</option><option>staging</option><option>development</option></select></label>
          <label className="block text-sm text-ops-muted">Tier<select value={form.serviceTier} onChange={(e) => setForm({ ...form, serviceTier: e.target.value as ServiceTier })} className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white"><option>critical</option><option>standard</option><option>batch</option></select></label>
        </div>
        <label className="block text-sm text-ops-muted">Check interval seconds<input type="number" min="10" value={form.checkIntervalSeconds} onChange={(e) => setForm({ ...form, checkIntervalSeconds: Number(e.target.value) })} className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white" /></label>
        {error ? <p className="rounded-2xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200">{error}</p> : null}
        <button className="min-h-12 w-full rounded-2xl bg-ops-green font-black text-slate-950">Create server</button>
      </form>

      <section className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
        <h2 className="mb-4 text-xl font-black">Server inventory CRUD</h2>
        <div className="space-y-3">
          {servers.map((server) => (
            <article key={server.id} className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-black text-white">{server.name}</p>
                  <p className="text-sm text-ops-muted">{server.hostname} · {server.region} · {server.environment} · {server.serviceTier}</p>
                </div>
                <StatusBadge value={server.status} />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button onClick={() => patch(server, { serviceTier: server.serviceTier === 'critical' ? 'standard' : 'critical' })} className="rounded-xl border border-white/10 px-3 py-2 text-xs font-bold text-slate-300 hover:bg-white/10">Toggle tier</button>
                <button onClick={() => patch(server, { checkIntervalSeconds: server.checkIntervalSeconds === 30 ? 60 : 30 })} className="rounded-xl border border-white/10 px-3 py-2 text-xs font-bold text-slate-300 hover:bg-white/10">Toggle interval</button>
                <button onClick={() => remove(server)} className="rounded-xl border border-red-400/20 px-3 py-2 text-xs font-bold text-red-200 hover:bg-red-400/10">Delete</button>
              </div>
            </article>
          ))}
          {!servers.length ? <p className="rounded-2xl border border-dashed border-white/10 p-6 text-ops-muted">No servers yet. Create one to start receiving metrics.</p> : null}
        </div>
      </section>
    </div>
  );
}
