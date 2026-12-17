'use client';

import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { FileText, Plus, Trash2, ArrowRightCircle, Clock, Pencil, History, Printer, MessageCircle } from 'lucide-react';
import { PrintDialog } from '@/components/PrintDialog';
import { WhatsAppModal } from '@/components/WhatsAppModal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';

export type DocType =
  | 'SALES_ENQUIRY' | 'SALES_QUOTATION' | 'PROFORMA_INVOICE'
  | 'SALES_CHALLAN' | 'SALES_INVOICE' | 'SALES_RETURN';

type Channel = 'B2B' | 'B2C';

interface ItemOption { id: string; sku: string; name: string; hsnCode: string; baseUnit: string; sellingPrice: string; gstSlab: { rate: string }; }
interface CustomerOption { id: string; name: string; gstin: string | null; stateCode: string | null; stateName: string | null; phone: string | null; isInterState: boolean; }
interface SalesDocItem { id: string; itemId: string | null; itemName: string; hsnCode: string; quantity: string; convertedQty: string; unit: string; rate: string; discountPercent: string; gstRate: string; }
interface SalesDoc { id: string; docNumber: string; docType: DocType; billingChannel: Channel; docDate: string; customerId: string | null; customerName: string; customerPhone: string | null; customerGstin: string | null; isInterState: boolean; subtotal: string; cgstTotal: string; sgstTotal: string; igstTotal: string; grandTotal: string; items: SalesDocItem[]; }
interface PendingRow { id: string; docNumber: string; customerName: string; itemName: string; unit: string; quantity: number; convertedQty: number; pendingQty: number; }
interface LineItem { itemId: string; sourceItemId?: string; itemName: string; hsnCode: string; quantity: number; unit: string; rate: number; discountPercent: number; gstRate: number; lastRate?: { rate: number; discountPercent: number; voucherType: string } | null; costPrice?: number; costingMethod?: string; }

export interface SalesVoucherPageProps {
  docType: DocType; title: string; subtitle: string;
  nextVoucher?: { href: string; label: string; };
}

export function SalesVoucherPage({ docType, title, subtitle, nextVoucher }: SalesVoucherPageProps) {
  const router = useRouter();
  const [docs, setDocs] = useState<SalesDoc[]>([]);
  const [items, setItems] = useState<ItemOption[]>([]);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [companyStateCode, setCompanyStateCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showPending, setShowPending] = useState(false);
  const [pendingRows, setPendingRows] = useState<PendingRow[]>([]);
  const [sourceDocId, setSourceDocId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [channel, setChannel] = useState<Channel>('B2B');
  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerGstin, setCustomerGstin] = useState('');
  const [isInterState, setIsInterState] = useState(false);
  const [notes, setNotes] = useState('');
  const [subRef, setSubRef] = useState('');
  const [subExtra, setSubExtra] = useState('');
  const [lines, setLines] = useState<LineItem[]>([
    { itemId: '', itemName: '', hsnCode: '', quantity: 1, unit: 'PCS', rate: 0, discountPercent: 0, gstRate: 18 },
  ]);
  const [rateHistory, setRateHistory] = useState<{ docNumber: string; docType: string; docDate: string; rate: number; discountPercent: number; quantity: number; unit: string }[]>([]);
  const [rateHistoryIdx, setRateHistoryIdx] = useState<number | null>(null);
  const [rateHistoryLoading, setRateHistoryLoading] = useState(false);
  const [waDoc, setWaDoc] = useState<SalesDoc | null>(null);
  const [companyCode, setCompanyCode] = useState('');
  const [companyCostingMethod, setCompanyCostingMethod] = useState('LAST_PURCHASE');

  const openRateHistory = useCallback(async (idx: number) => {
    const line = lines[idx];
    if (!customerId || !line.itemId) return;
    setRateHistoryIdx(idx);
    setRateHistoryLoading(true);
    try {
      const res = await fetch(`/api/sales/rate-history?ledgerId=${customerId}&itemId=${line.itemId}`);
      if (res.ok) setRateHistory(await res.json());
      else setRateHistory([]);
    } catch { setRateHistory([]); }
    setRateHistoryLoading(false);
  }, [lines, customerId]);

  function applyHistoricalRate(idx: number, rate: number, discountPercent: number) {
    setLines((prev) => prev.map((l, i) => i === idx ? { ...l, rate, discountPercent } : l));
    setRateHistoryIdx(null);
  }

  async function loadAll() {
    setLoading(true);
    try {
      const [salesRes, itemsRes, ledgersRes, compRes, pendingRes] = await Promise.all([
        fetch(`/api/sales?docType=${docType}`), fetch('/api/items'), fetch('/api/ledgers?type=CUSTOMER'),
        fetch('/api/companies'), fetch(`/api/sales/pending?docType=${docType}`),
      ]);
      if (salesRes.ok) setDocs(await salesRes.json());
      if (itemsRes.ok) setItems(await itemsRes.json());
      if (ledgersRes.ok) setCustomers(await ledgersRes.json());
      if (pendingRes.ok) setPendingRows(await pendingRes.json());
      if (compRes.ok) { const comps = await compRes.json(); if (comps.length > 0) { setCompanyStateCode(comps[0].stateCode || ''); setCompanyCostingMethod(comps[0].costingMethod || 'LAST_PURCHASE'); } }
    } finally { setLoading(false); }
  }

  useEffect(() => {
    loadAll();
    fetch('/api/auth/me').then(r => r.ok ? r.json() : null).then(d => { if (d?.companyCode) setCompanyCode(d.companyCode); });
    const raw = sessionStorage.getItem('erp_convert_draft');
    if (raw) {
      try {
        const draft = JSON.parse(raw);
        if (draft.targetDocType === docType) {
          sessionStorage.removeItem('erp_convert_draft');
          setChannel(draft.channel || 'B2B'); setCustomerId(draft.customerId || '');
          setCustomerName(draft.customerName || ''); setCustomerPhone(draft.customerPhone || '');
          setCustomerGstin(draft.customerGstin || ''); setIsInterState(Boolean(draft.isInterState));
          setSourceDocId(draft.sourceDocId || null); setSubRef(draft.subRef || '');
          setLines(draft.lines || []); setShowForm(true);
        }
      } catch { sessionStorage.removeItem('erp_convert_draft'); }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docType]);

  function handleSelectCustomer(id: string) {
    setCustomerId(id);
    const c = customers.find((x) => x.id === id);
    if (c) { setCustomerName(c.name); setCustomerPhone(c.phone || ''); setCustomerGstin(c.gstin || ''); setIsInterState(c.isInterState); }
  }

  async function handleSelectItem(idx: number, id: string) {
    const item = items.find((x) => x.id === id);
    if (!item) return;
    const baseRate = Number(item.sellingPrice) || 0;
    const baseGst = Number(item.gstSlab.rate) || 0;

    let lastRate: LineItem['lastRate'] = null;
    if (customerId) {
      try {
        const res = await fetch(`/api/sales/last-rate?ledgerId=${customerId}&itemId=${item.id}`);
        if (res.ok) {
          const data = await res.json();
          if (data.found) lastRate = { rate: data.rate, discountPercent: data.discountPercent, voucherType: data.voucherType };
        }
      } catch { /* ignore */ }
    }

    // Fetch cost price for profit calculation
    let costPrice: number | undefined;
    const costingMethod = (item as unknown as Record<string, string>).costingMethod || companyCostingMethod;
    try {
      const cpRes = await fetch(`/api/items/${item.id}/cost-price?method=${costingMethod}`);
      if (cpRes.ok) { const cpData = await cpRes.json(); costPrice = cpData.costPrice; }
    } catch { /* ignore */ }

    setLines((prev) => prev.map((line, i) => i === idx ? {
      ...line, itemId: item.id, itemName: item.name, hsnCode: item.hsnCode, unit: item.baseUnit,
      rate: lastRate ? lastRate.rate : baseRate,
      discountPercent: lastRate ? lastRate.discountPercent : 0,
      gstRate: baseGst, lastRate, costPrice, costingMethod,
    } : line));
  }

  const totals = lines.reduce((acc, l) => {
    const taxable = l.quantity * l.rate * (1 - l.discountPercent / 100);
    const gst = (taxable * l.gstRate) / 100;
    acc.taxable += taxable; acc.gst += gst; acc.grand += taxable + gst; return acc;
  }, { taxable: 0, gst: 0, grand: 0 });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setError('');
    const url = editingId ? `/api/sales/${editingId}` : '/api/sales';
    const method = editingId ? 'PATCH' : 'POST';
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
      docType, billingChannel: channel, customerId: channel === 'B2B' ? customerId || null : null,
      customerName: customerName || (channel === 'B2C' ? 'Walk-in Customer' : ''), customerPhone,
      customerGstin: channel === 'B2B' ? customerGstin : '', isInterState,
      notes: [subRef && `Ref: ${subRef}`, subExtra && `Info: ${subExtra}`, notes].filter(Boolean).join(' | '),
      sourceDocId, items: lines.filter((l) => l.quantity > 0),
    }) });
    const data = await res.json();
    if (!res.ok) { setError(data.error || 'Failed to save document'); toast.error(data.error || 'Failed to save document'); return; }
    toast.success(editingId ? 'Document updated' : 'Document created');
    setShowForm(false); setEditingId(null); setSourceDocId(null);
    setCustomerId(''); setCustomerName(''); setCustomerPhone(''); setCustomerGstin('');
    setLines([{ itemId: '', itemName: '', hsnCode: '', quantity: 1, unit: 'PCS', rate: 0, discountPercent: 0, gstRate: 18 }]);
    await loadAll();
  }

  function handleEdit(doc: SalesDoc) {
    setEditingId(doc.id); setSourceDocId(null); setChannel(doc.billingChannel);
    setCustomerId(doc.customerId || ''); setCustomerName(doc.customerName);
    setCustomerPhone(doc.customerPhone || ''); setCustomerGstin(doc.customerGstin || '');
    setIsInterState(doc.isInterState);
    setLines((doc.items || []).map((it) => ({ itemId: it.itemId || '', itemName: it.itemName, hsnCode: it.hsnCode, quantity: Number(it.quantity), unit: it.unit, rate: Number(it.rate), discountPercent: Number(it.discountPercent), gstRate: Number(it.gstRate) })));
    setShowPending(false); setShowForm(true);
  }

  async function handleDelete(doc: SalesDoc) {
    if (!confirm(`Delete ${doc.docNumber}?`)) return;
    const res = await fetch(`/api/sales/${doc.id}`, { method: 'DELETE' });
    if (res.ok) { toast.success('Document deleted'); await loadAll(); } else { toast.error('Failed to delete document'); }
  }

  function handleConvert(doc: SalesDoc) {
    if (!nextVoucher) return;
    const remainingLines: LineItem[] = (doc.items || []).map((it) => {
      const rem = Number(it.quantity) - Number(it.convertedQty || 0);
      return { itemId: it.itemId || '', sourceItemId: it.id, itemName: it.itemName, hsnCode: it.hsnCode, quantity: rem > 0 ? rem : 0, unit: it.unit, rate: Number(it.rate), discountPercent: Number(it.discountPercent), gstRate: Number(it.gstRate) };
    }).filter((l) => l.quantity > 0);
    if (remainingLines.length === 0) { setError(`All quantities in ${doc.docNumber} are already converted.`); return; }
    const targetMap: Record<DocType, DocType | undefined> = { SALES_ENQUIRY: 'SALES_QUOTATION', SALES_QUOTATION: 'PROFORMA_INVOICE', PROFORMA_INVOICE: 'SALES_CHALLAN', SALES_CHALLAN: 'SALES_INVOICE', SALES_INVOICE: undefined, SALES_RETURN: undefined };
    sessionStorage.setItem('erp_convert_draft', JSON.stringify({ targetDocType: targetMap[docType], channel: doc.billingChannel, customerId: doc.customerId || '', customerName: doc.customerName, customerPhone: doc.customerPhone || '', customerGstin: doc.customerGstin || '', isInterState: doc.isInterState, sourceDocId: doc.id, subRef: doc.docNumber, lines: remainingLines }));
    router.push(nextVoucher.href);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant={showPending ? 'default' : 'outline'} onClick={() => setShowPending(!showPending)}>
            <Clock className="w-3.5 h-3.5" /> Pending Report ({pendingRows.length})
          </Button>
          <Button onClick={() => { setEditingId(null); setSourceDocId(null); setShowForm(!showForm); }}>
            <Plus className="w-4 h-4" /> {showForm ? 'Cancel' : `New ${title}`}
          </Button>
        </div>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle>{editingId ? `Edit ${title}` : `New ${title}`}</CardTitle>
              <div className="inline-flex p-0.5 rounded-lg bg-muted">
                {(['B2B', 'B2C'] as Channel[]).map((ch) => (
                  <button key={ch} type="button" onClick={() => setChannel(ch)}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${channel === ch ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground'}`}>
                    {ch}
                  </button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {channel === 'B2B' && (
                  <div className="space-y-1.5">
                    <Label className="text-xs">Select B2B Customer</Label>
                    <select value={customerId} onChange={(e) => handleSelectCustomer(e.target.value)} className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs">
                      <option value="">-- Choose Customer --</option>
                      {customers.map((c) => <option key={c.id} value={c.id}>{c.name} {c.gstin ? `(${c.gstin})` : ''}</option>)}
                    </select>
                    <p className="text-[11px] text-muted-foreground leading-tight">Pick from Ledger Master — auto-fills name, GSTIN & state</p>
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label className="text-xs">Customer Name *</Label>
                  <Input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder={channel === 'B2C' ? 'Walk-in Customer' : 'Company / Contractor Name'} required={channel === 'B2B'} />
                  <p className="text-[11px] text-muted-foreground leading-tight">{channel === 'B2C' ? 'Leave blank for Walk-in Customer' : 'Auto-filled from ledger selection'}</p>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Phone</Label>
                  <Input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
                  <p className="text-[11px] text-muted-foreground leading-tight">Customer contact number</p>
                </div>
                {channel === 'B2B' && (
                  <div className="space-y-1.5">
                    <Label className="text-xs">Customer GSTIN</Label>
                    <Input value={customerGstin} onChange={(e) => setCustomerGstin(e.target.value.toUpperCase())} className="font-mono" />
                    <p className="text-[11px] text-muted-foreground leading-tight">15-digit GSTIN — required for B2B GST filing</p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t">
                {docType === 'SALES_ENQUIRY' && (<><SubField label="Enquiry Source" value={subRef} onChange={setSubRef} placeholder="Phone / Walk-in / Email" /><SubField label="Expected Closing Date" type="date" value={subExtra} onChange={setSubExtra} /></>)}
                {(docType === 'SALES_QUOTATION' || docType === 'PROFORMA_INVOICE') && (<><SubField label="Valid Until" type="date" value={subRef} onChange={setSubRef} /><SubField label="Payment Terms" value={subExtra} onChange={setSubExtra} placeholder="50% Advance / Net 15" /></>)}
                {docType === 'SALES_CHALLAN' && (<><SubField label="Vehicle / Dispatch No." value={subRef} onChange={setSubRef} placeholder="MH-12-AB-1234" /><SubField label="Transporter / LR No." value={subExtra} onChange={setSubExtra} placeholder="LR-9981" /></>)}
                {docType === 'SALES_INVOICE' && (<><SubField label="PO / Challan Ref #" value={subRef} onChange={setSubRef} placeholder="DC-0001" /><SubField label="Due Date" type="date" value={subExtra} onChange={setSubExtra} /></>)}
                {docType === 'SALES_RETURN' && (<><SubField label="Original Invoice #" value={subRef} onChange={setSubRef} placeholder="INV-0001" /><SubField label="Return Reason" value={subExtra} onChange={setSubExtra} placeholder="Damaged / Wrong Size" /></>)}
                <SubField label="Remarks" value={notes} onChange={setNotes} placeholder="Optional notes" />
              </div>

              <div className="flex items-center gap-2">
                <Checkbox id="interstate" checked={isInterState} onCheckedChange={(v) => setIsInterState(v === true)} />
                <div>
                  <Label htmlFor="interstate" className="text-sm">Inter-State Supply (IGST)</Label>
                  <p className="text-[11px] text-muted-foreground leading-tight">Check if customer is in a different state — uses IGST instead of CGST+SGST</p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Label className="text-xs font-semibold uppercase tracking-wider">Line Items</Label>
                  <span className="text-[11px] text-muted-foreground">Press F3 on Rate field for price history</span>
                </div>
                <div className="grid grid-cols-12 gap-2 text-[11px] text-muted-foreground px-1">
                  <span className="col-span-4">Item (from catalog)</span>
                  <span className="col-span-2">Quantity</span>
                  <span className="col-span-2">Rate per unit (₹)</span>
                  <span className="col-span-2">Discount %</span>
                  <span className="col-span-1 text-right">GST %</span>
                  <span className="col-span-1"></span>
                </div>
                {lines.map((line, idx) => {
                  const effectiveRate = line.rate * (1 - line.discountPercent / 100);
                  const lineProfit = line.costPrice != null ? (effectiveRate - line.costPrice) * line.quantity : null;
                  const lineMargin = line.costPrice != null && effectiveRate > 0 ? ((effectiveRate - line.costPrice) / effectiveRate) * 100 : null;
                  return (<div key={idx} className="space-y-0.5">
                  <div className="grid grid-cols-12 gap-2 items-center">
                    <select value={line.itemId} onChange={(e) => handleSelectItem(idx, e.target.value)} className="col-span-4 flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs">
                      <option value="">Select Item...</option>
                      {items.map((it) => <option key={it.id} value={it.id}>{it.sku} — {it.name}</option>)}
                    </select>
                    <Input type="number" min="0" value={line.quantity} onChange={(e) => setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, quantity: Number(e.target.value) } : l)))} placeholder="Qty" className="col-span-2 tabular-nums" />
                    <div className="col-span-2 relative">
                      <Input type="number" step="0.01" value={line.rate}
                        onChange={(e) => setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, rate: Number(e.target.value) } : l)))}
                        onKeyDown={(e) => { if (e.key === 'F3') { e.preventDefault(); openRateHistory(idx); } }}
                        placeholder="Rate ₹" className="tabular-nums"
                        title="F3 for rate history" />
                      {rateHistoryIdx === idx && (
                        <div className="absolute top-full left-0 mt-1 z-50 w-96 rounded-lg bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10">
                          <div className="p-3 border-b">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <History className="w-4 h-4 text-primary" />
                                <span className="text-sm font-semibold">Rate History — {line.itemName || 'Item'}</span>
                              </div>
                              <button type="button" onClick={() => setRateHistoryIdx(null)} className="text-xs text-muted-foreground hover:text-foreground">✕</button>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">Click a row to apply that rate & discount</p>
                          </div>
                          {rateHistoryLoading ? (
                            <div className="p-6 text-center text-sm text-muted-foreground">Loading...</div>
                          ) : rateHistory.length === 0 ? (
                            <div className="p-6 text-center text-sm text-muted-foreground">No prior transactions for this customer + item.</div>
                          ) : (
                            <div className="max-h-64 overflow-y-auto">
                              <Table>
                                <TableHeader><TableRow>
                                  <TableHead className="text-xs">Doc #</TableHead>
                                  <TableHead className="text-xs">Date</TableHead>
                                  <TableHead className="text-xs text-right">Rate</TableHead>
                                  <TableHead className="text-xs text-right">Disc%</TableHead>
                                  <TableHead className="text-xs text-right">Qty</TableHead>
                                </TableRow></TableHeader>
                                <TableBody>
                                  {rateHistory.map((h, hIdx) => (
                                    <TableRow key={hIdx} className="cursor-pointer hover:bg-primary/5" onClick={() => applyHistoricalRate(idx, h.rate, h.discountPercent)}>
                                      <TableCell className="text-xs font-mono text-primary py-1.5">{h.docNumber}</TableCell>
                                      <TableCell className="text-xs py-1.5">{new Date(h.docDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}</TableCell>
                                      <TableCell className="text-xs text-right tabular-nums font-medium py-1.5">₹{h.rate.toFixed(2)}</TableCell>
                                      <TableCell className="text-xs text-right tabular-nums py-1.5">{h.discountPercent}%</TableCell>
                                      <TableCell className="text-xs text-right tabular-nums text-muted-foreground py-1.5">{h.quantity} {h.unit}</TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    <Input type="number" step="0.01" value={line.discountPercent} onChange={(e) => setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, discountPercent: Number(e.target.value) } : l)))} placeholder="Disc %" className="col-span-2 tabular-nums" />
                    <div className="col-span-1 text-xs text-muted-foreground text-right tabular-nums">{line.gstRate}%</div>
                    <div className="col-span-1 flex items-center justify-end gap-0.5">
                      {line.lastRate && (
                        <span title={`Last rate from ${line.lastRate.voucherType.replace(/_/g, ' ')}: ₹${line.lastRate.rate} / ${line.lastRate.discountPercent}% disc`} className="text-primary">
                          <History className="w-3.5 h-3.5" />
                        </span>
                      )}
                      <Button type="button" variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-destructive" disabled={lines.length === 1} onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  {lineProfit != null && (
                    <div className="grid grid-cols-12 gap-2 px-1">
                      <div className="col-span-4" />
                      <div className="col-span-8 flex items-center gap-3 text-[11px] tabular-nums">
                        <span className="text-muted-foreground">Cost: ₹{line.costPrice!.toFixed(2)}</span>
                        <span className={lineProfit >= 0 ? 'text-emerald-600' : 'text-red-500'}>
                          Profit: ₹{lineProfit.toFixed(2)}
                        </span>
                        <span className={lineMargin != null && lineMargin >= 0 ? 'text-emerald-600' : 'text-red-500'}>
                          ({lineMargin != null ? lineMargin.toFixed(1) : '0'}% margin)
                        </span>
                      </div>
                    </div>
                  )}
                  </div>);
                })}
                <button type="button" onClick={() => setLines((prev) => [...prev, { itemId: '', itemName: '', hsnCode: '', quantity: 1, unit: 'PCS', rate: 0, discountPercent: 0, gstRate: 18 }])} className="text-sm font-medium text-primary hover:underline">
                  + Add Line Item
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between pt-4 border-t">
                <div className="text-sm text-muted-foreground space-x-4 tabular-nums">
                  <span>Taxable: ₹{totals.taxable.toFixed(2)}</span>
                  <span>{isInterState ? `IGST: ₹${totals.gst.toFixed(2)}` : `CGST: ₹${(totals.gst / 2).toFixed(2)} + SGST: ₹${(totals.gst / 2).toFixed(2)}`}</span>
                  <span className="font-semibold text-foreground text-base">Grand Total: ₹{totals.grand.toFixed(2)}</span>
                  {(() => {
                    const totalProfit = lines.reduce((sum, l) => {
                      if (l.costPrice == null) return sum;
                      const eff = l.rate * (1 - l.discountPercent / 100);
                      return sum + (eff - l.costPrice) * l.quantity;
                    }, 0);
                    const hasAnyProfit = lines.some(l => l.costPrice != null);
                    if (!hasAnyProfit) return null;
                    return (
                      <span className={`font-semibold text-base ${totalProfit >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                        Est. Profit: ₹{totalProfit.toFixed(2)}
                      </span>
                    );
                  })()}
                </div>
                <Button type="submit">{editingId ? 'Update Document' : 'Save Document'}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {showPending ? (
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-sm">Pending Report — {title}</CardTitle>
            <span className="text-xs text-muted-foreground">{pendingRows.length} pending items</span>
          </CardHeader>
          <CardContent className="p-0">
            {pendingRows.length === 0 ? (
              <div className="p-10 text-center text-sm text-muted-foreground">No pending quantities for {title}.</div>
            ) : (
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Doc #</TableHead><TableHead>Customer</TableHead><TableHead>Item</TableHead>
                  <TableHead className="text-right">Total Qty</TableHead><TableHead className="text-right">Converted</TableHead><TableHead className="text-right">Pending Qty</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {pendingRows.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-mono text-xs text-primary">{r.docNumber}</TableCell>
                      <TableCell className="font-medium">{r.customerName}</TableCell>
                      <TableCell>{r.itemName}</TableCell>
                      <TableCell className="text-right tabular-nums">{r.quantity} {r.unit}</TableCell>
                      <TableCell className="text-right tabular-nums text-muted-foreground">{r.convertedQty} {r.unit}</TableCell>
                      <TableCell className="text-right font-semibold tabular-nums text-amber-500">{r.pendingQty} {r.unit}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            {loading ? (
              <div className="p-8 text-center text-sm text-muted-foreground">Loading...</div>
            ) : docs.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <FileText className="w-8 h-8 text-muted-foreground mx-auto" />
                <div className="text-sm font-medium">No {title}s yet</div>
                <div className="text-sm text-muted-foreground">Click &ldquo;New {title}&rdquo; above to create one.</div>
              </div>
            ) : (
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Doc #</TableHead><TableHead>Channel</TableHead><TableHead>Customer</TableHead>
                  <TableHead className="text-right">Taxable (₹)</TableHead><TableHead className="text-right">GST (₹)</TableHead>
                  <TableHead className="text-right">Total (₹)</TableHead><TableHead className="text-right">Action</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {docs.map((d) => {
                    const gst = Number(d.cgstTotal) + Number(d.sgstTotal) + Number(d.igstTotal);
                    return (
                      <TableRow key={d.id}>
                        <TableCell className="font-mono text-xs text-primary font-medium">{d.docNumber}</TableCell>
                        <TableCell><Badge variant="secondary">{d.billingChannel}</Badge></TableCell>
                        <TableCell className="font-medium">{d.customerName}</TableCell>
                        <TableCell className="text-right tabular-nums">₹{d.subtotal}</TableCell>
                        <TableCell className="text-right tabular-nums text-muted-foreground">₹{gst.toFixed(2)}</TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">₹{d.grandTotal}</TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {nextVoucher && (
                              <Button variant="ghost" size="sm" className="text-primary" onClick={() => handleConvert(d)}>
                                {nextVoucher.label} <ArrowRightCircle className="w-3.5 h-3.5" />
                              </Button>
                            )}
                            <PrintDialog formType={docType} parameters={{ DocId: d.id, DocNumber: d.docNumber }} trigger={<Button variant="ghost" size="icon" className="h-8 w-8"><Printer className="w-3.5 h-3.5" /></Button>} />
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-[#25D366]" onClick={() => setWaDoc(d)}><MessageCircle className="w-3.5 h-3.5" /></Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(d)}><Pencil className="w-3.5 h-3.5" /></Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(d)}><Trash2 className="w-3.5 h-3.5" /></Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {waDoc && (
        <WhatsAppModal
          open={!!waDoc}
          onClose={() => setWaDoc(null)}
          docType={docType}
          docId={waDoc.id}
          docNumber={waDoc.docNumber}
          docDate={waDoc.docDate}
          customerName={waDoc.customerName}
          customerPhone={waDoc.customerPhone}
          grandTotal={waDoc.grandTotal}
          companyCode={companyCode}
        />
      )}
    </div>
  );
}

function SubField({ label, value, onChange, type = 'text', placeholder }: {
  label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      <Input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}
