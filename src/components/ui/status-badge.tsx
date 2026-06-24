import type { IncidentSeverity, IncidentStatus, ServerStatus } from '@/types/domain';

const statusClasses: Record<ServerStatus | IncidentStatus | IncidentSeverity, string> = {
  healthy: 'bg-emerald-400/10 text-emerald-300 ring-emerald-400/20',
  warning: 'bg-amber-400/10 text-amber-200 ring-amber-400/20',
  critical: 'bg-red-400/10 text-red-200 ring-red-400/20',
  unknown: 'bg-slate-400/10 text-slate-300 ring-slate-400/20',
  open: 'bg-red-400/10 text-red-200 ring-red-400/20',
  acknowledged: 'bg-blue-400/10 text-blue-200 ring-blue-400/20',
  resolved: 'bg-emerald-400/10 text-emerald-300 ring-emerald-400/20',
  info: 'bg-sky-400/10 text-sky-200 ring-sky-400/20'
};

export function StatusBadge({ value }: { value: ServerStatus | IncidentStatus | IncidentSeverity }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${statusClasses[value]}`}>{value}</span>;
}
