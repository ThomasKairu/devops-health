'use client';

import { useRouter } from 'next/navigation';
import { apiJson } from '@/components/api-client';

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        await apiJson('/api/auth/logout', { method: 'POST' });
        router.push('/login');
        router.refresh();
      }}
      className="rounded-2xl border border-white/10 px-4 py-2 text-sm font-bold text-slate-300 transition hover:border-red-300/40 hover:text-red-200"
    >
      Logout
    </button>
  );
}
