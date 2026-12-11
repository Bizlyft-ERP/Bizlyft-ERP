'use client';

import { useEffect, useState } from 'react';
import { ArrowUpCircle, ArrowDownCircle, RefreshCw, Plus, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';

interface ItemOption { id: string; sku: string; name: string; baseUnit: string; }
interface Movement {
  id: string;
  itemId: string;
  movementType: 'STOCK_IN' | 'STOCK_OUT' | 'ADJUSTMENT';
  quantity: string;
  reference: string;
  referenceType: string;
  notes: string | null;
  createdAt: string;
}

const TYPE_BADGE: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: typeof ArrowUpCircle }> = {
  STOCK_IN: { label: 'Stock In', variant: 'default', icon: ArrowUpCircle },
  STOCK_OUT: { label: 'Stock Out', variant: 'destructive', icon: ArrowDownCircle },
  ADJUSTMENT: { label: 'Adjustment', variant: 'secondary', icon: RefreshCw },
};

export default function StockMovementsPage() {
  const [movements, setMovements] = useState<Movement[]>([]);
  const [items, setItems] = useState<ItemOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [filterType, setFilterType] = useState('ALL');
  const [filterItem, setFilterItem] = useState('');
  const [adjItemId, setAdjItemId] = useState('');
  const [adjQty, setAdjQty] = useState('');
  const [adjNotes, setAdjNotes] = useState('');
  const [error, setError] = useState('');

  async function loadData() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterItem) params.set('itemId', filterItem);
      if (filterType !== 'ALL') params.set('type', filterType);
      const [movRes, itemsRes] = await Promise.all([
        fetch(`/api/inventory/movements?${params}`),
        fetch('/api/items'),
      ]);
      if (movRes.ok) setMovements(await movRes.json());
      if (itemsRes.ok) setItems(await itemsRes.json());
    } finally { setLoading(false); }
  }

  useEffect(() => { loadData(); }, [filterType, filterItem]); // eslint-disable-line react-hooks/exhaustive-deps

  const itemMap = new Map(items.map((i) => [i.id, i]));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const qty = Number(adjQty);
    if (!adjItemId || qty === 0) { setError('Select an item and enter a non-zero quantity.'); return; }
    const res = await fetch('/api/inventory/movements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId: adjItemId, quantity: qty, notes: adjNotes }),
    });
    if (!res.ok) { const data = await res.json(); setError(data.error || 'Failed'); return; }
    setShowForm(false);
    setAdjItemId(''); setAdjQty(''); setAdjNotes('');
    await loadData();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Stock Movements</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Track all stock-in, stock-out, and manual adjustments.</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          <Plus className="w-4 h-4" /> {showForm ? 'Cancel' : 'Manual Adjustment'}
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader><CardTitle>Manual Stock Adjustment</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Item *</Label>
                  <select value={adjItemId} onChange={(e) => setAdjItemId(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs">
                    <option value="">Select Item...</option>
                    {items.map((it) => <option key={it.id} value={it.id}>{it.sku} — {it.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Quantity (+/-) *</Label>
                  <Input type="number" value={adjQty} onChange={(e) => setAdjQty(e.target.value)}
                    placeholder="e.g. +10 or -5" className="tabular-nums" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Notes</Label>
                  <Input value={adjNotes} onChange={(e) => setAdjNotes(e.target.value)}
                    placeholder="Reason for adjustment" />
                </div>
              </div>
              <Button type="submit">Save Adjustment</Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Tabs value={filterType} onValueChange={setFilterType}>
          <TabsList>
            <TabsTrigger value="ALL">All</TabsTrigger>
            <TabsTrigger value="STOCK_IN">Stock In</TabsTrigger>
            <TabsTrigger value="STOCK_OUT">Stock Out</TabsTrigger>
            <TabsTrigger value="ADJUSTMENT">Adjustments</TabsTrigger>
          </TabsList>
        </Tabs>
        <select value={filterItem} onChange={(e) => setFilterItem(e.target.value)}
          className="flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs">
          <option value="">All Items</option>
          {items.map((it) => <option key={it.id} value={it.id}>{it.sku} — {it.name}</option>)}
        </select>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">Loading...</div>
          ) : movements.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Package className="w-8 h-8 text-muted-foreground mx-auto" />
              <div className="text-sm font-medium">No stock movements yet</div>
              <div className="text-sm text-muted-foreground">Movements will appear here as vouchers are processed or manual adjustments are made.</div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {movements.map((m) => {
                  const badge = TYPE_BADGE[m.movementType] || TYPE_BADGE.ADJUSTMENT;
                  const Icon = badge.icon;
                  const item = itemMap.get(m.itemId);
                  return (
                    <TableRow key={m.id}>
                      <TableCell className="text-sm tabular-nums">
                        {new Date(m.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}
                      </TableCell>
                      <TableCell className="font-medium">
                        {item ? `${item.sku} — ${item.name}` : m.itemId}
                      </TableCell>
                      <TableCell>
                        <Badge variant={badge.variant} className="gap-1">
                          <Icon className="w-3 h-3" /> {badge.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums font-semibold">{Number(m.quantity)}</TableCell>
                      <TableCell className="font-mono text-xs text-primary">{m.reference}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{m.notes || '—'}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
