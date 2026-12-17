'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { BizlyftLogo } from '@/components/BizlyftLogo';
import {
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
  const [mounted, setMounted] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => { setMounted(true); }, []);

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

      setSuccess(true);
      setTimeout(() => {
        if (data.role === 'SUPER_ADMIN') {
          router.push('/super-admin');
        } else {
          router.push('/');
        }
        router.refresh();
      }, 400);
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const spring = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

  return (
    <>
      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scaleIn {
          from { opacity: 0; transform: scale(0.95) translateY(12px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(30px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes exitScale {
          to { opacity: 0; transform: scale(0.96); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-6px); }
          40% { transform: translateX(5px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(2px); }
        }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            animation-duration: 0.01ms !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
      <div
        className="min-h-screen bg-[#FBFBFD] flex flex-col"
        style={{
          animation: success ? `exitScale 400ms ${spring} forwards` : undefined,
        }}
      >
        <div className="flex-1 flex flex-col lg:flex-row max-w-7xl mx-auto w-full">
          {/* Left: Hero */}
          <div className="flex-1 flex flex-col justify-center px-6 sm:px-12 lg:px-16 py-12 lg:py-0">
            <div className="max-w-xl">
              {/* Logo */}
              <div
                className="flex items-center gap-3 mb-8"
                style={{
                  opacity: mounted ? 1 : 0,
                  transform: mounted ? 'translateY(0)' : 'translateY(20px)',
                  transition: `all 700ms ${spring}`,
                }}
              >
                <div className="w-12 h-12 rounded-2xl bg-[#1E3A5F] text-white flex items-center justify-center shadow-lg">
                  <BizlyftLogo className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-[#1E3A5F]">Bizlyft</h1>
                  <p className="text-xs text-[#1E3A5F]/50 font-medium">Business Management</p>
                </div>
              </div>

              {/* Headline */}
              <h2
                className="text-4xl sm:text-5xl font-bold tracking-tight text-[#1E3A5F] leading-[1.1]"
                style={{
                  opacity: mounted ? 1 : 0,
                  transform: mounted ? 'translateY(0)' : 'translateY(24px)',
                  transition: `all 800ms ${spring} 100ms`,
                }}
              >
                Run your business <span className="text-[#007AFF]">smarter</span>
              </h2>
              <p
                className="mt-4 text-lg text-[#475569] leading-relaxed max-w-md"
                style={{
                  opacity: mounted ? 1 : 0,
                  transform: mounted ? 'translateY(0)' : 'translateY(20px)',
                  transition: `all 800ms ${spring} 200ms`,
                }}
              >
                GST-ready invoicing, inventory tracking, and financial reports — built for all types of businesses.
              </p>

              {/* Feature pills — staggered */}
              <div className="flex flex-wrap gap-3 mt-8">
                {[
                  { icon: FileText, label: 'GST Invoicing' },
                  { icon: Package, label: 'Inventory' },
                  { icon: BarChart3, label: 'GSTR Reports' },
                  { icon: Users, label: 'Multi-Tenant' },
                ].map((f, i) => (
                  <span
                    key={f.label}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1E3A5F]/[0.04] text-[#1E3A5F]/70 text-sm font-medium"
                    style={{
                      opacity: mounted ? 1 : 0,
                      transform: mounted ? 'translateY(0) scale(1)' : 'translateY(12px) scale(0.95)',
                      transition: `all 600ms ${spring} ${350 + i * 80}ms`,
                    }}
                  >
                    <f.icon className="w-4 h-4" />
                    {f.label}
                  </span>
                ))}
              </div>

              {/* Trust signals — staggered */}
              <div className="mt-10 flex flex-col gap-2.5">
                {[
                  'B2B & B2C billing with auto GST calculation',
                  'Real-time stock tracking across warehouses',
                  'GSTR-1, GSTR-3B, HSN summary — export ready',
                ].map((t, i) => (
                  <div
                    key={t}
                    className="flex items-start gap-2.5 text-sm text-[#475569]"
                    style={{
                      opacity: mounted ? 1 : 0,
                      transform: mounted ? 'translateX(0)' : 'translateX(-16px)',
                      transition: `all 600ms ${spring} ${700 + i * 100}ms`,
                    }}
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                    {t}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Login Card */}
          <div className="flex items-center justify-center px-6 sm:px-12 lg:px-16 py-12 lg:py-0 lg:w-[440px] xl:w-[480px]">
            <div
              className="w-full max-w-sm"
              style={{
                opacity: mounted ? 1 : 0,
                transform: mounted ? 'scale(1) translateY(0)' : 'scale(0.96) translateY(16px)',
                transition: `all 900ms ${spring} 300ms`,
              }}
            >
              <div className="rounded-2xl border border-[#E2E8F0] bg-white/80 backdrop-blur-xl shadow-xl shadow-[#1E3A5F]/[0.04] p-8">
                <h3 className="text-lg font-semibold text-[#1E3A5F] mb-1">Welcome back</h3>
                <p className="text-sm text-[#64748B] mb-6">Sign in to continue</p>

                {/* Error with shake */}
                {error && (
                  <div
                    className="mb-4 px-4 py-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#DC2626] text-center"
                    style={{ animation: `shake 500ms ${spring}, fadeIn 300ms ease` }}
                    key={error}
                  >
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div
                    style={{
                      opacity: mounted ? 1 : 0,
                      transform: mounted ? 'translateY(0)' : 'translateY(10px)',
                      transition: `all 600ms ${spring} 500ms`,
                    }}
                  >
                    <label className="block text-xs font-medium text-[#475569] mb-1.5">User ID</label>
                    <input
                      type="text"
                      value={userId}
                      onChange={(e) => setUserId(e.target.value)}
                      placeholder="rahul@APEX"
                      required
                      autoComplete="username"
                      className="w-full h-11 px-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/30 focus:border-[#007AFF] focus:scale-[1.01] transition-all duration-200"
                    />
                    <p className="text-[11px] text-[#94A3B8] mt-1.5">username@CompanyCode</p>
                  </div>

                  <div
                    style={{
                      opacity: mounted ? 1 : 0,
                      transform: mounted ? 'translateY(0)' : 'translateY(10px)',
                      transition: `all 600ms ${spring} 600ms`,
                    }}
                  >
                    <label className="block text-xs font-medium text-[#475569] mb-1.5">Password</label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        required
                        autoComplete="current-password"
                        className="w-full h-11 px-4 pr-11 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/30 focus:border-[#007AFF] focus:scale-[1.01] transition-all duration-200"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#475569] transition-colors duration-150 cursor-pointer active:scale-90"
                        style={{ transition: `color 150ms ease, transform 150ms ${spring}` }}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div
                    style={{
                      opacity: mounted ? 1 : 0,
                      transform: mounted ? 'translateY(0)' : 'translateY(10px)',
                      transition: `all 600ms ${spring} 700ms`,
                    }}
                  >
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full h-11 rounded-xl bg-[#1E3A5F] hover:bg-[#162D4A] active:scale-[0.98] text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                      style={{ transition: `background-color 200ms ease, transform 200ms ${spring}, opacity 200ms ease` }}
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
                  </div>
                </form>
              </div>

              <p
                className="text-center text-xs text-[#94A3B8] mt-6"
                style={{
                  opacity: mounted ? 1 : 0,
                  transition: `opacity 800ms ease 900ms`,
                }}
              >
                Bizlyft · GST-ready · B2B & B2C · Lifting Your Business
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
