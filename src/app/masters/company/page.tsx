'use client';

import { useEffect, useState } from 'react';
import { Building2, Plus, CheckCircle2 } from 'lucide-react';

interface Company {
  id: string;
  name: string;
  legalName: string | null;
  gstin: string;
  pan: string | null;
  stateCode: string;
  stateName: string;
  address: string;
  city: string;
  pincode: string;
  phone: string | null;
  email: string | null;
  invoicePrefix: string;
  isDefault: boolean;
}

export default function CompanyMasterPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    legalName: '',
    gstin: '',
    pan: '',
    stateCode: '',
    stateName: '',
    address: '',
    city: '',
    pincode: '',
    phone: '',
    email: '',
    bankName: '',
    bankAccountNo: '',
    bankIfsc: '',
    invoicePrefix: 'INV-',
    isDefault: true,
  });

  async function loadCompanies() {
    setLoading(true);
    try {
      const res = await fetch('/api/companies');
      if (res.ok) {
        setCompanies(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCompanies();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to save company');
        return;
      }
      setShowForm(false);
      setForm({
        name: '',
        legalName: '',
        gstin: '',
        pan: '',
        stateCode: '',
        stateName: '',
        address: '',
        city: '',
        pincode: '',
        phone: '',
        email: '',
        bankName: '',
        bankAccountNo: '',
        bankIfsc: '',
        invoicePrefix: 'INV-',
        isDefault: false,
      });
      await loadCompanies();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight text-[#1D1D1F]">
            Company Master
          </h1>
          <p className="text-[13.5px] text-[#86868B] mt-0.5">
            Manage your business entities, GSTIN, place of supply, and bank details.
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#007AFF] text-white text-[13.5px] font-medium hover:bg-[#0066D6] transition-colors shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? 'Cancel' : 'Add Company'}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white border border-black/[0.08] p-6 shadow-xs space-y-5"
        >
          <h2 className="text-[16px] font-semibold text-[#1D1D1F]">New Company</h2>
          {error && (
            <div className="p-3 rounded-xl bg-[#FF3B30]/10 text-[#D70015] text-[13px]">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input label="Trade Name *" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
            <Input label="Legal Name" value={form.legalName} onChange={(v) => setForm({ ...form, legalName: v })} />
            <Input label="GSTIN *" value={form.gstin} onChange={(v) => setForm({ ...form, gstin: v })} placeholder="27AABCU9603R1ZM" required />
            <Input label="PAN" value={form.pan} onChange={(v) => setForm({ ...form, pan: v })} />
            <Input label="State Code *" value={form.stateCode} onChange={(v) => setForm({ ...form, stateCode: v })} placeholder="27" required />
            <Input label="State Name *" value={form.stateName} onChange={(v) => setForm({ ...form, stateName: v })} placeholder="Maharashtra" required />
            <Input label="Address *" value={form.address} onChange={(v) => setForm({ ...form, address: v })} required />
            <Input label="City *" value={form.city} onChange={(v) => setForm({ ...form, city: v })} required />
            <Input label="Pincode *" value={form.pincode} onChange={(v) => setForm({ ...form, pincode: v })} required />
            <Input label="Phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
            <Input label="Email" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
            <Input label="Invoice Prefix" value={form.invoicePrefix} onChange={(v) => setForm({ ...form, invoicePrefix: v })} />
            <Input label="Bank Name" value={form.bankName} onChange={(v) => setForm({ ...form, bankName: v })} />
            <Input label="Bank Account No." value={form.bankAccountNo} onChange={(v) => setForm({ ...form, bankAccountNo: v })} />
            <Input label="Bank IFSC" value={form.bankIfsc} onChange={(v) => setForm({ ...form, bankIfsc: v })} />
          </div>
          <label className="flex items-center gap-2 text-[13.5px] text-[#1D1D1F]">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
              className="rounded border-black/20"
            />
            Set as default company
          </label>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-[#007AFF] text-white text-[13.5px] font-medium hover:bg-[#0066D6] disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Save Company'}
            </button>
          </div>
        </form>
      )}

      <div className="rounded-2xl bg-white border border-black/[0.08] overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-[13.5px] text-[#86868B]">Loading companies...</div>
        ) : companies.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Building2 className="w-8 h-8 text-[#86868B] mx-auto" />
            <div className="text-[14px] font-medium text-[#1D1D1F]">No companies configured</div>
            <div className="text-[13px] text-[#86868B]">
              Add your primary company with GSTIN to start billing.
            </div>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-black/[0.06] bg-[#F5F5F7]/60 text-[11.5px] font-semibold uppercase tracking-wider text-[#86868B]">
                <th className="py-3 px-4">Company</th>
                <th className="py-3 px-4">GSTIN</th>
                <th className="py-3 px-4">State</th>
                <th className="py-3 px-4">City</th>
                <th className="py-3 px-4">Prefix</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] text-[13.5px]">
              {companies.map((c) => (
                <tr key={c.id} className="hover:bg-[#F5F5F7]/40">
                  <td className="py-3 px-4 font-medium text-[#1D1D1F]">{c.name}</td>
                  <td className="py-3 px-4 font-mono text-[12.5px]">{c.gstin}</td>
                  <td className="py-3 px-4 text-[#86868B]">
                    {c.stateName} ({c.stateCode})
                  </td>
                  <td className="py-3 px-4 text-[#86868B]">{c.city}</td>
                  <td className="py-3 px-4 font-mono text-[12.5px]">{c.invoicePrefix}</td>
                  <td className="py-3 px-4">
                    {c.isDefault && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11.5px] font-medium bg-[#34C759]/15 text-[#248A3D]">
                        <CheckCircle2 className="w-3 h-3" /> Default
                      </span>
                    )}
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

function Input({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-[12px] font-medium text-[#86868B]">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className="w-full px-3 py-2 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[13.5px] text-[#1D1D1F] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/30 focus:border-[#007AFF]"
      />
    </label>
  );
}
