'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileText, Plus, Trash2, ArrowRightCircle, Clock, Pencil } from 'lucide-react';

export type DocType =
  | 'SALES_ENQUIRY'
  | 'SALES_QUOTATION'
  | 'PROFORMA_INVOICE'
  | 'SALES_CHALLAN'
  | 'SALES_INVOICE'
  | 'SALES_RETURN';

type Channel = 'B2B' | 'B2C';

interface ItemOption {
  id: string;
  sku: string;
  name: string;
  hsnCode: string;
  baseUnit: string;
  sellingPrice: string;
  gstSlab: { rate: string };
}

interface CustomerOption {
  id: string;
  name: string;
  gstin: string | null;
  stateCode: string | null;
  stateName: string | null;
  phone: string | null;
}

interface SalesDocItem {
  id: string;
  itemId: string | null;
  itemName: string;
  hsnCode: string;
  quantity: string;
  convertedQty: string;
  unit: string;
  rate: string;
  discountPercent: string;
  gstRate: string;
}

interface SalesDoc {
  id: string;
  docNumber: string;
  docType: DocType;
  billingChannel: Channel;
  docDate: string;
  customerId: string | null;
  customerName: string;
  customerPhone: string | null;
  customerGstin: string | null;
  isInterState: boolean;
  subtotal: string;
  cgstTotal: string;
  sgstTotal: string;
  igstTotal: string;
  grandTotal: string;
  items: SalesDocItem[];
}

interface PendingRow {
  id: string;
  docNumber: string;
  customerName: string;
  itemName: string;
  unit: string;
  quantity: number;
  convertedQty: number;
  pendingQty: number;
}

interface LineItem {
  itemId: string;
  sourceItemId?: string;
  itemName: string;
  hsnCode: string;
  quantity: number;
  unit: string;
  rate: number;
  discountPercent: number;
  gstRate: number;
}

export interface SalesVoucherPageProps {
  docType: DocType;
  title: string;
  subtitle: string;
  nextVoucher?: {
    href: string;
    label: string;
  };
}

export function SalesVoucherPage({
  docType,
  title,
  subtitle,
  nextVoucher,
}: SalesVoucherPageProps) {
  const router = useRouter();
  const [docs, setDocs] = useState<SalesDoc[]>([]);
  const [items, setItems] = useState<ItemOption[]>([]);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [companyStateCode, setCompanyStateCode] = useState<string>('');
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

  async function loadAll() {
    setLoading(true);
    try {
      const [salesRes, itemsRes, ledgersRes, compRes, pendingRes] = await Promise.all([
        fetch(`/api/sales?docType=${docType}`),
        fetch('/api/items'),
        fetch('/api/ledgers?type=CUSTOMER'),
        fetch('/api/companies'),
        fetch(`/api/sales/pending?docType=${docType}`),
      ]);
      if (salesRes.ok) setDocs(await salesRes.json());
      if (itemsRes.ok) setItems(await itemsRes.json());
      if (ledgersRes.ok) setCustomers(await ledgersRes.json());
      if (pendingRes.ok) setPendingRows(await pendingRes.json());
      if (compRes.ok) {
        const comps = await compRes.json();
        if (comps.length > 0) setCompanyStateCode(comps[0].stateCode || '');
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
    // Check if we arrived from a "Convert ->" action
    const raw = sessionStorage.getItem('erp_convert_draft');
    if (raw) {
      try {
        const draft = JSON.parse(raw);
        if (draft.targetDocType === docType) {
          sessionStorage.removeItem('erp_convert_draft');
          setChannel(draft.channel || 'B2B');
          setCustomerId(draft.customerId || '');
          setCustomerName(draft.customerName || '');
          setCustomerPhone(draft.customerPhone || '');
          setCustomerGstin(draft.customerGstin || '');
          setIsInterState(Boolean(draft.isInterState));
          setSourceDocId(draft.sourceDocId || null);
          setSubRef(draft.subRef || '');
          setLines(draft.lines || []);
          setShowForm(true);
        }
      } catch {
        sessionStorage.removeItem('erp_convert_draft');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docType]);

  function handleSelectCustomer(id: string) {
    setCustomerId(id);
    const c = customers.find((x) => x.id === id);
    if (c) {
      setCustomerName(c.name);
      setCustomerPhone(c.phone || '');
      setCustomerGstin(c.gstin || '');
      if (companyStateCode && c.stateCode) {
        setIsInterState(companyStateCode !== c.stateCode);
      }
    }
  }

  function handleSelectItem(idx: number, id: string) {
    const item = items.find((x) => x.id === id);
    if (!item) return;
    setLines((prev) =>
      prev.map((line, i) =>
        i === idx
          ? {
              ...line,
              itemId: item.id,
              itemName: item.name,
              hsnCode: item.hsnCode,
              unit: item.baseUnit,
              rate: Number(item.sellingPrice) || 0,
              gstRate: Number(item.gstSlab.rate) || 0,
            }
          : line
      )
    );
  }

  const totals = lines.reduce(
    (acc, l) => {
      const taxable = l.quantity * l.rate * (1 - l.discountPercent / 100);
      const gst = (taxable * l.gstRate) / 100;
      acc.taxable += taxable;
      acc.gst += gst;
      acc.grand += taxable + gst;
      return acc;
    },
    { taxable: 0, gst: 0, grand: 0 }
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const url = editingId ? `/api/sales/${editingId}` : '/api/sales';
    const method = editingId ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        docType,
        billingChannel: channel,
        customerId: channel === 'B2B' ? customerId || null : null,
        customerName: customerName || (channel === 'B2C' ? 'Walk-in Customer' : ''),
        customerPhone,
        customerGstin: channel === 'B2B' ? customerGstin : '',
        isInterState,
        notes: [subRef && `Ref: ${subRef}`, subExtra && `Info: ${subExtra}`, notes]
          .filter(Boolean)
          .join(' | '),
        sourceDocId,
        items: lines.filter((l) => l.quantity > 0),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Failed to save document');
      return;
    }
    setShowForm(false);
    setEditingId(null);
    setSourceDocId(null);
    setCustomerId('');
    setCustomerName('');
    setCustomerPhone('');
    setCustomerGstin('');
    setLines([
      { itemId: '', itemName: '', hsnCode: '', quantity: 1, unit: 'PCS', rate: 0, discountPercent: 0, gstRate: 18 },
    ]);
    await loadAll();
  }

  function handleEdit(doc: SalesDoc) {
    setEditingId(doc.id);
    setSourceDocId(null);
    setChannel(doc.billingChannel);
    setCustomerId(doc.customerId || '');
    setCustomerName(doc.customerName);
    setCustomerPhone(doc.customerPhone || '');
    setCustomerGstin(doc.customerGstin || '');
    setIsInterState(doc.isInterState);
    setLines(
      (doc.items || []).map((it) => ({
        itemId: it.itemId || '',
        itemName: it.itemName,
        hsnCode: it.hsnCode,
        quantity: Number(it.quantity),
        unit: it.unit,
        rate: Number(it.rate),
        discountPercent: Number(it.discountPercent),
        gstRate: Number(it.gstRate),
      }))
    );
    setShowPending(false);
    setShowForm(true);
  }

  async function handleDelete(doc: SalesDoc) {
    if (!confirm(`Delete ${doc.docNumber}?`)) return;
    const res = await fetch(`/api/sales/${doc.id}`, { method: 'DELETE' });
    if (res.ok) {
      await loadAll();
    }
  }

  function handleConvert(doc: SalesDoc) {
    if (!nextVoucher) return;
    const remainingLines: LineItem[] = (doc.items || [])
      .map((it) => {
        const rem = Number(it.quantity) - Number(it.convertedQty || 0);
        return {
          itemId: it.itemId || '',
          sourceItemId: it.id,
          itemName: it.itemName,
          hsnCode: it.hsnCode,
          quantity: rem > 0 ? rem : 0,
          unit: it.unit,
          rate: Number(it.rate),
          discountPercent: Number(it.discountPercent),
          gstRate: Number(it.gstRate),
        };
      })
      .filter((l) => l.quantity > 0);

    if (remainingLines.length === 0) {
      setError(`All quantities in ${doc.docNumber} are already converted.`);
      return;
    }

    const targetMap: Record<DocType, DocType | undefined> = {
      SALES_ENQUIRY: 'SALES_QUOTATION',
      SALES_QUOTATION: 'PROFORMA_INVOICE',
      PROFORMA_INVOICE: 'SALES_CHALLAN',
      SALES_CHALLAN: 'SALES_INVOICE',
      SALES_INVOICE: undefined,
      SALES_RETURN: undefined,
    };

    sessionStorage.setItem(
      'erp_convert_draft',
      JSON.stringify({
        targetDocType: targetMap[docType],
        channel: doc.billingChannel,
        customerId: doc.customerId || '',
        customerName: doc.customerName,
        customerPhone: doc.customerPhone || '',
        customerGstin: doc.customerGstin || '',
        isInterState: doc.isInterState,
        sourceDocId: doc.id,
        subRef: doc.docNumber,
        lines: remainingLines,
      })
    );
    router.push(nextVoucher.href);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight text-[#1D1D1F]">{title}</h1>
          <p className="text-[13.5px] text-[#86868B] mt-0.5">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowPending(!showPending)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-[13px] font-medium transition-colors ${
              showPending
                ? 'bg-[#1D1D1F] text-white border-[#1D1D1F]'
                : 'bg-white border-black/[0.12] text-[#1D1D1F] hover:bg-[#F5F5F7]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Pending Report ({pendingRows.length})</span>
          </button>
          <button
            onClick={() => {
              setEditingId(null);
              setSourceDocId(null);
              setShowForm(!showForm);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#007AFF] text-white text-[13.5px] font-medium hover:bg-[#0066D6] transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>{showForm ? 'Cancel' : `New ${title}`}</span>
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white border border-black/[0.08] p-6 shadow-xs space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[16px] font-semibold text-[#1D1D1F]">
              {editingId ? `Edit ${title}` : `New ${title}`}
            </h2>
            <div className="inline-flex p-0.5 rounded-lg bg-black/[0.06]">
              {(['B2B', 'B2C'] as Channel[]).map((ch) => (
                <button
                  type="button"
                  key={ch}
                  onClick={() => setChannel(ch)}
                  className={`px-3 py-1 rounded-md text-[12px] font-medium ${
                    channel === ch ? 'bg-white text-[#1D1D1F] shadow-2xs' : 'text-[#86868B]'
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[#FF3B30]/10 text-[#D70015] text-[13px]">{error}</div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {channel === 'B2B' && (
              <label className="block space-y-1">
                <span className="text-[12px] font-medium text-[#86868B]">Select B2B Customer</span>
                <select
                  value={customerId}
                  onChange={(e) => handleSelectCustomer(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[13.5px]"
                >
                  <option value="">-- Choose Customer --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.gstin ? `(${c.gstin})` : ''}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="block space-y-1">
              <span className="text-[12px] font-medium text-[#86868B]">Customer Name *</span>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder={channel === 'B2C' ? 'Walk-in Customer' : 'Company / Contractor Name'}
                required={channel === 'B2B'}
                className="w-full px-3 py-2 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[13.5px]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[12px] font-medium text-[#86868B]">Phone</span>
              <input
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[13.5px]"
              />
            </label>

            {channel === 'B2B' && (
              <label className="block space-y-1">
                <span className="text-[12px] font-medium text-[#86868B]">Customer GSTIN</span>
                <input
                  type="text"
                  value={customerGstin}
                  onChange={(e) => setCustomerGstin(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[13.5px] font-mono"
                />
              </label>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-black/[0.06]">
            {docType === 'SALES_ENQUIRY' && (
              <>
                <SubInput label="Enquiry Source" value={subRef} onChange={setSubRef} placeholder="Phone / Walk-in / Email" />
                <SubInput label="Expected Closing Date" type="date" value={subExtra} onChange={setSubExtra} />
              </>
            )}
            {(docType === 'SALES_QUOTATION' || docType === 'PROFORMA_INVOICE') && (
              <>
                <SubInput label="Valid Until" type="date" value={subRef} onChange={setSubRef} />
                <SubInput label="Payment Terms" value={subExtra} onChange={setSubExtra} placeholder="50% Advance / Net 15" />
              </>
            )}
            {docType === 'SALES_CHALLAN' && (
              <>
                <SubInput label="Vehicle / Dispatch No." value={subRef} onChange={setSubRef} placeholder="MH-12-AB-1234" />
                <SubInput label="Transporter / LR No." value={subExtra} onChange={setSubExtra} placeholder="LR-9981" />
              </>
            )}
            {docType === 'SALES_INVOICE' && (
              <>
                <SubInput label="PO / Challan Ref #" value={subRef} onChange={setSubRef} placeholder="DC-0001" />
                <SubInput label="Due Date" type="date" value={subExtra} onChange={setSubExtra} />
              </>
            )}
            {docType === 'SALES_RETURN' && (
              <>
                <SubInput label="Original Invoice #" value={subRef} onChange={setSubRef} placeholder="INV-0001" />
                <SubInput label="Return Reason" value={subExtra} onChange={setSubExtra} placeholder="Damaged / Wrong Size" />
              </>
            )}
            <SubInput label="Remarks" value={notes} onChange={setNotes} placeholder="Optional notes" />
          </div>

          <label className="inline-flex items-center gap-2 text-[13px] text-[#1D1D1F]">
            <input
              type="checkbox"
              checked={isInterState}
              onChange={(e) => setIsInterState(e.target.checked)}
              className="rounded border-black/20"
            />
            Inter-State Supply (IGST) — uncheck for Intra-State (CGST + SGST)
          </label>

          <div className="space-y-2">
            <div className="text-[12px] font-semibold uppercase tracking-wider text-[#86868B]">
              Line Items
            </div>
            {lines.map((line, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <select
                  value={line.itemId}
                  onChange={(e) => handleSelectItem(idx, e.target.value)}
                  className="col-span-4 px-2.5 py-2 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[13px]"
                >
                  <option value="">Select Item...</option>
                  {items.map((it) => (
                    <option key={it.id} value={it.id}>
                      {it.sku} — {it.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="0"
                  value={line.quantity}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((l, i) => (i === idx ? { ...l, quantity: Number(e.target.value) } : l))
                    )
                  }
                  placeholder="Qty"
                  className="col-span-2 px-2.5 py-2 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[13px] tabular-nums"
                />
                <input
                  type="number"
                  step="0.01"
                  value={line.rate}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((l, i) => (i === idx ? { ...l, rate: Number(e.target.value) } : l))
                    )
                  }
                  placeholder="Rate ₹"
                  className="col-span-2 px-2.5 py-2 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[13px] tabular-nums"
                />
                <input
                  type="number"
                  step="0.01"
                  value={line.discountPercent}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((l, i) =>
                        i === idx ? { ...l, discountPercent: Number(e.target.value) } : l
                      )
                    )
                  }
                  placeholder="Disc %"
                  className="col-span-2 px-2.5 py-2 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[13px] tabular-nums"
                />
                <div className="col-span-1 text-[12.5px] text-[#86868B] text-right tabular-nums">
                  {line.gstRate}%
                </div>
                <button
                  type="button"
                  onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                  disabled={lines.length === 1}
                  className="col-span-1 p-2 text-[#86868B] hover:text-[#FF3B30] disabled:opacity-30"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setLines((prev) => [
                  ...prev,
                  { itemId: '', itemName: '', hsnCode: '', quantity: 1, unit: 'PCS', rate: 0, discountPercent: 0, gstRate: 18 },
                ])
              }
              className="text-[13px] font-medium text-[#007AFF] hover:underline"
            >
              + Add Line Item
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between pt-4 border-t border-black/[0.06]">
            <div className="text-[13px] text-[#86868B] space-x-4 tabular-nums">
              <span>Taxable: ₹{totals.taxable.toFixed(2)}</span>
              <span>
                {isInterState
                  ? `IGST: ₹${totals.gst.toFixed(2)}`
                  : `CGST: ₹${(totals.gst / 2).toFixed(2)} + SGST: ₹${(totals.gst / 2).toFixed(2)}`}
              </span>
              <span className="font-semibold text-[#1D1D1F] text-[15px]">
                Grand Total: ₹{totals.grand.toFixed(2)}
              </span>
            </div>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#007AFF] text-white text-[13.5px] font-medium hover:bg-[#0066D6]"
            >
              {editingId ? 'Update Document' : 'Save Document'}
            </button>
          </div>
        </form>
      )}

      {showPending ? (
        <div className="rounded-2xl bg-white border border-black/[0.08] overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 border-b border-black/[0.06] bg-[#F5F5F7]/60 flex items-center justify-between">
            <span className="text-[13.5px] font-semibold text-[#1D1D1F]">
              Pending Report — {title}
            </span>
            <span className="text-[12px] text-[#86868B]">{pendingRows.length} pending items</span>
          </div>
          {pendingRows.length === 0 ? (
            <div className="p-10 text-center text-[13.5px] text-[#86868B]">
              No pending quantities for {title}.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-black/[0.06] bg-[#F5F5F7]/40 text-[11.5px] font-semibold uppercase tracking-wider text-[#86868B]">
                  <th className="py-3 px-4">Doc #</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Item</th>
                  <th className="py-3 px-4 text-right">Total Qty</th>
                  <th className="py-3 px-4 text-right">Converted</th>
                  <th className="py-3 px-4 text-right">Pending Qty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] text-[13.5px]">
                {pendingRows.map((r) => (
                  <tr key={r.id} className="hover:bg-[#F5F5F7]/40">
                    <td className="py-3 px-4 font-mono text-[12.5px] text-[#007AFF]">{r.docNumber}</td>
                    <td className="py-3 px-4 font-medium text-[#1D1D1F]">{r.customerName}</td>
                    <td className="py-3 px-4 text-[#1D1D1F]">{r.itemName}</td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      {r.quantity} {r.unit}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-[#86868B]">
                      {r.convertedQty} {r.unit}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums text-[#FF9500]">
                      {r.pendingQty} {r.unit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-black/[0.08] overflow-hidden shadow-xs">
          {loading ? (
            <div className="p-8 text-center text-[13.5px] text-[#86868B]">Loading...</div>
          ) : docs.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <FileText className="w-8 h-8 text-[#86868B] mx-auto" />
              <div className="text-[14px] font-medium text-[#1D1D1F]">No {title}s yet</div>
              <div className="text-[13px] text-[#86868B]">
                Click &ldquo;New {title}&rdquo; above to create one.
              </div>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-black/[0.06] bg-[#F5F5F7]/60 text-[11.5px] font-semibold uppercase tracking-wider text-[#86868B]">
                  <th className="py-3 px-4">Doc #</th>
                  <th className="py-3 px-4">Channel</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4 text-right">Taxable (₹)</th>
                  <th className="py-3 px-4 text-right">GST (₹)</th>
                  <th className="py-3 px-4 text-right">Total (₹)</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] text-[13.5px]">
                {docs.map((d) => {
                  const gst = Number(d.cgstTotal) + Number(d.sgstTotal) + Number(d.igstTotal);
                  return (
                    <tr key={d.id} className="hover:bg-[#F5F5F7]/40">
                      <td className="py-3 px-4 font-mono text-[12.5px] text-[#007AFF] font-medium">
                        {d.docNumber}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-md bg-black/[0.06] text-[11.5px] font-medium">
                          {d.billingChannel}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-medium text-[#1D1D1F]">{d.customerName}</td>
                      <td className="py-3 px-4 text-right tabular-nums">₹{d.subtotal}</td>
                      <td className="py-3 px-4 text-right tabular-nums text-[#86868B]">
                        ₹{gst.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold tabular-nums">
                        ₹{d.grandTotal}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {nextVoucher && (
                            <button
                              onClick={() => handleConvert(d)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#007AFF]/10 text-[#007AFF] text-[12px] font-medium hover:bg-[#007AFF]/20 transition-colors"
                            >
                              <span>{nextVoucher.label}</span>
                              <ArrowRightCircle className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => handleEdit(d)}
                            title="Edit voucher"
                            className="p-1.5 rounded-lg text-[#86868B] hover:text-[#007AFF] hover:bg-black/[0.05] transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(d)}
                            title="Delete voucher"
                            className="p-1.5 rounded-lg text-[#86868B] hover:text-[#FF3B30] hover:bg-[#FF3B30]/10 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

function SubInput({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-[12px] font-medium text-[#86868B]">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[13.5px]"
      />
    </label>
  );
}
