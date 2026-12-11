'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';

export default function SuperAdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('admin@53erp.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/super-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid credentials');
        return;
      }
      router.push('/super-admin');
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center">
      <div className="w-full max-w-md rounded-2xl bg-white border border-black/[0.08] p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#1D1D1F] text-white flex items-center justify-center mx-auto shadow-xs">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#1D1D1F]">
            Super-Admin Access
          </h1>
          <p className="text-[13px] text-[#86868B]">
            Provision customer databases &amp; manage subscriptions
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#FF3B30]/10 text-[#D70015] text-[13px] text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1">
            <span className="text-[12px] font-medium text-[#86868B]">Super-Admin Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[14px]"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[12px] font-medium text-[#86868B]">Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Default local: admin123"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[14px]"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-[#1D1D1F] text-white text-[14px] font-medium hover:bg-black disabled:opacity-50 transition-colors"
          >
            {loading ? 'Signing in...' : 'Sign In as Super-Admin'}
          </button>
        </form>
      </div>
    </div>
  );
}
