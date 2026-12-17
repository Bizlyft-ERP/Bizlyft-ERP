'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export function ProtectedPage({ module, children }: { module: string; children: React.ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<'loading' | 'allowed' | 'denied'>('loading');

  useEffect(() => {
    fetch('/api/rbac/my-permissions')
      .then((r) => r.ok ? r.json() : null)
      .then((data) => {
        if (!data) { setState('denied'); return; }
        if (data.isAdmin) { setState('allowed'); return; }
        const has = data.permissions.some((p: { module: string }) => p.module === module);
        setState(has ? 'allowed' : 'denied');
      })
      .catch(() => setState('denied'));
  }, [module]);

  if (state === 'loading') return null;
  if (state === 'denied') {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-950 flex items-center justify-center mb-4">
          <svg className="w-6 h-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" /></svg>
        </div>
        <h2 className="text-lg font-semibold">Access Denied</h2>
        <p className="text-sm text-muted-foreground mt-1">You don't have permission to access this page.</p>
        <button onClick={() => router.push('/')} className="mt-4 text-sm text-primary hover:underline">Go to Dashboard</button>
      </div>
    );
  }

  return <>{children}</>;
}
