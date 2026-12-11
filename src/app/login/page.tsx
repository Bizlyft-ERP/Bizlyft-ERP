'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Wrench, Lock } from 'lucide-react';

export default function CustomerLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [companyCode, setCompanyCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, companyCode, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Login failed');
        return;
      }
      router.push('/');
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center">
      <div className="w-full max-w-md rounded-2xl bg-white border border-black/[0.08] p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#007AFF] text-white flex items-center justify-center mx-auto shadow-xs">
            <Wrench className="w-5 h-5" />
          </div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#1D1D1F]">
            Sign in to 53 ERP
          </h1>
          <p className="text-[13px] text-[#86868B]">
            Enter your username and company code suffix (e.g. <code className="font-mono">rahul@APEX</code>)
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#FF3B30]/10 text-[#D70015] text-[13px] text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1">
            <span className="text-[12px] font-medium text-[#86868B]">
              Username (or username@COMPANYCODE) *
            </span>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="rahul@APEX"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/30 focus:border-[#007AFF]"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[12px] font-medium text-[#86868B]">
              Company Code Suffix (optional if included above)
            </span>
            <input
              type="text"
              value={companyCode}
              onChange={(e) => setCompanyCode(e.target.value.toUpperCase())}
              placeholder="APEX"
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[14px] font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#007AFF]/30 focus:border-[#007AFF]"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[12px] font-medium text-[#86868B]">Password *</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/30 focus:border-[#007AFF]"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-[#007AFF] text-white text-[14px] font-medium hover:bg-[#0066D6] disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" />
            <span>{loading ? 'Connecting...' : 'Sign In'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
