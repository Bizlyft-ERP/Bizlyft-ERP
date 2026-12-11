'use client';

import { useEffect, useState } from 'react';
import { Package, Plus, Percent, Pencil, Trash2 } from 'lucide-react';

interface GstSlab {
  id: string;
  name: string;
  rate: string;
  cgstRate: string;
  sgstRate: string;
  igstRate: string;
}

interface Item {
  id: string;
  sku: string;
  name: string;
  category: string;
  brand: string | null;
  hsnCode: string;
  baseUnit: string;
  purchasePrice: string;
  sellingPrice: string;
  minStockLevel: number;
  gstSlab: GstSlab;
}

export default function ItemMasterPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [slabs, setSlabs] = useState<GstSlab[]>([]);
  const [loading, setLoading] = useState(true);
  const [showItemForm, setShowItemForm] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [showSlabForm, setShowSlabForm] = useState(false);
  const [error, setError] = useState('');

  const [slabRate, setSlabRate] = useState('18');
  const [itemForm, setItemForm] = useState({
    sku: '',
    barcode: '',
    name: '',
    category: 'Power Tools',
    brand: '',
    hsnCode: '',
    gstSlabId: '',
    baseUnit: 'PCS',
    purchaseUnit: '',
    conversionFactor: '1',
    purchasePrice: '',
    sellingPrice: '',
    mrp: '',
    minStockLevel: '5',
  });

  async function loadData() {
    setLoading(true);
    try {
      const [itemsRes, slabsRes] = await Promise.all([
        fetch('/api/items'),
        fetch('/api/gst-slabs'),
      ]);
      if (itemsRes.ok) setItems(await itemsRes.json());
      if (slabsRes.ok) {
        const s = await slabsRes.json();
        setSlabs(s);
        if (s.length > 0 && !itemForm.gstSlabId) {
          setItemForm((prev) => ({ ...prev, gstSlabId: s[0].id }));
        }
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreateSlab(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/gst-slabs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rate: Number(slabRate) }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Failed to create GST slab');
      return;
    }
    setShowSlabForm(false);
    await loadData();
  }

  async function handleCreateItem(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const url = editingItemId ? `/api/items/${editingItemId}` : '/api/items';
    const method = editingItemId ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(itemForm),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Failed to save item');
      return;
    }
    setShowItemForm(false);
    setEditingItemId(null);
    setItemForm({
      sku: '',
      barcode: '',
      name: '',
      category: 'Power Tools',
      brand: '',
      hsnCode: '',
      gstSlabId: slabs[0]?.id || '',
      baseUnit: 'PCS',
      purchaseUnit: '',
      conversionFactor: '1',
      purchasePrice: '',
      sellingPrice: '',
      mrp: '',
      minStockLevel: '5',
    });
    await loadData();
  }

  function handleEditItem(item: Item) {
    setEditingItemId(item.id);
    setItemForm({
      sku: item.sku,
      barcode: '',
      name: item.name,
      category: item.category,
      brand: item.brand || '',
      hsnCode: item.hsnCode,
      gstSlabId: item.gstSlab.id,
      baseUnit: item.baseUnit,
      purchaseUnit: '',
      conversionFactor: '1',
      purchasePrice: item.purchasePrice,
      sellingPrice: item.sellingPrice,
      mrp: '',
      minStockLevel: String(item.minStockLevel),
    });
    setShowItemForm(true);
  }

  async function handleDeleteItem(item: Item) {
    if (!confirm(`Delete item ${item.name} (${item.sku})?`)) return;
    const res = await fetch(`/api/items/${item.id}`, { method: 'DELETE' });
    if (res.ok) await loadData();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight text-[#1D1D1F]">
            Item Master &amp; GST Slabs
          </h1>
          <p className="text-[13.5px] text-[#86868B] mt-0.5">
            Hardware &amp; tools catalog with HSN codes, GST tax %, and unit conversions.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowSlabForm(!showSlabForm)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-black/[0.12] text-[#1D1D1F] text-[13px] font-medium hover:bg-[#F5F5F7] transition-colors"
          >
            <Percent className="w-3.5 h-3.5 text-[#86868B]" />
            <span>Add GST Slab</span>
          </button>
          <button
            onClick={() => {
              setEditingItemId(null);
              setShowItemForm(!showItemForm);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#007AFF] text-white text-[13.5px] font-medium hover:bg-[#0066D6] transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>{showItemForm ? 'Cancel' : 'Add Item'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-[#FF3B30]/10 text-[#D70015] text-[13px]">{error}</div>
      )}

      {/* GST Slabs Strip */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[12px] font-semibold uppercase tracking-wider text-[#86868B] mr-1">
          GST Slabs:
        </span>
        {slabs.length === 0 ? (
          <span className="text-[12.5px] text-[#86868B]">None yet — add 5%, 12%, 18%, or 28%.</span>
        ) : (
          slabs.map((s) => (
            <span
              key={s.id}
              className="px-3 py-1 rounded-full bg-white border border-black/[0.08] text-[12px] font-medium text-[#1D1D1F] shadow-2xs"
            >
              {s.name} (CGST {s.cgstRate}% + SGST {s.sgstRate}%)
            </span>
          ))
        )}
      </div>

      {showSlabForm && (
        <form
          onSubmit={handleCreateSlab}
          className="rounded-2xl bg-white border border-black/[0.08] p-5 shadow-xs flex flex-wrap items-end gap-4"
        >
          <label className="space-y-1">
            <span className="text-[12px] font-medium text-[#86868B]">GST Rate (%) *</span>
            <input
              type="number"
              step="0.01"
              value={slabRate}
              onChange={(e) => setSlabRate(e.target.value)}
              className="w-40 px-3 py-2 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[13.5px]"
              required
            />
          </label>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#007AFF] text-white text-[13px] font-medium hover:bg-[#0066D6]"
          >
            Save GST Slab
          </button>
        </form>
      )}

      {showItemForm && (
        <form
          onSubmit={handleCreateItem}
          className="rounded-2xl bg-white border border-black/[0.08] p-6 shadow-xs space-y-5"
        >
          <h2 className="text-[16px] font-semibold text-[#1D1D1F]">
            {editingItemId ? 'Edit Hardware / Tool Item' : 'New Hardware / Tool Item'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Field label="SKU *" value={itemForm.sku} onChange={(v) => setItemForm({ ...itemForm, sku: v })} placeholder="BOSCH-GSB-501" required />
            <Field label="Item Name *" value={itemForm.name} onChange={(v) => setItemForm({ ...itemForm, name: v })} placeholder="Bosch Impact Drill 500W" required />
            <Field label="Category *" value={itemForm.category} onChange={(v) => setItemForm({ ...itemForm, category: v })} required />
            <Field label="Brand" value={itemForm.brand} onChange={(v) => setItemForm({ ...itemForm, brand: v })} placeholder="Bosch / Makita / Stanley" />
            <Field label="HSN Code *" value={itemForm.hsnCode} onChange={(v) => setItemForm({ ...itemForm, hsnCode: v })} placeholder="8467" required />
            <label className="block space-y-1">
              <span className="text-[12px] font-medium text-[#86868B]">GST Slab *</span>
              <select
                value={itemForm.gstSlabId}
                onChange={(e) => setItemForm({ ...itemForm, gstSlabId: e.target.value })}
                required
                className="w-full px-3 py-2 rounded-xl border border-black/[0.12] bg-[#FBFBFD] text-[13.5px]"
              >
                <option value="">Select GST %</option>
                {slabs.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <Field label="Base Unit *" value={itemForm.baseUnit} onChange={(v) => setItemForm({ ...itemForm, baseUnit: v })} placeholder="PCS / BOX / KG" required />
            <Field label="Purchase Price (₹) *" type="number" value={itemForm.purchasePrice} onChange={(v) => setItemForm({ ...itemForm, purchasePrice: v })} required />
            <Field label="Selling Price (₹) *" type="number" value={itemForm.sellingPrice} onChange={(v) => setItemForm({ ...itemForm, sellingPrice: v })} required />
            <Field label="MRP (₹)" type="number" value={itemForm.mrp} onChange={(v) => setItemForm({ ...itemForm, mrp: v })} />
            <Field label="Min Stock Alert" type="number" value={itemForm.minStockLevel} onChange={(v) => setItemForm({ ...itemForm, minStockLevel: v })} />
            <Field label="Barcode" value={itemForm.barcode} onChange={(v) => setItemForm({ ...itemForm, barcode: v })} />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#007AFF] text-white text-[13.5px] font-medium hover:bg-[#0066D6]"
            >
              Save Item
            </button>
          </div>
        </form>
      )}

      <div className="rounded-2xl bg-white border border-black/[0.08] overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-[13.5px] text-[#86868B]">Loading items...</div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Package className="w-8 h-8 text-[#86868B] mx-auto" />
            <div className="text-[14px] font-medium text-[#1D1D1F]">No items in catalog</div>
            <div className="text-[13px] text-[#86868B]">
              Add a GST slab first, then create your hardware &amp; tool SKUs.
            </div>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-black/[0.06] bg-[#F5F5F7]/60 text-[11.5px] font-semibold uppercase tracking-wider text-[#86868B]">
                <th className="py-3 px-4">SKU</th>
                <th className="py-3 px-4">Item Name</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">HSN</th>
                <th className="py-3 px-4">GST %</th>
                <th className="py-3 px-4 text-right">Purchase (₹)</th>
                <th className="py-3 px-4 text-right">Selling (₹)</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] text-[13.5px]">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-[#F5F5F7]/40">
                  <td className="py-3 px-4 font-mono text-[12.5px] text-[#86868B]">{item.sku}</td>
                  <td className="py-3 px-4 font-medium text-[#1D1D1F]">
                    {item.name}
                    {item.brand && (
                      <span className="ml-2 text-[12px] text-[#86868B]">({item.brand})</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-[#86868B]">{item.category}</td>
                  <td className="py-3 px-4 font-mono text-[12.5px]">{item.hsnCode}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-md bg-[#007AFF]/10 text-[#007AFF] text-[12px] font-medium">
                      {item.gstSlab.rate}%
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums">₹{item.purchasePrice}</td>
                  <td className="py-3 px-4 text-right font-medium tabular-nums">₹{item.sellingPrice}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => handleEditItem(item)}
                        title="Edit item"
                        className="p-1.5 rounded-lg text-[#86868B] hover:text-[#007AFF] hover:bg-black/[0.05] transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteItem(item)}
                        title="Delete item"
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
