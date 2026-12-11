'use client';

import { useEffect, useState } from 'react';
import { BookOpen, Plus, Pencil, Trash2 } from 'lucide-react';

type LedgerFilter = 'ALL' | 'CUSTOMER' | 'SUPPLIER' | 'GENERAL_LEDGER';

interface Ledger {
  id: string;
  code: string;
  name: string;
  type: 'CUSTOMER' | 'SUPPLIER' | 'GENERAL_LEDGER';
  groupName: string;
  gstin: string | null;
  stateName: string | null;
  phone: string | null;
  creditLimit: string;
  openingBalance: string;
  openingBalanceType: 'DR' | 'CR';
}

const TABS: { key: LedgerFilter; label: string }[] = [
  { key: 'ALL', label: 'All Ledgers' },
  { key: 'CUSTOMER', label: 'Customers' },
  { key: 'SUPPLIER', label: 'Suppliers' },
  { key: 'GENERAL_LEDGER', label: 'General Ledger' },
];

export default function LedgerMasterPage() {
  const [ledgers, setLedgers] = useState<Ledger[]>([]);
  const [filter, setFilter] = useState<LedgerFilter>('ALL');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    code: '',
    name: '',
    type: 'CUSTOMER' as 'CUSTOMER' | 'SUPPLIER' | 'GENERAL_LEDGER',
    groupName: 'Sundry Debtors',
    gstin: '',
    stateCode: '',
    stateName: '',
    phone: '',
    email: '',
    creditLimit: '0',
    creditDays: '30',
    openingBalance: '0',
    openingBalanceType: 'DR' as 'DR' | 'CR',
  });

  async function loadLedgers(activeFilter: LedgerFilter) {
    setLoading(true);
    try {
      const url =
        activeFilter === 'ALL' ? '/api/ledgers' : `/api/ledgers?type=${activeFilter}`;
      const res = await fetch(url);
      if (res.ok) setLedgers(await res.json());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadLedgers(filter);
  }, [filter]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const url = editingId ? `/api/ledgers/${editingId}` : '/api/ledgers';
    const method = editingId ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Failed to save ledger');
      return;
    }
    setShowForm(false);
    setEditingId(null);
    setForm({
      code: '',
      name: '',
      type: 'CUSTOMER',
      groupName: 'Sundry Debtors',
      gstin: '',
      stateCode: '',
      stateName: '',
      phone: '',
      email: '',
      creditLimit: '0',
      creditDays: '30',
      openingBalance: '0',
      openingBalanceType: 'DR',
    });
    await loadLedgers(filter);
  }

  function handleEdit(l: Ledger) {
    setEditingId(l.id);
    setForm({
      code: l.code,
      name: l.name,
      type: l.type,
      groupName: l.groupName,
      gstin: l.gstin || '',
      stateCode: '',
      stateName: l.stateName || '',
      phone: l.phone || '',
      email: '',
      creditLimit: l.creditLimit,
      creditDays: '30',
      openingBalance: l.openingBalance,
      openingBalanceType: l.openingBalanceType,
    });
    setShowForm(true);
  }

  async function handleDelete(l: Ledger) {
    if (!confirm(`Delete ledger ${l.name} (${l.code})?`)) return;
    const res = await fetch(`/api/ledgers/${l.id}`, { method: 'DELETE' });
    if (res.ok) await loadLedgers(filter);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight text-[#1D1D1F]">
            Ledger Master
          </h1>
          <p className="text-[13.5px] text-[#86868B] mt-0.5">
            Customers (B2B &amp; B2C), Suppliers, and General Ledger accounts.
          </p>
        </div>
        <button
          onClick={() => {
            setEditingId(null);
            setShowForm(!showForm);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#007AFF] text-white text-[13.5px] font-medium hover:bg-[#0066D6] transition-colors shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? 'Cancel' : 'Add Ledger'}</span>
        </button>
      </div>

      {/* Apple-style Segmented Control */}
      <div className="inline-flex p-1 rounded-xl bg-black/[0.06]">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setFilter(t.key)}
            className={`px-4 py-1.5 rounded-lg text-[13px] font-medium transition-all ${
              filter === t.key
                ? 'bg-white text-[#1D1D1F] shadow-xs'
                : 'text-[#86868B] hover:text-[#1D1D1F]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white border border-black/[0.08] p-6 shadow-xs space-y-5"
        >
          <h2 className="text-[16px] font-semibold text-[#1D1D1F]">
            {editingId ? 'Edit Ledger Account' : 'New Ledger Account'}
          </h2>
          {error && (
            <div className="p-3 rounded-xl bg-[#FF3B30]/10 text-[#D70015] text-[13px]">{error}</div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Field label="Ledger Code *" value={form.code} onChange={(v) => setForm({ ...form, code: v })} placeholder="CUST-001" required />
            <Field label="Account Name *" value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="Apex Builders Pvt Ltd" required />
            <label className="block space-y-1">
              <span className="text-[12px] font-medium text-[#86868B]">Ledger Type *</span>
              <select
                value={form.type}
                onChange={(e) => {
                  const type = e.target.value as 'CUSTOMER' | 'SUPPLIER' | 'GENERAL_LEDGER';
                  const defaultGroup =
                    type === 'CUSTOMER'
                      ? 'Sundry Debtors'
                      : type === 'SUPPLIER'
                      ? 'Sundry Creditors'
                      : 'Direct Expenses';
                  setForm({ ...form, type, groupName: defaultGroup });
                }}
                className="w-full px-3 py-2 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[13.5px]"
              >
                <option value="CUSTOMER">Customer</option>
                <option value="SUPPLIER">Supplier</option>
                <option value="GENERAL_LEDGER">General Ledger</option>
              </select>
            </label>
            <Field label="Group Name *" value={form.groupName} onChange={(v) => setForm({ ...form, groupName: v })} required />
            <Field label="GSTIN" value={form.gstin} onChange={(v) => setForm({ ...form, gstin: v })} placeholder="Optional for B2C / GL" />
            <Field label="State Code" value={form.stateCode} onChange={(v) => setForm({ ...form, stateCode: v })} placeholder="27" />
            <Field label="State Name" value={form.stateName} onChange={(v) => setForm({ ...form, stateName: v })} placeholder="Maharashtra" />
            <Field label="Phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
            <Field label="Credit Limit (₹)" type="number" value={form.creditLimit} onChange={(v) => setForm({ ...form, creditLimit: v })} />
            <Field label="Credit Days" type="number" value={form.creditDays} onChange={(v) => setForm({ ...form, creditDays: v })} />
            <Field label="Opening Balance (₹)" type="number" value={form.openingBalance} onChange={(v) => setForm({ ...form, openingBalance: v })} />
            <label className="block space-y-1">
              <span className="text-[12px] font-medium text-[#86868B]">DR / CR</span>
              <select
                value={form.openingBalanceType}
                onChange={(e) =>
                  setForm({ ...form, openingBalanceType: e.target.value as 'DR' | 'CR' })
                }
                className="w-full px-3 py-2 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[13.5px]"
              >
                <option value="DR">DR (Debit)</option>
                <option value="CR">CR (Credit)</option>
              </select>
            </label>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#007AFF] text-white text-[13.5px] font-medium hover:bg-[#0066D6]"
            >
              Save Ledger
            </button>
          </div>
        </form>
      )}

      <div className="rounded-2xl bg-white border border-black/[0.08] overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-[13.5px] text-[#86868B]">Loading ledgers...</div>
        ) : ledgers.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <BookOpen className="w-8 h-8 text-[#86868B] mx-auto" />
            <div className="text-[14px] font-medium text-[#1D1D1F]">No ledgers found</div>
            <div className="text-[13px] text-[#86868B]">
              Add your customers, suppliers, or general ledger accounts.
            </div>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-black/[0.06] bg-[#F5F5F7]/60 text-[11.5px] font-semibold uppercase tracking-wider text-[#86868B]">
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Account Name</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Group</th>
                <th className="py-3 px-4">GSTIN</th>
                <th className="py-3 px-4 text-right">Opening Bal.</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] text-[13.5px]">
              {ledgers.map((l) => (
                <tr key={l.id} className="hover:bg-[#F5F5F7]/40">
                  <td className="py-3 px-4 font-mono text-[12.5px] text-[#86868B]">{l.code}</td>
                  <td className="py-3 px-4 font-medium text-[#1D1D1F]">{l.name}</td>
                  <td className="py-3 px-4">
                    <span className="px-2.5 py-0.5 rounded-full text-[11.5px] font-medium bg-black/[0.06] text-[#1D1D1F]">
                      {l.type.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[#86868B]">{l.groupName}</td>
                  <td className="py-3 px-4 font-mono text-[12.5px] text-[#86868B]">
                    {l.gstin || '—'}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums">
                    ₹{l.openingBalance} {l.openingBalanceType}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => handleEdit(l)}
                        title="Edit ledger"
                        className="p-1.5 rounded-lg text-[#86868B] hover:text-[#007AFF] hover:bg-black/[0.05] transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(l)}
                        title="Delete ledger"
                        className="p-1.5 rounded-lg text-[#86868B] hover:text-[#FF3B30] hover:bg-[#FF3B30]/10 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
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

function Field({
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
        step={type === 'number' ? '0.01' : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className="w-full px-3 py-2 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[13.5px] text-[#1D1D1F] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/30 focus:border-[#007AFF]"
      />
    </label>
  );
}
