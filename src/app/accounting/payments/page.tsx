'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Wallet, Plus, Pencil, Trash2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';

interface Allocation { id?: string; billId: string; billNumber: string; billAmount: number; allocatedAmount: number; }
interface PaymentVoucher {
  id: string; voucherNumber: string; voucherDate: string; partyLedgerId: string; partyLedgerName: string;
  paymentMode: string; bankLedgerId: string | null; bankLedgerName: string | null;
  chequeNumber: string | null; chequeDate: string | null;
  amount: string; narration: string | null; status: string; allocations: Allocation[];
}
interface LedgerOption { id: string; name: string; groupName: string; }
interface PendingBill { id: string; docNumber: string; docDate: string; grandTotal: string; supplierName: string; }

type PaymentMode = 'CASH' | 'BANK' | 'UPI' | 'CHEQUE';

const fmt = (n: number | string) => Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });

export default function PaymentsPage() {
  const [vouchers, setVouchers] = useState<PaymentVoucher[]>([]);
  const [suppliers, setSuppliers] = useState<LedgerOption[]>([]);
  const [bankAccounts, setBankAccounts] = useState<LedgerOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Form state
  const [voucherDate, setVoucherDate] = useState(new Date().toISOString().slice(0, 10));
  const [partyLedgerId, setPartyLedgerId] = useState('');
  const [partyLedgerName, setPartyLedgerName] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('CASH');
  const [bankLedgerId, setBankLedgerId] = useState('');
  const [bankLedgerName, setBankLedgerName] = useState('');
  const [chequeNumber, setChequeNumber] = useState('');
  const [chequeDate, setChequeDate] = useState('');
  const [amount, setAmount] = useState('');
  const [narration, setNarration] = useState('');
  const [allocations, setAllocations] = useState<Allocation[]>([]);
  const [pendingBills, setPendingBills] = useState<PendingBill[]>([]);
  const [billsLoading, setBillsLoading] = useState(false);

  async function loadAll() {
    setLoading(true);
    try {
      const [payRes, supRes, bankRes] = await Promise.all([
        fetch('/api/payments'),
        fetch('/api/ledgers?type=SUPPLIER'),
        fetch('/api/ledgers?groupName=Bank Accounts'),
      ]);
      if (payRes.ok) setVouchers(await payRes.json());
      if (supRes.ok) setSuppliers(await supRes.json());
      if (bankRes.ok) setBankAccounts(await bankRes.json());
    } finally { setLoading(false); }
  }

  useEffect(() => { loadAll(); }, []);

  async function loadPendingBills(supplierId: string) {
    if (!supplierId) { setPendingBills([]); return; }
    setBillsLoading(true);
    try {
      const res = await fetch(`/api/purchase?docType=PURCHASE_INVOICE`);
      if (res.ok) {
        const all = await res.json();
        const supplierBills = all.filter((d: { supplierId: string | null; status: string }) =>
          d.supplierId === supplierId && d.status !== 'CANCELLED'
        );
        setPendingBills(supplierBills);

        // Build allocations from pending bills with zero amounts
        setAllocations(supplierBills.map((b: PendingBill) => ({
          billId: b.id,
          billNumber: b.docNumber,
          billAmount: Number(b.grandTotal),
          allocatedAmount: 0,
        })));
      }
    } finally { setBillsLoading(false); }
  }

  function handleSelectSupplier(id: string) {
    setPartyLedgerId(id);
    const s = suppliers.find((x) => x.id === id);
    setPartyLedgerName(s?.name || '');
    loadPendingBills(id);
  }

  function handleSelectBank(id: string) {
    setBankLedgerId(id);
    const b = bankAccounts.find((x) => x.id === id);
    setBankLedgerName(b?.name || '');
  }

  function resetForm() {
    setEditingId(null); setError('');
    setVoucherDate(new Date().toISOString().slice(0, 10));
    setPartyLedgerId(''); setPartyLedgerName('');
    setPaymentMode('CASH'); setBankLedgerId(''); setBankLedgerName('');
    setChequeNumber(''); setChequeDate('');
    setAmount(''); setNarration('');
    setAllocations([]); setPendingBills([]);
  }

  function handleEdit(v: PaymentVoucher) {
    setEditingId(v.id);
    setVoucherDate(v.voucherDate.slice(0, 10));
    setPartyLedgerId(v.partyLedgerId); setPartyLedgerName(v.partyLedgerName);
    setPaymentMode(v.paymentMode as PaymentMode);
    setBankLedgerId(v.bankLedgerId || ''); setBankLedgerName(v.bankLedgerName || '');
    setChequeNumber(v.chequeNumber || ''); setChequeDate(v.chequeDate?.slice(0, 10) || '');
    setAmount(String(Number(v.amount))); setNarration(v.narration || '');
    setAllocations(v.allocations.map((a) => ({ ...a, billAmount: Number(a.billAmount), allocatedAmount: Number(a.allocatedAmount) })));
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setError(''); setSaving(true);
    try {
      const url = editingId ? `/api/payments/${editingId}` : '/api/payments';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          voucherDate, partyLedgerId, partyLedgerName, paymentMode,
          bankLedgerId: paymentMode !== 'CASH' ? bankLedgerId : null,
          bankLedgerName: paymentMode !== 'CASH' ? bankLedgerName : null,
          chequeNumber: paymentMode === 'CHEQUE' ? chequeNumber : null,
          chequeDate: paymentMode === 'CHEQUE' ? chequeDate : null,
          amount: Number(amount), narration,
          allocations: allocations.filter((a) => a.allocatedAmount > 0),
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Failed to save'); toast.error(data.error); return; }
      toast.success(editingId ? 'Payment updated' : 'Payment created');
      setShowForm(false); resetForm(); await loadAll();
    } finally { setSaving(false); }
  }

  async function handleDelete(v: PaymentVoucher) {
    if (!confirm(`Delete ${v.voucherNumber}?`)) return;
    const res = await fetch(`/api/payments/${v.id}`, { method: 'DELETE' });
    if (res.ok) { toast.success('Payment deleted'); await loadAll(); } else { toast.error('Failed to delete'); }
  }

  function autoAllocate() {
    let remaining = Number(amount) || 0;
    setAllocations((prev) => prev.map((a) => {
      if (remaining <= 0) return { ...a, allocatedAmount: 0 };
      const alloc = Math.min(remaining, a.billAmount);
      remaining -= alloc;
      return { ...a, allocatedAmount: alloc };
    }));
  }

  const totalAllocated = allocations.reduce((s, a) => s + Number(a.allocatedAmount), 0);
  const totalPayments = vouchers.reduce((s, v) => s + Number(v.amount), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Payment Voucher</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Record payments to suppliers and expenses</p>
        </div>
        <Button onClick={() => { resetForm(); setShowForm(!showForm); }}>
          <Plus className="w-4 h-4" /> {showForm ? 'Cancel' : 'New Payment'}
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card><CardContent className="pt-4">
          <p className="text-xs text-muted-foreground">Total Payments</p>
          <p className="text-2xl font-semibold tabular-nums mt-1">₹{fmt(totalPayments)}</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4">
          <p className="text-xs text-muted-foreground">Vouchers</p>
          <p className="text-2xl font-semibold tabular-nums mt-1">{vouchers.length}</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4">
          <p className="text-xs text-muted-foreground">Cash / Bank</p>
          <p className="text-2xl font-semibold tabular-nums mt-1">
            {vouchers.filter((v) => v.paymentMode === 'CASH').length} / {vouchers.filter((v) => v.paymentMode !== 'CASH').length}
          </p>
        </CardContent></Card>
      </div>

      {/* Form */}
      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wallet className="w-5 h-5" />
              {editingId ? 'Edit Payment' : 'New Payment'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Voucher Date</Label>
                  <Input type="date" value={voucherDate} onChange={(e) => setVoucherDate(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Supplier / Party *</Label>
                  <select value={partyLedgerId} onChange={(e) => handleSelectSupplier(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs" required>
                    <option value="">-- Select Supplier --</option>
                    {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Amount (₹) *</Label>
                  <Input type="number" step="0.01" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)}
                    className="tabular-nums" placeholder="0.00" required />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Payment Mode</Label>
                  <div className="inline-flex p-0.5 rounded-lg bg-muted w-full">
                    {(['CASH', 'BANK', 'UPI', 'CHEQUE'] as PaymentMode[]).map((m) => (
                      <button key={m} type="button" onClick={() => setPaymentMode(m)}
                        className={`flex-1 px-2 py-1.5 rounded-md text-xs font-medium transition-colors ${paymentMode === m ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground'}`}>
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {paymentMode !== 'CASH' && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Bank Account *</Label>
                    <select value={bankLedgerId} onChange={(e) => handleSelectBank(e.target.value)}
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs" required>
                      <option value="">-- Select Bank --</option>
                      {bankAccounts.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  </div>
                  {paymentMode === 'CHEQUE' && (
                    <>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Cheque Number</Label>
                        <Input value={chequeNumber} onChange={(e) => setChequeNumber(e.target.value)} placeholder="000000" className="font-mono" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Cheque Date</Label>
                        <Input type="date" value={chequeDate} onChange={(e) => setChequeDate(e.target.value)} />
                      </div>
                    </>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <Label className="text-xs">Narration</Label>
                <textarea value={narration} onChange={(e) => setNarration(e.target.value)}
                  className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs min-h-[60px] resize-y"
                  placeholder="Payment details / remarks" />
              </div>

              {/* Bill Allocation */}
              {partyLedgerId && (
                <div className="space-y-3 pt-4 border-t">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-xs font-semibold uppercase tracking-wider">Bill Allocation</Label>
                      <p className="text-[11px] text-muted-foreground">Knock off this payment against pending purchase invoices</p>
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={autoAllocate} disabled={!amount}>
                      Auto Allocate
                    </Button>
                  </div>

                  {billsLoading ? (
                    <div className="flex items-center gap-2 py-4 justify-center text-muted-foreground">
                      <Loader2 className="w-4 h-4 animate-spin" /> Loading bills...
                    </div>
                  ) : allocations.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-4 text-center">No pending purchase invoices for this supplier.</p>
                  ) : (
                    <>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-xs">Bill No.</TableHead>
                            <TableHead className="text-xs text-right">Bill Amount</TableHead>
                            <TableHead className="text-xs text-right w-40">Allocate (₹)</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {allocations.map((a, idx) => (
                            <TableRow key={a.billId}>
                              <TableCell className="text-sm font-mono">{a.billNumber}</TableCell>
                              <TableCell className="text-sm text-right tabular-nums">₹{fmt(a.billAmount)}</TableCell>
                              <TableCell className="text-right">
                                <Input type="number" step="0.01" min="0" max={a.billAmount}
                                  value={a.allocatedAmount || ''} className="w-32 ml-auto tabular-nums text-right"
                                  onChange={(e) => setAllocations((prev) => prev.map((x, i) => i === idx ? { ...x, allocatedAmount: Number(e.target.value) } : x))} />
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                      <div className="flex justify-end gap-6 text-sm">
                        <span className="text-muted-foreground">Total Allocated: <span className="font-semibold tabular-nums text-foreground">₹{fmt(totalAllocated)}</span></span>
                        {Number(amount) > 0 && totalAllocated !== Number(amount) && (
                          <span className="text-amber-600">Unallocated: ₹{fmt(Number(amount) - totalAllocated)}</span>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button type="button" variant="outline" onClick={() => { setShowForm(false); resetForm(); }}>Cancel</Button>
                <Button type="submit" disabled={saving}>
                  {saving ? <><Loader2 className="w-4 h-4 animate-spin mr-1" /> Saving...</> : editingId ? 'Update Payment' : 'Save Payment'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Voucher list */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Payment History</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 py-8 justify-center text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading...
            </div>
          ) : vouchers.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">No payments recorded yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Voucher No.</TableHead>
                  <TableHead className="text-xs">Date</TableHead>
                  <TableHead className="text-xs">Party</TableHead>
                  <TableHead className="text-xs">Mode</TableHead>
                  <TableHead className="text-xs text-right">Amount</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                  <TableHead className="text-xs text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vouchers.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell className="font-mono text-sm text-primary">{v.voucherNumber}</TableCell>
                    <TableCell className="text-sm tabular-nums">{fmtDate(v.voucherDate)}</TableCell>
                    <TableCell className="text-sm">{v.partyLedgerName}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">{v.paymentMode}</Badge>
                    </TableCell>
                    <TableCell className="text-sm text-right tabular-nums font-medium">₹{fmt(v.amount)}</TableCell>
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
