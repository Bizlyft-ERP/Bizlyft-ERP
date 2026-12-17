'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Wrench,
  Eye,
  EyeOff,
  FileText,
  Package,
  BarChart3,
  Users,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

export default function WelcomePage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Invalid credentials'); return; }

      if (data.role === 'SUPER_ADMIN') {
        router.push('/super-admin');
      } else {
        router.push('/');
      }
      router.refresh();
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FBFBFD] flex flex-col">
      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Left: Hero */}
        <div className="flex-1 flex flex-col justify-center px-6 sm:px-12 lg:px-20 py-12 lg:py-0">
          <div className="max-w-xl">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-12 h-12 rounded-2xl bg-[#1E3A5F] text-white flex items-center justify-center shadow-lg">
                <Wrench className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#1E3A5F]">Bizlyft</h1>
                <p className="text-xs text-[#1E3A5F]/50 font-medium">Business Management</p>
              </div>
            </div>

            <h2 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#1E3A5F] leading-[1.1]">
              Run your hardware
              <br />
              business <span className="text-[#007AFF]">smarter</span>
            </h2>
            <p className="mt-4 text-lg text-[#475569] leading-relaxed max-w-md">
              GST-ready invoicing, inventory tracking, and financial reports — built for hardware and tools equipment businesses.
            </p>

            <div className="flex flex-wrap gap-3 mt-8">
              {[
                { icon: FileText, label: 'GST Invoicing' },
                { icon: Package, label: 'Inventory' },
                { icon: BarChart3, label: 'GSTR Reports' },
                { icon: Users, label: 'Multi-Tenant' },
              ].map((f) => (
                <span
                  key={f.label}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1E3A5F]/[0.04] text-[#1E3A5F]/70 text-sm font-medium"
                >
                  <f.icon className="w-4 h-4" />
                  {f.label}
                </span>
              ))}
            </div>

            <div className="mt-10 flex flex-col gap-2.5">
              {[
                'B2B & B2C billing with auto GST calculation',
                'Real-time stock tracking across warehouses',
                'GSTR-1, GSTR-3B, HSN summary — export ready',
              ].map((t) => (
                <div key={t} className="flex items-start gap-2.5 text-sm text-[#475569]">
                  <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                  {t}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Login */}
        <div className="flex items-center justify-center px-6 sm:px-12 lg:px-20 py-12 lg:py-0 lg:w-[480px] xl:w-[520px]">
          <div className="w-full max-w-sm">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white/80 backdrop-blur-xl shadow-xl shadow-[#1E3A5F]/[0.04] p-8">
              <h3 className="text-lg font-semibold text-[#1E3A5F] mb-1">Welcome back</h3>
              <p className="text-sm text-[#64748B] mb-6">Sign in to continue</p>

              {error && (
                <div className="mb-4 px-4 py-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#DC2626] text-center">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1.5">User ID</label>
                  <input
                    type="text"
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    placeholder="rahul@APEX"
                    required
                    autoComplete="username"
                    className="w-full h-11 px-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/30 focus:border-[#007AFF] transition-all"
                  />
                  <p className="text-[11px] text-[#94A3B8] mt-1.5">username@CompanyCode</p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1.5">Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                      autoComplete="current-password"
                      className="w-full h-11 px-4 pr-11 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/30 focus:border-[#007AFF] transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#475569] transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 rounded-xl bg-[#1E3A5F] hover:bg-[#162D4A] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors duration-200 disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Signing in…
                    </span>
                  ) : (
                    <>
                      Sign In <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </div>

            <p className="text-center text-xs text-[#94A3B8] mt-6">
              Bizlyft · GST-ready · B2B & B2C · Lifting Your Business
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
