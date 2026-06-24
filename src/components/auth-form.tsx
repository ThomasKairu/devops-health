'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiJson } from '@/components/api-client';

export function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const router = useRouter();
  const [name, setName] = useState('Ops Engineer');
  const [email, setEmail] = useState('ops@example.com');
  const [password, setPassword] = useState('Str0ngPass!2026');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await apiJson(`/api/auth/${mode}`, {
        method: 'POST',
        body: JSON.stringify(mode === 'signup' ? { name, email, password } : { email, password })
      });
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-3xl border border-white/10 bg-white/[0.04] p-6 shadow-glow backdrop-blur">
      {mode === 'signup' ? (
        <label className="block text-sm font-medium text-slate-300">
          Name
          <input value={name} onChange={(event) => setName(event.target.value)} className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white outline-none ring-0 focus:border-ops-green" />
        </label>
      ) : null}
      <label className="block text-sm font-medium text-slate-300">
        Email
        <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white outline-none focus:border-ops-green" />
      </label>
      <label className="block text-sm font-medium text-slate-300">
        Password
        <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white outline-none focus:border-ops-green" />
      </label>
      {error ? <p className="rounded-2xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">{error}</p> : null}
      <button disabled={pending} className="min-h-12 w-full rounded-2xl bg-ops-green px-4 font-black text-slate-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">
        {pending ? 'Working…' : mode === 'signup' ? 'Create Redis-backed session' : 'Login to incident dashboard'}
      </button>
    </form>
  );
}
