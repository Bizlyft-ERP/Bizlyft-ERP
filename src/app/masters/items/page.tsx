'use client';

import { useEffect, useState } from 'react';
import { Package, Plus, Percent, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';

interface GstSlab {
  id: string; name: string; rate: string; cgstRate: string; sgstRate: string; igstRate: string;
}

interface Item {
  id: string; sku: string; name: string; category: string; brand: string | null;
  hsnCode: string; baseUnit: string; purchasePrice: string; sellingPrice: string;
  minStockLevel: number; gstSlab: GstSlab;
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
    sku: '', barcode: '', name: '', category: 'Power Tools', brand: '', hsnCode: '',
    gstSlabId: '', baseUnit: 'PCS', purchaseUnit: '', conversionFactor: '1',
    purchasePrice: '', sellingPrice: '', mrp: '', minStockLevel: '5',
  });

  async function loadData() {
    setLoading(true);
    try {
      const [itemsRes, slabsRes] = await Promise.all([fetch('/api/items'), fetch('/api/gst-slabs')]);
      if (itemsRes.ok) setItems(await itemsRes.json());
      if (slabsRes.ok) {
        const s = await slabsRes.json();
        setSlabs(s);
        if (s.length > 0 && !itemForm.gstSlabId) setItemForm((prev) => ({ ...prev, gstSlabId: s[0].id }));
      }
    } finally { setLoading(false); }
  }

  useEffect(() => { loadData(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  async function handleCreateSlab(e: React.FormEvent) {
    e.preventDefault(); setError('');
    const res = await fetch('/api/gst-slabs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rate: Number(slabRate) }) });
    const data = await res.json();
    if (!res.ok) { setError(data.error || 'Failed to create GST slab'); return; }
    setShowSlabForm(false); await loadData();
  }

  async function handleCreateItem(e: React.FormEvent) {
    e.preventDefault(); setError('');
    const url = editingItemId ? `/api/items/${editingItemId}` : '/api/items';
    const method = editingItemId ? 'PATCH' : 'POST';
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(itemForm) });
    const data = await res.json();
    if (!res.ok) { setError(data.error || 'Failed to save item'); return; }
    setShowItemForm(false); setEditingItemId(null);
    setItemForm({ sku: '', barcode: '', name: '', category: 'Power Tools', brand: '', hsnCode: '', gstSlabId: slabs[0]?.id || '', baseUnit: 'PCS', purchaseUnit: '', conversionFactor: '1', purchasePrice: '', sellingPrice: '', mrp: '', minStockLevel: '5' });
    await loadData();
  }

  function handleEditItem(item: Item) {
    setEditingItemId(item.id);
    setItemForm({ sku: item.sku, barcode: '', name: item.name, category: item.category, brand: item.brand || '', hsnCode: item.hsnCode, gstSlabId: item.gstSlab.id, baseUnit: item.baseUnit, purchaseUnit: '', conversionFactor: '1', purchasePrice: item.purchasePrice, sellingPrice: item.sellingPrice, mrp: '', minStockLevel: String(item.minStockLevel) });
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
          <h1 className="text-2xl font-semibold tracking-tight">Item Master &amp; GST Slabs</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Hardware &amp; tools catalog with HSN codes, GST tax %, and unit conversions.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="outline" onClick={() => setShowSlabForm(!showSlabForm)}>
            <Percent className="w-3.5 h-3.5" /> Add GST Slab
          </Button>
          <Button onClick={() => { setEditingItemId(null); setShowItemForm(!showItemForm); }}>
            <Plus className="w-4 h-4" /> {showItemForm ? 'Cancel' : 'Add Item'}
          </Button>
        </div>
      </div>

      {error && <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mr-1">GST Slabs:</span>
        {slabs.length === 0 ? (
          <span className="text-xs text-muted-foreground">None yet — add 5%, 12%, 18%, or 28%.</span>
        ) : slabs.map((s) => (
          <Badge key={s.id} variant="outline">{s.name} (CGST {s.cgstRate}% + SGST {s.sgstRate}%)</Badge>
        ))}
      </div>

      {showSlabForm && (
        <Card>
          <CardContent className="p-5">
            <form onSubmit={handleCreateSlab} className="flex flex-wrap items-end gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs">GST Rate (%) *</Label>
                <Input type="number" step="0.01" value={slabRate} onChange={(e) => setSlabRate(e.target.value)} className="w-40" required />
              </div>
              <Button type="submit">Save GST Slab</Button>
            </form>
          </CardContent>
        </Card>
      )}

      {showItemForm && (
        <Card>
          <CardHeader><CardTitle>{editingItemId ? 'Edit Hardware / Tool Item' : 'New Hardware / Tool Item'}</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleCreateItem} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <FormField label="SKU *" value={itemForm.sku} onChange={(v) => setItemForm({ ...itemForm, sku: v })} placeholder="BOSCH-GSB-501" required />
                <FormField label="Item Name *" value={itemForm.name} onChange={(v) => setItemForm({ ...itemForm, name: v })} placeholder="Bosch Impact Drill 500W" required />
                <FormField label="Category *" value={itemForm.category} onChange={(v) => setItemForm({ ...itemForm, category: v })} required />
                <FormField label="Brand" value={itemForm.brand} onChange={(v) => setItemForm({ ...itemForm, brand: v })} placeholder="Bosch / Makita / Stanley" />
                <FormField label="HSN Code *" value={itemForm.hsnCode} onChange={(v) => setItemForm({ ...itemForm, hsnCode: v })} placeholder="8467" required />
                <div className="space-y-1.5">
                  <Label className="text-xs">GST Slab *</Label>
                  <select value={itemForm.gstSlabId} onChange={(e) => setItemForm({ ...itemForm, gstSlabId: e.target.value })} required className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs">
                    <option value="">Select GST %</option>
                    {slabs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <FormField label="Base Unit *" value={itemForm.baseUnit} onChange={(v) => setItemForm({ ...itemForm, baseUnit: v })} placeholder="PCS / BOX / KG" required />
                <FormField label="Purchase Price (₹) *" type="number" value={itemForm.purchasePrice} onChange={(v) => setItemForm({ ...itemForm, purchasePrice: v })} required />
                <FormField label="Selling Price (₹) *" type="number" value={itemForm.sellingPrice} onChange={(v) => setItemForm({ ...itemForm, sellingPrice: v })} required />
                <FormField label="MRP (₹)" type="number" value={itemForm.mrp} onChange={(v) => setItemForm({ ...itemForm, mrp: v })} />
                <FormField label="Min Stock Alert" type="number" value={itemForm.minStockLevel} onChange={(v) => setItemForm({ ...itemForm, minStockLevel: v })} />
                <FormField label="Barcode" value={itemForm.barcode} onChange={(v) => setItemForm({ ...itemForm, barcode: v })} />
              </div>
              <div className="flex justify-end"><Button type="submit">Save Item</Button></div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">Loading items...</div>
          ) : items.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Package className="w-8 h-8 text-muted-foreground mx-auto" />
              <div className="text-sm font-medium">No items in catalog</div>
              <div className="text-sm text-muted-foreground">Add a GST slab first, then create your hardware &amp; tool SKUs.</div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Item Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>HSN</TableHead>
                  <TableHead>GST %</TableHead>
                  <TableHead className="text-right">Purchase (₹)</TableHead>
                  <TableHead className="text-right">Selling (₹)</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">{item.sku}</TableCell>
                    <TableCell className="font-medium">
                      {item.name}
                      {item.brand && <span className="ml-2 text-xs text-muted-foreground">({item.brand})</span>}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{item.category}</TableCell>
                    <TableCell className="font-mono text-xs">{item.hsnCode}</TableCell>
                    <TableCell><Badge variant="secondary" className="bg-primary/10 text-primary">{item.gstSlab.rate}%</Badge></TableCell>
                    <TableCell className="text-right tabular-nums">₹{item.purchasePrice}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">₹{item.sellingPrice}</TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEditItem(item)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => handleDeleteItem(item)}>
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
