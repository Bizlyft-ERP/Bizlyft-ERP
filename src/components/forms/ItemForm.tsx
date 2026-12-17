'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FormField } from '@/components/ui/form-field';

interface GstSlab {
  id: string; name: string; rate: string; cgstRate: string; sgstRate: string; igstRate: string;
}

interface ItemFormProps {
  slabs: GstSlab[];
  editingId: string | null;
  initialValues?: {
    sku: string; barcode: string; name: string; category: string; brand: string; hsnCode: string;
    gstSlabId: string; baseUnit: string; purchaseUnit: string; conversionFactor: string;
    purchasePrice: string; sellingPrice: string; mrp: string; minStockLevel: string; maxStockLevel: string;
  };
  onSaved: () => void;
  onCancel: () => void;
}

const DEFAULT_VALUES = {
  sku: '', barcode: '', name: '', category: 'Power Tools', brand: '', hsnCode: '',
  gstSlabId: '', baseUnit: 'PCS', purchaseUnit: '', conversionFactor: '1',
  purchasePrice: '', sellingPrice: '', mrp: '', minStockLevel: '5', maxStockLevel: '0',
};

export function ItemForm({ slabs, editingId, initialValues, onSaved, onCancel }: ItemFormProps) {
  const [error, setError] = useState('');
  const [form, setForm] = useState(initialValues || { ...DEFAULT_VALUES, gstSlabId: slabs[0]?.id || '' });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const url = editingId ? `/api/items/${editingId}` : '/api/items';
    const method = editingId ? 'PATCH' : 'POST';
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    const data = await res.json();
    if (!res.ok) { setError(data.error || 'Failed to save item'); toast.error(data.error || 'Failed to save item'); return; }
    toast.success(editingId ? 'Item updated' : 'Item created');
    onSaved();
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>{editingId ? 'Edit Hardware / Tool Item' : 'New Hardware / Tool Item'}</CardTitle>
          <Button variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <FormField label="SKU *" value={form.sku} onChange={(v) => setForm({ ...form, sku: v })}
              placeholder="BOSCH-GSB-501" hint="Unique stock-keeping unit code for this item" required />
            <FormField label="Item Name *" value={form.name} onChange={(v) => setForm({ ...form, name: v })}
              placeholder="Bosch Impact Drill 500W" hint="Descriptive name shown on invoices" required />
            <FormField label="Category *" value={form.category} onChange={(v) => setForm({ ...form, category: v })}
              hint="e.g. Power Tools, Hand Tools, Fasteners, Safety" required />
            <FormField label="Brand" value={form.brand} onChange={(v) => setForm({ ...form, brand: v })}
              placeholder="Bosch / Makita / Stanley" hint="Manufacturer or brand name" />
            <FormField label="HSN Code *" value={form.hsnCode} onChange={(v) => setForm({ ...form, hsnCode: v })}
              placeholder="8467" hint="Harmonized System of Nomenclature code for GST" required />
            <div className="space-y-1.5">
              <Label className="text-xs">GST Slab *</Label>
              <select value={form.gstSlabId} onChange={(e) => setForm({ ...form, gstSlabId: e.target.value })} required
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs">
                <option value="">Select GST %</option>
                {slabs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <p className="text-[11px] text-muted-foreground leading-tight">Tax rate applied to this item on all vouchers</p>
            </div>
            <FormField label="Base Unit *" value={form.baseUnit} onChange={(v) => setForm({ ...form, baseUnit: v })}
              placeholder="PCS / BOX / KG" hint="Unit of measurement for stock and billing" required />
            <FormField label="Purchase Price (₹) *" type="number" value={form.purchasePrice} onChange={(v) => setForm({ ...form, purchasePrice: v })}
              hint="Default cost price used in purchase vouchers" required />
            <FormField label="Selling Price (₹) *" type="number" value={form.sellingPrice} onChange={(v) => setForm({ ...form, sellingPrice: v })}
              hint="Default selling price used in sales vouchers" required />
            <FormField label="MRP (₹)" type="number" value={form.mrp} onChange={(v) => setForm({ ...form, mrp: v })}
              hint="Maximum retail price (for reference only)" />
            <FormField label="Min Stock Alert" type="number" value={form.minStockLevel} onChange={(v) => setForm({ ...form, minStockLevel: v })}
              hint="Alert when stock falls below this level" step="1" />
            <FormField label="Max Stock Alert" type="number" value={form.maxStockLevel} onChange={(v) => setForm({ ...form, maxStockLevel: v })}
              hint="Alert when stock exceeds this level (0 = no max limit)" step="1" />
            <FormField label="Barcode" value={form.barcode} onChange={(v) => setForm({ ...form, barcode: v })}
              hint="EAN / UPC barcode for scanning" />
            <div className="space-y-1.5">
              <Label className="text-xs">Costing Method Override</Label>
              <select value={(form as Record<string, string>).costingMethod || ''} onChange={(e) => setForm({ ...form, costingMethod: e.target.value } as typeof form)}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs">
                <option value="">Use Company Default</option>
                <option value="LAST_PURCHASE">Last Purchase Price</option>
                <option value="AVERAGE">Weighted Average</option>
                <option value="FIFO">FIFO (First In, First Out)</option>
              </select>
              <p className="text-[11px] text-muted-foreground leading-tight">Override company-level costing method for this item only</p>
            </div>
          </div>
          <div className="flex justify-end"><Button type="submit">Save Item</Button></div>
        </form>
      </CardContent>
    </Card>
  );
}

interface GstSlabFormProps {
  onSaved: () => void;
  onCancel: () => void;
}

export function GstSlabForm({ onSaved, onCancel }: GstSlabFormProps) {
  const [slabRate, setSlabRate] = useState('18');
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/gst-slabs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rate: Number(slabRate) }) });
    const data = await res.json();
    if (!res.ok) { setError(data.error || 'Failed to create GST slab'); toast.error(data.error || 'Failed to create GST slab'); return; }
    toast.success('GST slab created');
    onSaved();
  }

  return (
    <Card>
      <CardContent className="p-5">
        {error && <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm mb-4">{error}</div>}
        <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-4">
          <FormField label="GST Rate (%) *" type="number" value={slabRate} onChange={setSlabRate}
            hint="Total GST % (auto-splits into CGST + SGST)" step="0.01" inputClassName="w-40" required />
          <Button type="submit">Save GST Slab</Button>
          <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        </form>
      </CardContent>
    </Card>
  );
}
