import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/auth-form';
import { getCurrentUser } from '@/lib/auth/current-user';

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect('/dashboard');

  return (
    <main className="ops-grid min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(62,231,170,0.16),transparent_34rem)] px-6 py-12">
      <section className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="mb-4 text-sm font-black uppercase tracking-[0.3em] text-ops-green">OpsPulse Monitor</p>
          <h1 className="max-w-3xl text-5xl font-black leading-none tracking-[-0.06em] text-white md:text-7xl">Real-time DevOps server health and incident command center.</h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-ops-muted">Built with Next.js SSR/API routes, Tailwind, Redis-backed sessions/cache/pub-sub, and PostgreSQL analytics for production-grade operations workflows.</p>
          <div className="mt-8 grid gap-3 text-sm text-slate-300 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">Redis sessions</div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">SQL CRUD + metrics</div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">SSE real-time flow</div>
          </div>
        </div>
        <div>
          <AuthForm mode="login" />
          <p className="mt-4 text-center text-sm text-slate-400">No account? <Link className="font-semibold text-ops-green" href="/signup">Create one</Link></p>
        </div>
      </section>
    </main>
  );
}
