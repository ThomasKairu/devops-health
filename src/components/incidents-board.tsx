'use client';

import { FormEvent, useState } from 'react';
import { apiJson } from '@/components/api-client';
import { StatusBadge } from '@/components/ui/status-badge';
import type { IncidentRecord, IncidentSeverity, IncidentStatus, ServerRecord } from '@/types/domain';

export function IncidentsBoard({ initialIncidents, servers }: { initialIncidents: IncidentRecord[]; servers: ServerRecord[] }) {
  const [incidents, setIncidents] = useState(initialIncidents);
  const [form, setForm] = useState({
    serverId: servers[0]?.id ?? '',
    title: 'Manual latency investigation',
    description: 'Operations noticed sustained latency and is opening a manual incident for triage.',
    severity: 'warning' as IncidentSeverity
  });
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    setIncidents(await apiJson<IncidentRecord[]>('/api/incidents', { cache: 'no-store' }));
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    try {
      await apiJson('/api/incidents', { method: 'POST', body: JSON.stringify(form) });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create incident');
    }
  }

  async function setStatus(incident: IncidentRecord, status: IncidentStatus) {
    await apiJson(`/api/incidents/${incident.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, rootCause: status === 'resolved' ? 'Resolved through operational workflow' : incident.rootCause })
    });
    await refresh();
  }

  const lanes: IncidentStatus[] = ['open', 'acknowledged', 'resolved'];

  return (
    <div className="space-y-6">
      <form onSubmit={create} className="grid gap-4 rounded-3xl border border-white/10 bg-white/[0.04] p-5 lg:grid-cols-[1fr_1fr_0.5fr_auto]">
        <label className="block text-sm text-ops-muted">Server<select value={form.serverId} onChange={(e) => setForm({ ...form, serverId: e.target.value })} className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white">{servers.map((server) => <option key={server.id} value={server.id}>{server.name}</option>)}</select></label>
        <label className="block text-sm text-ops-muted">Title<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white" /></label>
        <label className="block text-sm text-ops-muted">Severity<select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as IncidentSeverity })} className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white"><option>info</option><option>warning</option><option>critical</option></select></label>
        <button disabled={!servers.length} className="self-end rounded-2xl bg-ops-green px-5 py-3 font-black text-slate-950 disabled:opacity-50">Open incident</button>
        <label className="block text-sm text-ops-muted lg:col-span-4">Description<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-2 min-h-24 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white" /></label>
        {error ? <p className="rounded-2xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200 lg:col-span-4">{error}</p> : null}
      </form>

      <section className="grid gap-4 xl:grid-cols-3">
        {lanes.map((lane) => (
          <div key={lane} className="rounded-3xl border border-white/10 bg-white/[0.04] p-4">
            <h2 className="mb-4 text-lg font-black capitalize">{lane}</h2>
            <div className="space-y-3">
              {incidents.filter((incident) => incident.status === lane).map((incident) => (
                <article key={incident.id} className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <StatusBadge value={incident.severity} />
                    <span className="text-xs text-ops-muted">{incident.source}</span>
                  </div>
                  <p className="font-black text-white">{incident.title}</p>
                  <p className="mt-1 text-sm text-ops-muted">{incident.description}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {incident.status !== 'acknowledged' ? <button onClick={() => setStatus(incident, 'acknowledged')} className="rounded-xl border border-white/10 px-3 py-2 text-xs font-bold text-slate-300 hover:bg-white/10">Acknowledge</button> : null}
                    {incident.status !== 'resolved' ? <button onClick={() => setStatus(incident, 'resolved')} className="rounded-xl border border-emerald-400/20 px-3 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-400/10">Resolve</button> : null}
                    {incident.status === 'resolved' ? <button onClick={() => setStatus(incident, 'open')} className="rounded-xl border border-amber-400/20 px-3 py-2 text-xs font-bold text-amber-200 hover:bg-amber-400/10">Reopen</button> : null}
                  </div>
                </article>
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
