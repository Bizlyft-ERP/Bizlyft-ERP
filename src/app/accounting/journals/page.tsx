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

interface JournalEntry {
  id?: string;
  ledgerId: string;
  ledgerName: string;
  debitAmount: number;
  creditAmount: number;
}

interface JournalVoucher {
  id: string;
  voucherNumber: string;
  voucherDate: string;
  narration: string | null;
  totalAmount: string;
  status: string;
  entries: JournalEntry[];
}

interface LedgerOption {
  id: string;
  name: string;
  code: string;
  groupName: string;
}

const fmt = (v: number | string) =>
  `₹${Number(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtDate = (d: string) => {
  const dt = new Date(d);
  return `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()}`;
};

const emptyEntry = (): JournalEntry => ({ ledgerId: '', ledgerName: '', debitAmount: 0, creditAmount: 0 });

export default function JournalsPage() {
  const [vouchers, setVouchers] = useState<JournalVoucher[]>([]);
  const [ledgers, setLedgers] = useState<LedgerOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [voucherDate, setVoucherDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [narration, setNarration] = useState('');
  const [entries, setEntries] = useState<JournalEntry[]>([emptyEntry(), emptyEntry()]);

  const totalDebit = entries.reduce((s, e) => s + (Number(e.debitAmount) || 0), 0);
  const totalCredit = entries.reduce((s, e) => s + (Number(e.creditAmount) || 0), 0);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01;
  const canSave = isBalanced && totalDebit > 0 && entries.filter(e => e.ledgerId).length >= 2;

  async function load() {
    setLoading(true);
    try {
      const [vRes, lRes] = await Promise.all([
        fetch('/api/journals'),
        fetch('/api/ledgers'),
      ]);
      if (vRes.ok) setVouchers(await vRes.json());
      if (lRes.ok) setLedgers(await lRes.json());
    } catch { /* ignore */ }
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  function resetForm() {
    setEditingId(null);
    setVoucherDate(new Date().toISOString().slice(0, 10));
    setNarration('');
    setEntries([emptyEntry(), emptyEntry()]);
    setShowForm(false);
  }

  function openEdit(v: JournalVoucher) {
    setEditingId(v.id);
    setVoucherDate(new Date(v.voucherDate).toISOString().slice(0, 10));
    setNarration(v.narration || '');
    setEntries(v.entries.map(e => ({
      ledgerId: e.ledgerId,
      ledgerName: e.ledgerName,
      debitAmount: Number(e.debitAmount) || 0,
      creditAmount: Number(e.creditAmount) || 0,
    })));
    setShowForm(true);
  }

  function updateEntry(idx: number, field: keyof JournalEntry, value: string | number) {
    setEntries(prev => {
      const next = [...prev];
      const row = { ...next[idx] };

      if (field === 'ledgerId') {
        const ledger = ledgers.find(l => l.id === value);
        row.ledgerId = value as string;
        row.ledgerName = ledger?.name || '';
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

  function removeEntry(idx: number) {
    if (entries.length <= 2) return;
    setEntries(prev => prev.filter((_, i) => i !== idx));
  }

  async function handleSave() {
    setSaving(true);
    try {
      const payload = { voucherDate, narration, entries: entries.filter(e => e.ledgerId) };
      const url = editingId ? `/api/journals/${editingId}` : '/api/journals';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) { toast.error(data.error || 'Failed to save'); setSaving(false); return; }
      toast.success(editingId ? 'Journal updated' : `Journal ${data.voucherNumber} created`);
      resetForm();
      load();
    } catch { toast.error('Network error'); }
    setSaving(false);
  }

  async function handleDelete(id: string, num: string) {
    if (!confirm(`Delete journal ${num}? This cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/journals/${id}`, { method: 'DELETE' });
      if (res.ok) { toast.success('Deleted'); load(); }
      else toast.error('Failed to delete');
    } catch { toast.error('Network error'); }
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#007AFF]" /> Journal Voucher
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manual accounting entries, adjustments and opening balances.</p>
        </div>
        <Button onClick={() => { resetForm(); setShowForm(true); }} className="bg-[#007AFF] hover:bg-[#0066DD]">
          <Plus className="w-4 h-4 mr-1" /> New Journal
        </Button>
      </div>

      {/* List */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-muted-foreground">All Journals</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading...
            </div>
          ) : vouchers.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-12">No journal vouchers yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[130px]">Voucher No</TableHead>
                  <TableHead className="w-[110px]">Date</TableHead>
                  <TableHead className="text-right w-[140px]">Amount</TableHead>
                  <TableHead>Narration</TableHead>
                  <TableHead className="w-[100px]">Status</TableHead>
                  <TableHead className="w-[100px] text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vouchers.map(v => (
                  <TableRow key={v.id}>
                    <TableCell className="font-mono text-xs">{v.voucherNumber}</TableCell>
                    <TableCell className="tabular-nums text-xs">{fmtDate(v.voucherDate)}</TableCell>
                    <TableCell className="text-right tabular-nums font-medium">{fmt(v.totalAmount)}</TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-[300px] truncate">{v.narration || '—'}</TableCell>
                    <TableCell>
                      <Badge variant={v.status === 'CONFIRMED' ? 'default' : 'secondary'} className="text-[10px]">
                        {v.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(v)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(v.id, v.voucherNumber)}>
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

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-background rounded-xl shadow-2xl w-[900px] max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between px-5 py-3 border-b">
              <h2 className="text-sm font-semibold">{editingId ? 'Edit Journal' : 'New Journal Voucher'}</h2>
              <button onClick={resetForm} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Date + Narration */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs">Voucher Date</Label>
                  <Input type="date" value={voucherDate} onChange={e => setVoucherDate(e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label className="text-xs">Narration</Label>
                  <Input value={narration} onChange={e => setNarration(e.target.value)} placeholder="Purpose of this entry..." className="mt-1" />
                </div>
              </div>

              {/* Entries table */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-xs font-semibold">Journal Entries</Label>
                  <Button variant="outline" size="sm" onClick={() => setEntries(prev => [...prev, emptyEntry()])}>
                    <Plus className="w-3 h-3 mr-1" /> Add Row
                  </Button>
                </div>
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead className="w-[40%]">Ledger</TableHead>
                        <TableHead className="text-right w-[25%]">Debit (₹)</TableHead>
                        <TableHead className="text-right w-[25%]">Credit (₹)</TableHead>
                        <TableHead className="w-[40px]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {entries.map((entry, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="py-1.5">
                            <select
                              value={entry.ledgerId}
                              onChange={e => updateEntry(idx, 'ledgerId', e.target.value)}
                              className="w-full h-8 rounded-md border border-input bg-background px-2 text-sm"
                            >
                              <option value="">Select ledger...</option>
                              {ledgers.map(l => (
                                <option key={l.id} value={l.id}>{l.name} ({l.groupName})</option>
                              ))}
                            </select>
                          </TableCell>
                          <TableCell className="py-1.5">
                            <Input
                              type="number"
                              min={0}
                              step="0.01"
                              value={entry.debitAmount || ''}
                              onChange={e => updateEntry(idx, 'debitAmount', e.target.value)}
                              placeholder="0.00"
                              className="text-right tabular-nums h-8"
                            />
                          </TableCell>
                          <TableCell className="py-1.5">
                            <Input
                              type="number"
                              min={0}
                              step="0.01"
                              value={entry.creditAmount || ''}
                              onChange={e => updateEntry(idx, 'creditAmount', e.target.value)}
                              placeholder="0.00"
                              className="text-right tabular-nums h-8"
                            />
                          </TableCell>
                          <TableCell className="py-1.5">
                            <button
                              onClick={() => removeEntry(idx)}
                              disabled={entries.length <= 2}
                              className="text-muted-foreground hover:text-destructive disabled:opacity-30"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  {/* Totals footer */}
                  <div className={`flex border-t px-4 py-2 text-sm font-medium tabular-nums ${isBalanced && totalDebit > 0 ? 'bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400' : 'bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400'}`}>
                    <span className="w-[40%]">Totals</span>
                    <span className="w-[25%] text-right">{fmt(totalDebit)}</span>
                    <span className="w-[25%] text-right">{fmt(totalCredit)}</span>
                    <span className="w-[40px]"></span>
                  </div>
                  {!isBalanced && totalDebit > 0 && (
                    <p className="text-[11px] text-red-500 px-4 py-1">
                      Difference: {fmt(Math.abs(totalDebit - totalCredit))} — Debit and Credit must be equal.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 px-5 py-3 border-t">
              <Button variant="outline" size="sm" onClick={resetForm}>Cancel</Button>
              <Button size="sm" onClick={handleSave} disabled={!canSave || saving} className="bg-[#007AFF] hover:bg-[#0066DD]">
                {saving ? <><Loader2 className="w-4 h-4 mr-1 animate-spin" /> Saving...</> : editingId ? 'Update Journal' : 'Create Journal'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
