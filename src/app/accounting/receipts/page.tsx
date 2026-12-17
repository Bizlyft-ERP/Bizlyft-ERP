'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { HandCoins, Plus, Pencil, Trash2, Search, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';

interface Ledger { id: string; name: string; code: string; phone?: string; }
interface Allocation { id?: string; billId: string; billNumber: string; billAmount: number; allocatedAmount: number; }
interface Receipt {
  id: string; voucherNumber: string; voucherDate: string; partyLedgerId: string; partyLedgerName: string;
  paymentMode: string; bankLedgerId?: string; bankLedgerName?: string; chequeNumber?: string; chequeDate?: string;
  amount: string; narration?: string; status: string; allocations: Allocation[];
}
interface PendingBill { id: string; docNumber: string; docDate: string; grandTotal: string; customerName: string; }

const MODES = ['CASH', 'BANK', 'UPI', 'CHEQUE'] as const;

function fmtDate(d: string) { return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }); }
function fmtCur(v: string | number) { return Number(v).toLocaleString('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2 }); }

export default function ReceiptsPage() {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [customers, setCustomers] = useState<Ledger[]>([]);
  const [bankAccounts, setBankAccounts] = useState<Ledger[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  // Form state
  const [voucherDate, setVoucherDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [partyLedgerId, setPartyLedgerId] = useState('');
  const [partyLedgerName, setPartyLedgerName] = useState('');
  const [paymentMode, setPaymentMode] = useState<string>('CASH');
  const [bankLedgerId, setBankLedgerId] = useState('');
  const [bankLedgerName, setBankLedgerName] = useState('');
  const [chequeNumber, setChequeNumber] = useState('');
  const [chequeDate, setChequeDate] = useState('');
  const [amount, setAmount] = useState('');
  const [narration, setNarration] = useState('');
  const [allocations, setAllocations] = useState<Allocation[]>([]);
  const [pendingBills, setPendingBills] = useState<PendingBill[]>([]);
  const [loadingBills, setLoadingBills] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [rRes, cRes, bRes] = await Promise.all([
        fetch('/api/receipts'),
        fetch('/api/ledgers?type=CUSTOMER'),
        fetch('/api/ledgers?groupName=Bank Accounts'),
      ]);
      if (rRes.ok) setReceipts(await rRes.json());
      if (cRes.ok) setCustomers(await cRes.json());
      if (bRes.ok) setBankAccounts(await bRes.json());
    } catch { /* ignore */ }
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  function resetForm() {
    setEditingId(null);
    setVoucherDate(new Date().toISOString().slice(0, 10));
    setPartyLedgerId('');
    setPartyLedgerName('');
    setPaymentMode('CASH');
    setBankLedgerId('');
    setBankLedgerName('');
    setChequeNumber('');
    setChequeDate('');
    setAmount('');
    setNarration('');
    setAllocations([]);
    setPendingBills([]);
  }

  function openNew() {
    resetForm();
    setShowForm(true);
  }

  function openEdit(r: Receipt) {
    setEditingId(r.id);
    setVoucherDate(r.voucherDate.slice(0, 10));
    setPartyLedgerId(r.partyLedgerId);
    setPartyLedgerName(r.partyLedgerName);
    setPaymentMode(r.paymentMode);
    setBankLedgerId(r.bankLedgerId || '');
    setBankLedgerName(r.bankLedgerName || '');
    setChequeNumber(r.chequeNumber || '');
    setChequeDate(r.chequeDate ? r.chequeDate.slice(0, 10) : '');
    setAmount(String(r.amount));
    setNarration(r.narration || '');
    setAllocations(r.allocations.map(a => ({ ...a, billAmount: Number(a.billAmount), allocatedAmount: Number(a.allocatedAmount) })));
    setShowForm(true);
  }

  async function fetchPendingBills(customerId: string) {
    if (!customerId) { setPendingBills([]); return; }
    setLoadingBills(true);
    try {
      const res = await fetch(`/api/sales?docType=SALES_INVOICE`);
      if (res.ok) {
        const all = await res.json();
        const bills = all
          .filter((d: { customerId: string | null; status: string }) => d.customerId === customerId && d.status !== 'CANCELLED')
          .map((d: { id: string; docNumber: string; docDate: string; grandTotal: string; customerName: string }) => ({
            id: d.id, docNumber: d.docNumber, docDate: d.docDate, grandTotal: d.grandTotal, customerName: d.customerName,
          }));
        setPendingBills(bills);
      }
    } catch { /* ignore */ }
    setLoadingBills(false);
  }

  function handlePartyChange(id: string) {
    const c = customers.find(l => l.id === id);
    setPartyLedgerId(id);
    setPartyLedgerName(c?.name || '');
    setAllocations([]);
    fetchPendingBills(id);
  }

  function handleBankChange(id: string) {
    const b = bankAccounts.find(l => l.id === id);
    setBankLedgerId(id);
    setBankLedgerName(b?.name || '');
  }

  function updateAllocation(billId: string, allocatedAmount: number) {
    setAllocations(prev => {
      const existing = prev.find(a => a.billId === billId);
      if (allocatedAmount <= 0) return prev.filter(a => a.billId !== billId);
      const bill = pendingBills.find(b => b.id === billId);
      if (!bill) return prev;
      const entry = { billId, billNumber: bill.docNumber, billAmount: Number(bill.grandTotal), allocatedAmount };
      if (existing) return prev.map(a => a.billId === billId ? entry : a);
      return [...prev, entry];
    });
  }

  async function handleSave() {
    if (!partyLedgerId || !amount) { toast.error('Party and amount are required'); return; }
    setSaving(true);
    try {
      const payload = {
        voucherDate, partyLedgerId, partyLedgerName, paymentMode,
        bankLedgerId: ['BANK', 'UPI', 'CHEQUE'].includes(paymentMode) ? bankLedgerId : null,
        bankLedgerName: ['BANK', 'UPI', 'CHEQUE'].includes(paymentMode) ? bankLedgerName : null,
        chequeNumber: paymentMode === 'CHEQUE' ? chequeNumber : null,
        chequeDate: paymentMode === 'CHEQUE' ? chequeDate : null,
        amount: Number(amount), narration, allocations,
      };
      const url = editingId ? `/api/receipts/${editingId}` : '/api/receipts';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'Failed'); }
      toast.success(editingId ? 'Receipt updated' : 'Receipt created');
      setShowForm(false);
      resetForm();
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save receipt');
    }
    setSaving(false);
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this receipt voucher?')) return;
    try {
      const res = await fetch(`/api/receipts/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      toast.success('Receipt deleted');
      load();
    } catch { toast.error('Failed to delete'); }
  }

  const filtered = receipts.filter(r =>
    !search || r.voucherNumber.toLowerCase().includes(search.toLowerCase()) || r.partyLedgerName.toLowerCase().includes(search.toLowerCase())
  );

  const totalAllocated = allocations.reduce((s, a) => s + a.allocatedAmount, 0);

  return (
    <div className="min-h-screen bg-[#FBFBFD] p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[#1E3A5F] flex items-center gap-2">
            <HandCoins className="w-5 h-5" /> Receipt Voucher
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Record payments received from customers</p>
        </div>
        <Button onClick={openNew} className="bg-[#007AFF] hover:bg-[#0066DD]">
          <Plus className="w-4 h-4 mr-1" /> New Receipt
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium">All Receipts</CardTitle>
            <div className="relative w-64">
              <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search voucher or party..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-9 text-sm" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No receipts found.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Voucher No</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Party</TableHead>
                  <TableHead>Mode</TableHead>
                  <TableHead className="text-right tabular-nums">Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(r => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium text-sm">{r.voucherNumber}</TableCell>
                    <TableCell className="text-sm">{fmtDate(r.voucherDate)}</TableCell>
                    <TableCell className="text-sm">{r.partyLedgerName}</TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{r.paymentMode}</Badge></TableCell>
                    <TableCell className="text-right tabular-nums font-medium text-sm">{fmtCur(r.amount)}</TableCell>
                    <TableCell>
                      <Badge variant={r.status === 'CONFIRMED' ? 'default' : 'secondary'} className="text-xs">
                        {r.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(r)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(r.id)}>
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

      {/* Modal Form */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 overflow-y-auto py-8">
          <div className="bg-background rounded-xl shadow-2xl w-[720px] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b sticky top-0 bg-background z-10">
              <h2 className="text-sm font-semibold">{editingId ? 'Edit Receipt' : 'New Receipt Voucher'}</h2>
              <button onClick={() => { setShowForm(false); resetForm(); }} className="text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Date & Party */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs">Voucher Date</Label>
                  <Input type="date" value={voucherDate} onChange={e => setVoucherDate(e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label className="text-xs">Customer (Party)</Label>
                  <select value={partyLedgerId} onChange={e => handlePartyChange(e.target.value)}
                    className="mt-1 w-full h-9 rounded-md border border-input bg-background px-3 text-sm">
                    <option value="">Select customer...</option>
                    {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>

              {/* Payment Mode */}
              <div>
                <Label className="text-xs">Payment Mode</Label>
                <div className="flex mt-1 rounded-lg border border-input overflow-hidden">
                  {MODES.map(m => (
                    <button key={m} onClick={() => setPaymentMode(m)}
                      className={`flex-1 py-2 text-xs font-medium transition-colors ${paymentMode === m ? 'bg-[#007AFF] text-white' : 'hover:bg-muted'}`}>
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Bank Account (shown for BANK/UPI/CHEQUE) */}
              {['BANK', 'UPI', 'CHEQUE'].includes(paymentMode) && (
                <div>
                  <Label className="text-xs">Bank Account</Label>
                  <select value={bankLedgerId} onChange={e => handleBankChange(e.target.value)}
                    className="mt-1 w-full h-9 rounded-md border border-input bg-background px-3 text-sm">
                    <option value="">Select bank account...</option>
                    {bankAccounts.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
              )}

              {/* Cheque fields */}
              {paymentMode === 'CHEQUE' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs">Cheque Number</Label>
                    <Input value={chequeNumber} onChange={e => setChequeNumber(e.target.value)} className="mt-1" placeholder="Enter cheque no." />
                  </div>
                  <div>
                    <Label className="text-xs">Cheque Date</Label>
                    <Input type="date" value={chequeDate} onChange={e => setChequeDate(e.target.value)} className="mt-1" />
                  </div>
                </div>
              )}

              {/* Amount */}
              <div>
                <Label className="text-xs">Amount (₹)</Label>
                <Input type="number" step="0.01" min="0" value={amount} onChange={e => setAmount(e.target.value)}
                  className="mt-1 text-lg font-semibold tabular-nums" placeholder="0.00" />
              </div>

              {/* Bill Allocation */}
              {partyLedgerId && (
                <div>
                  <Label className="text-xs font-semibold">Bill Allocation</Label>
                  {loadingBills ? (
                    <div className="flex justify-center py-4"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
                  ) : pendingBills.length === 0 ? (
                    <p className="text-xs text-muted-foreground mt-2">No pending invoices for this customer.</p>
                  ) : (
                    <div className="mt-2 border rounded-lg overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-xs">Bill No</TableHead>
                            <TableHead className="text-xs">Date</TableHead>
                            <TableHead className="text-xs text-right">Bill Amount</TableHead>
                            <TableHead className="text-xs text-right w-36">Allocate</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {pendingBills.map(bill => {
                            const alloc = allocations.find(a => a.billId === bill.id);
                            return (
                              <TableRow key={bill.id}>
                                <TableCell className="text-xs font-medium">{bill.docNumber}</TableCell>
                                <TableCell className="text-xs">{fmtDate(bill.docDate)}</TableCell>
                                <TableCell className="text-xs text-right tabular-nums">{fmtCur(bill.grandTotal)}</TableCell>
                                <TableCell className="text-right">
                                  <Input type="number" step="0.01" min="0" max={Number(bill.grandTotal)}
                                    value={alloc?.allocatedAmount || ''}
                                    onChange={e => updateAllocation(bill.id, Number(e.target.value))}
                                    className="h-7 w-32 text-xs tabular-nums text-right ml-auto" placeholder="0.00" />
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                      <div className="px-4 py-2 bg-muted/30 flex justify-between text-xs">
                        <span>Total Allocated: <strong className="tabular-nums">{fmtCur(totalAllocated)}</strong></span>
                        {Number(amount) > 0 && totalAllocated !== Number(amount) && (
                          <span className="text-amber-600">Unallocated: {fmtCur(Number(amount) - totalAllocated)}</span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Narration */}
              <div>
                <Label className="text-xs">Narration</Label>
                <textarea value={narration} onChange={e => setNarration(e.target.value)}
                  className="mt-1 w-full h-20 rounded-md border border-input bg-background px-3 py-2 text-sm resize-none" placeholder="Notes..." />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 px-6 py-4 border-t sticky bottom-0 bg-background">
              <Button variant="outline" size="sm" onClick={() => { setShowForm(false); resetForm(); }}>Cancel</Button>
              <Button size="sm" onClick={handleSave} disabled={saving} className="bg-[#007AFF] hover:bg-[#0066DD]">
                {saving ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : null}
                {editingId ? 'Update Receipt' : 'Save Receipt'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
