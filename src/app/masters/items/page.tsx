'use client';

import { useEffect, useState } from 'react';
import { Package, Plus, Percent, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { TableSkeleton } from '@/components/TableSkeleton';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { ItemForm, GstSlabForm } from '@/components/forms/ItemForm';

interface GstSlab {
  id: string; name: string; rate: string; cgstRate: string; sgstRate: string; igstRate: string;
}

interface Item {
  id: string; sku: string; name: string; category: string; brand: string | null;
  hsnCode: string; baseUnit: string; purchasePrice: string; sellingPrice: string;
  minStockLevel: number; maxStockLevel: number; gstSlab: GstSlab;
}

export default function ItemMasterPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [slabs, setSlabs] = useState<GstSlab[]>([]);
  const [loading, setLoading] = useState(true);
  const [showItemForm, setShowItemForm] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [showSlabForm, setShowSlabForm] = useState(false);
  const [error, setError] = useState('');

  async function loadData() {
    setLoading(true);
    try {
      const [itemsRes, slabsRes] = await Promise.all([fetch('/api/items'), fetch('/api/gst-slabs')]);
      if (itemsRes.ok) setItems(await itemsRes.json());
      if (slabsRes.ok) setSlabs(await slabsRes.json());
    } finally { setLoading(false); }
  }

  useEffect(() => { loadData(); }, []);

  function handleEditItem(item: Item) {
    setEditingItem(item);
    setShowItemForm(true);
  }

  async function handleDeleteItem(item: Item) {
    if (!confirm(`Delete item ${item.name} (${item.sku})?`)) return;
    const res = await fetch(`/api/items/${item.id}`, { method: 'DELETE' });
    if (res.ok) { toast.success('Item deleted'); await loadData(); } else { toast.error('Failed to delete item'); }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Item Master &amp; GST Slabs</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Hardware &amp; tools catalog with HSN codes, GST tax %, and unit conversions.</p>
        </div>
        <div className="flex items-center gap-2.5">
          {!showSlabForm && (
            <Button variant="outline" onClick={() => setShowSlabForm(true)}>
              <Percent className="w-3.5 h-3.5" /> Add GST Slab
            </Button>
          )}
          {!showItemForm && (
            <Button onClick={() => { setEditingItem(null); setShowItemForm(true); }}>
              <Plus className="w-4 h-4" /> Add Item
            </Button>
          )}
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
        <GstSlabForm
          onSaved={() => { setShowSlabForm(false); loadData(); }}
          onCancel={() => setShowSlabForm(false)}
        />
      )}

      {showItemForm && (
        <ItemForm
          slabs={slabs}
          editingId={editingItem?.id || null}
          initialValues={editingItem ? {
            sku: editingItem.sku, barcode: '', name: editingItem.name, category: editingItem.category,
            brand: editingItem.brand || '', hsnCode: editingItem.hsnCode, gstSlabId: editingItem.gstSlab.id,
            baseUnit: editingItem.baseUnit, purchaseUnit: '', conversionFactor: '1',
            purchasePrice: editingItem.purchasePrice, sellingPrice: editingItem.sellingPrice,
            mrp: '', minStockLevel: String(editingItem.minStockLevel), maxStockLevel: String(editingItem.maxStockLevel ?? 0),
          } : undefined}
          onSaved={() => { setShowItemForm(false); setEditingItem(null); loadData(); }}
          onCancel={() => { setShowItemForm(false); setEditingItem(null); }}
        />
      )}

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <TableSkeleton rows={5} columns={6} />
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
                  <TableHead>SKU</TableHead><TableHead>Item Name</TableHead><TableHead>Category</TableHead>
                  <TableHead>HSN</TableHead><TableHead>GST %</TableHead>
                  <TableHead className="text-right">Purchase (₹)</TableHead><TableHead className="text-right">Selling (₹)</TableHead>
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
