import Link from 'next/link';
import type { User } from '@/types/domain';
import { LogoutButton } from '@/components/logout-button';

export function AppShell({ user, title, children }: { user: User; title: string; children: React.ReactNode }) {
  return (
    <main className="ops-grid min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(62,231,170,0.12),transparent_32rem)]">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-ops-ink/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <Link href="/dashboard" className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-2xl bg-ops-green font-black text-slate-950">OP</span>
            <span>
              <span className="block text-sm font-black uppercase tracking-[0.24em] text-ops-green">OpsPulse</span>
              <span className="block text-xs text-ops-muted">Redis + SQL command center</span>
            </span>
          </Link>
          <nav className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-300">
            <Link className="rounded-2xl px-4 py-2 hover:bg-white/10" href="/dashboard">Dashboard</Link>
            <Link className="rounded-2xl px-4 py-2 hover:bg-white/10" href="/servers">Servers</Link>
            <Link className="rounded-2xl px-4 py-2 hover:bg-white/10" href="/incidents">Incidents</Link>
          </nav>
          <div className="flex items-center gap-3">
            <span className="hidden text-right text-sm sm:block"><span className="block font-bold text-white">{user.name}</span><span className="text-ops-muted">{user.email}</span></span>
            <LogoutButton />
          </div>
        </div>
      </header>
      <section className="mx-auto max-w-7xl px-6 py-8">
        <h1 className="mb-6 text-4xl font-black tracking-[-0.04em] text-white md:text-5xl">{title}</h1>
        {children}
      </section>
    </main>
  );
}
