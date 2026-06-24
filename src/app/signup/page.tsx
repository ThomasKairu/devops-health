import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/auth-form';
import { getCurrentUser } from '@/lib/auth/current-user';

export default async function SignupPage() {
  const user = await getCurrentUser();
  if (user) redirect('/dashboard');

  return (
    <main className="ops-grid min-h-screen bg-[radial-gradient(circle_at_top_right,rgba(106,167,255,0.18),transparent_34rem)] px-6 py-12">
      <section className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1fr_1fr]">
        <div>
          <p className="mb-4 text-sm font-black uppercase tracking-[0.3em] text-ops-blue">Create workspace</p>
          <h1 className="text-5xl font-black leading-none tracking-[-0.06em] text-white md:text-7xl">Start monitoring infrastructure with a Redis-backed session.</h1>
          <p className="mt-6 text-lg leading-8 text-ops-muted">Signup creates a PostgreSQL user, hashes the password, stores the session in Redis, and redirects to a protected SSR dashboard.</p>
        </div>
        <div>
          <AuthForm mode="signup" />
          <p className="mt-4 text-center text-sm text-slate-400">Already have an account? <Link className="font-semibold text-ops-green" href="/login">Login</Link></p>
        </div>
      </section>
    </main>
  );
}
