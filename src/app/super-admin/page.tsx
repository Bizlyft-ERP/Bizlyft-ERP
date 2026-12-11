'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Plus, Database, Power } from 'lucide-react';

interface Tenant {
  id: string;
  companyCode: string;
  companyName: string;
  databaseUrl: string;
  adminUser: string;
  plan: 'MONTHLY' | 'ANNUAL';
  status: 'ACTIVE' | 'SUSPENDED';
  expiresAt: string | null;
}

export default function SuperAdminPortalPage() {
  const router = useRouter();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    companyName: '',
    companyCode: '',
    adminUser: '',
    adminPassword: '',
    plan: 'MONTHLY' as 'MONTHLY' | 'ANNUAL',
  });

  async function loadTenants() {
    setLoading(true);
    try {
      const res = await fetch('/api/super-admin/tenants');
      if (res.status === 401) {
        router.push('/super-admin/login');
        return;
      }
      if (res.ok) setTenants(await res.json());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTenants();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/super-admin/tenants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Failed to provision database');
      return;
    }
    setShowForm(false);
    setForm({
      companyName: '',
      companyCode: '',
      adminUser: '',
      adminPassword: '',
      plan: 'MONTHLY',
    });
    await loadTenants();
  }

  async function toggleStatus(t: Tenant) {
    const nextStatus = t.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const res = await fetch('/api/super-admin/tenants', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: t.id, status: nextStatus }),
    });
    if (res.ok) {
      await loadTenants();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#1D1D1F] text-white flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-[26px] font-semibold tracking-tight text-[#1D1D1F]">
              Super-Admin Portal
            </h1>
            <p className="text-[13.5px] text-[#86868B]">
              Create isolated customer databases &amp; control monthly/annual subscriptions.
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#007AFF] text-white text-[13.5px] font-medium hover:bg-[#0066D6] transition-colors shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? 'Cancel' : 'Provision Customer DB'}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-white border border-black/[0.08] p-6 shadow-xs space-y-5"
        >
          <h2 className="text-[16px] font-semibold text-[#1D1D1F]">
            New Customer Database
          </h2>
          {error && (
            <div className="p-3 rounded-xl bg-[#FF3B30]/10 text-[#D70015] text-[13px]">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <label className="block space-y-1">
              <span className="text-[12px] font-medium text-[#86868B]">Company Name *</span>
              <input
                type="text"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                placeholder="Apex Hardware"
                required
                className="w-full px-3 py-2 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[13.5px]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[12px] font-medium text-[#86868B]">Company Code Suffix *</span>
              <input
                type="text"
                value={form.companyCode}
                onChange={(e) => setForm({ ...form, companyCode: e.target.value.toUpperCase() })}
                placeholder="APEX"
                required
                className="w-full px-3 py-2 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[13.5px] font-mono uppercase"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[12px] font-medium text-[#86868B]">Admin Username *</span>
              <input
                type="text"
                value={form.adminUser}
                onChange={(e) => setForm({ ...form, adminUser: e.target.value })}
                placeholder="rahul"
                required
                className="w-full px-3 py-2 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[13.5px]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[12px] font-medium text-[#86868B]">Admin Password *</span>
              <input
                type="password"
                value={form.adminPassword}
                onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
                required
                className="w-full px-3 py-2 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[13.5px]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[12px] font-medium text-[#86868B]">Plan</span>
              <select
                value={form.plan}
                onChange={(e) => setForm({ ...form, plan: e.target.value as 'MONTHLY' | 'ANNUAL' })}
                className="w-full px-3 py-2 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[13.5px]"
              >
                <option value="MONTHLY">Monthly</option>
                <option value="ANNUAL">Annual</option>
              </select>
            </label>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#007AFF] text-white text-[13.5px] font-medium hover:bg-[#0066D6]"
            >
              Create Database
            </button>
          </div>
        </form>
      )}

      <div className="rounded-2xl bg-white border border-black/[0.08] overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-[13.5px] text-[#86868B]">
            Loading customer databases...
          </div>
        ) : tenants.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Database className="w-8 h-8 text-[#86868B] mx-auto" />
            <div className="text-[14px] font-medium text-[#1D1D1F]">No customer databases yet</div>
            <div className="text-[13px] text-[#86868B]">
              Click &ldquo;Provision Customer DB&rdquo; to create your first client.
            </div>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-black/[0.06] bg-[#F5F5F7]/60 text-[11.5px] font-semibold uppercase tracking-wider text-[#86868B]">
                <th className="py-3 px-4">Company</th>
                <th className="py-3 px-4">Login Format</th>
                <th className="py-3 px-4">Plan</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Subscription Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] text-[13.5px]">
              {tenants.map((t) => (
                <tr key={t.id} className="hover:bg-[#F5F5F7]/40">
                  <td className="py-3 px-4 font-medium text-[#1D1D1F]">{t.companyName}</td>
                  <td className="py-3 px-4 font-mono text-[12.5px] text-[#007AFF]">
                    {t.adminUser}@{t.companyCode}
                  </td>
                  <td className="py-3 px-4 text-[#86868B]">{t.plan}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-medium ${
                        t.status === 'ACTIVE'
                          ? 'bg-[#34C759]/15 text-[#248A3D]'
                          : 'bg-[#FF3B30]/15 text-[#D70015]'
                      }`}
                    >
                      {t.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => toggleStatus(t)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors ${
                        t.status === 'ACTIVE'
                          ? 'bg-[#FF3B30]/10 text-[#D70015] hover:bg-[#FF3B30]/20'
                          : 'bg-[#34C759]/15 text-[#248A3D] hover:bg-[#34C759]/25'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      <span>{t.status === 'ACTIVE' ? 'Suspend' : 'Activate'}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
