'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { BookOpen, Plus, Pencil, Trash2, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';

interface JournalEntry { id?: string; ledgerId: string; ledgerName: string; debitAmount: number; creditAmount: number; }
interface JournalVoucher {
  id: string; voucherNumber: string; voucherDate: string; narration: string | null;
  totalAmount: string; status: string; entries: JournalEntry[];
}
interface LedgerOption { id: string; name: string; code: string; groupName: string; }

const fmt = (n: number | string) => Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
const emptyEntry = (): JournalEntry => ({ ledgerId: '', ledgerName: '', debitAmount: 0, creditAmount: 0 });

export default function JournalsPage() {
  const [vouchers, setVouchers] = useState<JournalVoucher[]>([]);
  const [ledgers, setLedgers] = useState<LedgerOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [voucherDate, setVoucherDate] = useState(new Date().toISOString().slice(0, 10));
  const [narration, setNarration] = useState('');
  const [entries, setEntries] = useState<JournalEntry[]>([emptyEntry(), emptyEntry()]);

  const totalDebit = entries.reduce((s, e) => s + (Number(e.debitAmount) || 0), 0);
  const totalCredit = entries.reduce((s, e) => s + (Number(e.creditAmount) || 0), 0);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01;
  const canSave = isBalanced && totalDebit > 0 && entries.filter(e => e.ledgerId).length >= 2;

  async function loadAll() {
    setLoading(true);
    try {
      const [vRes, lRes] = await Promise.all([fetch('/api/journals'), fetch('/api/ledgers')]);
      if (vRes.ok) setVouchers(await vRes.json());
      if (lRes.ok) setLedgers(await lRes.json());
    } finally { setLoading(false); }
  }

  useEffect(() => { loadAll(); }, []);

  function resetForm() {
    setEditingId(null); setError('');
    setVoucherDate(new Date().toISOString().slice(0, 10));
    setNarration('');
    setEntries([emptyEntry(), emptyEntry()]);
  }

  function handleEdit(v: JournalVoucher) {
    setEditingId(v.id);
    setVoucherDate(new Date(v.voucherDate).toISOString().slice(0, 10));
    setNarration(v.narration || '');
    setEntries(v.entries.map(e => ({ ledgerId: e.ledgerId, ledgerName: e.ledgerName, debitAmount: Number(e.debitAmount) || 0, creditAmount: Number(e.creditAmount) || 0 })));
    setShowForm(true);
  }

  function updateEntry(idx: number, field: keyof JournalEntry, value: string | number) {
    setEntries(prev => {
      const next = [...prev];
      const row = { ...next[idx] };
      if (field === 'ledgerId') {
        row.ledgerId = value as string;
        row.ledgerName = ledgers.find(l => l.id === value)?.name || '';
      } else if (field === 'debitAmount') {
        row.debitAmount = Number(value) || 0;
        if (row.debitAmount > 0) row.creditAmount = 0;
      } else if (field === 'creditAmount') {
        row.creditAmount = Number(value) || 0;
        if (row.creditAmount > 0) row.debitAmount = 0;
      }
      next[idx] = row;
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setError(''); setSaving(true);
    try {
      const url = editingId ? `/api/journals/${editingId}` : '/api/journals';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voucherDate, narration, entries: entries.filter(e => e.ledgerId) }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Failed to save'); toast.error(data.error); return; }
      toast.success(editingId ? 'Journal updated' : `Journal ${data.voucherNumber} created`);
      setShowForm(false); resetForm(); await loadAll();
    } finally { setSaving(false); }
  }

  async function handleDelete(v: JournalVoucher) {
    if (!confirm(`Delete ${v.voucherNumber}? This cannot be undone.`)) return;
    const res = await fetch(`/api/journals/${v.id}`, { method: 'DELETE' });
    if (res.ok) { toast.success('Journal deleted'); await loadAll(); } else { toast.error('Failed to delete'); }
  }

  const totalAmount = vouchers.reduce((s, v) => s + Number(v.totalAmount), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Journal Voucher</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manual accounting entries, adjustments and opening balances</p>
        </div>
        <Button onClick={() => { resetForm(); setShowForm(!showForm); }}>
          <Plus className="w-4 h-4" /> {showForm ? 'Cancel' : 'New Journal'}
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card><CardContent className="pt-4">
          <p className="text-xs text-muted-foreground">Total Amount</p>
          <p className="text-2xl font-semibold tabular-nums mt-1">₹{fmt(totalAmount)}</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4">
          <p className="text-xs text-muted-foreground">Vouchers</p>
          <p className="text-2xl font-semibold tabular-nums mt-1">{vouchers.length}</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4">
          <p className="text-xs text-muted-foreground">Confirmed / Draft</p>
          <p className="text-2xl font-semibold tabular-nums mt-1">
            {vouchers.filter((v) => v.status === 'CONFIRMED').length} / {vouchers.filter((v) => v.status !== 'CONFIRMED').length}
          </p>
        </CardContent></Card>
      </div>

      {/* Form */}
      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="w-5 h-5" />
              {editingId ? 'Edit Journal' : 'New Journal'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Voucher Date</Label>
                  <Input type="date" value={voucherDate} onChange={(e) => setVoucherDate(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Narration</Label>
                  <Input value={narration} onChange={(e) => setNarration(e.target.value)} placeholder="Purpose of this entry..." />
                </div>
              </div>

              {/* Journal Entries */}
              <div className="space-y-3 pt-4 border-t">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-xs font-semibold uppercase tracking-wider">Journal Entries</Label>
                    <p className="text-[11px] text-muted-foreground">Debit and Credit must be equal to save</p>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={() => setEntries(prev => [...prev, emptyEntry()])}>
                    <Plus className="w-3 h-3 mr-1" /> Add Row
                  </Button>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs w-[40%]">Ledger</TableHead>
                      <TableHead className="text-xs text-right w-[25%]">Debit (₹)</TableHead>
                      <TableHead className="text-xs text-right w-[25%]">Credit (₹)</TableHead>
                      <TableHead className="text-xs w-[40px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {entries.map((entry, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="py-1.5">
                          <select value={entry.ledgerId} onChange={e => updateEntry(idx, 'ledgerId', e.target.value)}
                            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs">
                            <option value="">Select ledger...</option>
                            {ledgers.map(l => <option key={l.id} value={l.id}>{l.name} ({l.groupName})</option>)}
                          </select>
                        </TableCell>
                        <TableCell className="py-1.5">
                          <Input type="number" min={0} step="0.01" value={entry.debitAmount || ''}
                            onChange={e => updateEntry(idx, 'debitAmount', e.target.value)}
                            placeholder="0.00" className="text-right tabular-nums" />
                        </TableCell>
                        <TableCell className="py-1.5">
                          <Input type="number" min={0} step="0.01" value={entry.creditAmount || ''}
                            onChange={e => updateEntry(idx, 'creditAmount', e.target.value)}
                            placeholder="0.00" className="text-right tabular-nums" />
                        </TableCell>
                        <TableCell className="py-1.5">
                          <button type="button" onClick={() => { if (entries.length > 2) setEntries(prev => prev.filter((_, i) => i !== idx)); }}
                            disabled={entries.length <= 2} className="text-muted-foreground hover:text-destructive disabled:opacity-30">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                {/* Totals */}
                <div className={`flex items-center px-4 py-2.5 rounded-lg text-sm font-medium tabular-nums ${isBalanced && totalDebit > 0 ? 'bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400' : 'bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400'}`}>
                  <span className="w-[40%]">Totals</span>
                  <span className="w-[25%] text-right">₹{fmt(totalDebit)}</span>
                  <span className="w-[25%] text-right">₹{fmt(totalCredit)}</span>
                  <span className="w-[40px]"></span>
                </div>
                {!isBalanced && totalDebit > 0 && (
                  <p className="text-[11px] text-red-500">Difference: ₹{fmt(Math.abs(totalDebit - totalCredit))} — Debit and Credit must be equal.</p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button type="button" variant="outline" onClick={() => { setShowForm(false); resetForm(); }}>Cancel</Button>
                <Button type="submit" disabled={!canSave || saving}>
                  {saving ? <><Loader2 className="w-4 h-4 animate-spin mr-1" /> Saving...</> : editingId ? 'Update Journal' : 'Save Journal'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Voucher list */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Journal History</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 py-8 justify-center text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading...
            </div>
          ) : vouchers.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">No journal vouchers yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Voucher No.</TableHead>
                  <TableHead className="text-xs">Date</TableHead>
                  <TableHead className="text-xs text-right">Amount</TableHead>
                  <TableHead className="text-xs">Narration</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                  <TableHead className="text-xs text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vouchers.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell className="font-mono text-sm text-primary">{v.voucherNumber}</TableCell>
                    <TableCell className="text-sm tabular-nums">{fmtDate(v.voucherDate)}</TableCell>
                    <TableCell className="text-sm text-right tabular-nums font-medium">₹{fmt(v.totalAmount)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-[300px] truncate">{v.narration || '—'}</TableCell>
                    <TableCell>
                      <Badge variant={v.status === 'CONFIRMED' ? 'default' : 'secondary'} className="text-xs">{v.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(v)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(v)} className="text-destructive hover:text-destructive">
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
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
