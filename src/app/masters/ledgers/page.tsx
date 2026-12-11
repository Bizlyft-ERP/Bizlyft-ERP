'use client';

import { useEffect, useState } from 'react';
import { BookOpen, Plus, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';

type LedgerFilter = 'ALL' | 'CUSTOMER' | 'SUPPLIER' | 'GENERAL_LEDGER';

interface Ledger {
  id: string; code: string; name: string; type: 'CUSTOMER' | 'SUPPLIER' | 'GENERAL_LEDGER';
  groupName: string; gstin: string | null; stateName: string | null; phone: string | null;
  creditLimit: string; openingBalance: string; openingBalanceType: 'DR' | 'CR';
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
    code: '', name: '', type: 'CUSTOMER' as 'CUSTOMER' | 'SUPPLIER' | 'GENERAL_LEDGER',
    groupName: 'Sundry Debtors', gstin: '', stateCode: '', stateName: '', phone: '', email: '',
    creditLimit: '0', creditDays: '30', openingBalance: '0', openingBalanceType: 'DR' as 'DR' | 'CR',
  });

  async function loadLedgers(activeFilter: LedgerFilter) {
    setLoading(true);
    try {
      const url = activeFilter === 'ALL' ? '/api/ledgers' : `/api/ledgers?type=${activeFilter}`;
      const res = await fetch(url);
      if (res.ok) setLedgers(await res.json());
    } finally { setLoading(false); }
  }

  useEffect(() => { loadLedgers(filter); }, [filter]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setError('');
    const url = editingId ? `/api/ledgers/${editingId}` : '/api/ledgers';
    const method = editingId ? 'PATCH' : 'POST';
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    const data = await res.json();
    if (!res.ok) { setError(data.error || 'Failed to save ledger'); return; }
    setShowForm(false); setEditingId(null);
    setForm({ code: '', name: '', type: 'CUSTOMER', groupName: 'Sundry Debtors', gstin: '', stateCode: '', stateName: '', phone: '', email: '', creditLimit: '0', creditDays: '30', openingBalance: '0', openingBalanceType: 'DR' });
    await loadLedgers(filter);
  }

  function handleEdit(l: Ledger) {
    setEditingId(l.id);
    setForm({ code: l.code, name: l.name, type: l.type, groupName: l.groupName, gstin: l.gstin || '', stateCode: '', stateName: l.stateName || '', phone: l.phone || '', email: '', creditLimit: l.creditLimit, creditDays: '30', openingBalance: l.openingBalance, openingBalanceType: l.openingBalanceType });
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
          <h1 className="text-2xl font-semibold tracking-tight">Ledger Master</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Customers (B2B &amp; B2C), Suppliers, and General Ledger accounts.</p>
        </div>
        <Button onClick={() => { setEditingId(null); setShowForm(!showForm); }}>
          <Plus className="w-4 h-4" /> {showForm ? 'Cancel' : 'Add Ledger'}
        </Button>
      </div>

      <Tabs value={filter} onValueChange={(v) => setFilter(v as LedgerFilter)}>
        <TabsList>
          {TABS.map((t) => <TabsTrigger key={t.key} value={t.key}>{t.label}</TabsTrigger>)}
        </TabsList>
      </Tabs>

      {showForm && (
        <Card>
          <CardHeader><CardTitle>{editingId ? 'Edit Ledger Account' : 'New Ledger Account'}</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <FormField label="Ledger Code *" value={form.code} onChange={(v) => setForm({ ...form, code: v })} placeholder="CUST-001" required />
                <FormField label="Account Name *" value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="Apex Builders Pvt Ltd" required />
                <div className="space-y-1.5">
                  <Label className="text-xs">Ledger Type *</Label>
                  <select value={form.type} onChange={(e) => {
                    const type = e.target.value as 'CUSTOMER' | 'SUPPLIER' | 'GENERAL_LEDGER';
                    const defaultGroup = type === 'CUSTOMER' ? 'Sundry Debtors' : type === 'SUPPLIER' ? 'Sundry Creditors' : 'Direct Expenses';
                    setForm({ ...form, type, groupName: defaultGroup });
                  }} className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs">
                    <option value="CUSTOMER">Customer</option>
                    <option value="SUPPLIER">Supplier</option>
                    <option value="GENERAL_LEDGER">General Ledger</option>
                  </select>
                </div>
                <FormField label="Group Name *" value={form.groupName} onChange={(v) => setForm({ ...form, groupName: v })} required />
                <FormField label="GSTIN" value={form.gstin} onChange={(v) => setForm({ ...form, gstin: v })} placeholder="Optional for B2C / GL" />
                <FormField label="State Code" value={form.stateCode} onChange={(v) => setForm({ ...form, stateCode: v })} placeholder="27" />
                <FormField label="State Name" value={form.stateName} onChange={(v) => setForm({ ...form, stateName: v })} placeholder="Maharashtra" />
                <FormField label="Phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
                <FormField label="Credit Limit (₹)" type="number" value={form.creditLimit} onChange={(v) => setForm({ ...form, creditLimit: v })} />
                <FormField label="Credit Days" type="number" value={form.creditDays} onChange={(v) => setForm({ ...form, creditDays: v })} />
                <FormField label="Opening Balance (₹)" type="number" value={form.openingBalance} onChange={(v) => setForm({ ...form, openingBalance: v })} />
                <div className="space-y-1.5">
                  <Label className="text-xs">DR / CR</Label>
                  <select value={form.openingBalanceType} onChange={(e) => setForm({ ...form, openingBalanceType: e.target.value as 'DR' | 'CR' })} className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs">
                    <option value="DR">DR (Debit)</option>
                    <option value="CR">CR (Credit)</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end"><Button type="submit">Save Ledger</Button></div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">Loading ledgers...</div>
          ) : ledgers.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <BookOpen className="w-8 h-8 text-muted-foreground mx-auto" />
              <div className="text-sm font-medium">No ledgers found</div>
              <div className="text-sm text-muted-foreground">Add your customers, suppliers, or general ledger accounts.</div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Account Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Group</TableHead>
                  <TableHead>GSTIN</TableHead>
                  <TableHead className="text-right">Opening Bal.</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ledgers.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">{l.code}</TableCell>
                    <TableCell className="font-medium">{l.name}</TableCell>
                    <TableCell><Badge variant="secondary">{l.type.replace('_', ' ')}</Badge></TableCell>
                    <TableCell className="text-muted-foreground">{l.groupName}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{l.gstin || '—'}</TableCell>
                    <TableCell className="text-right tabular-nums">₹{l.openingBalance} {l.openingBalanceType}</TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(l)}><Pencil className="w-3.5 h-3.5" /></Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(l)}><Trash2 className="w-3.5 h-3.5" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function FormField({ label, value, onChange, type = 'text', placeholder, required }: {
  label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; required?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      <Input type={type} step={type === 'number' ? '0.01' : undefined} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} required={required} />
    </div>
  );
}
