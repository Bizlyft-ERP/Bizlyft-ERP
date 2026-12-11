'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface ItemOption { id: string; sku: string; name: string; baseUnit: string; }

interface StockAdjustmentFormProps {
  items: ItemOption[];
  onSaved: () => void;
  onCancel: () => void;
}

export function StockAdjustmentForm({ items, onSaved, onCancel }: StockAdjustmentFormProps) {
  const [adjItemId, setAdjItemId] = useState('');
  const [adjQty, setAdjQty] = useState('');
  const [adjNotes, setAdjNotes] = useState('');
  const [error, setError] = useState('');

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
    if (!res.ok) { const data = await res.json(); setError(data.error || 'Failed'); toast.error(data.error || 'Adjustment failed'); return; }
    toast.success('Stock adjusted');
    onSaved();
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Manual Stock Adjustment</CardTitle>
          <Button variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
        </div>
      </CardHeader>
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
              <p className="text-[11px] text-muted-foreground leading-tight">Choose the item to adjust stock for</p>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Quantity (+/-) *</Label>
              <Input type="number" value={adjQty} onChange={(e) => setAdjQty(e.target.value)}
                placeholder="e.g. +10 or -5" className="tabular-nums" />
              <p className="text-[11px] text-muted-foreground leading-tight">Positive to add stock, negative to remove</p>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Notes</Label>
              <Input value={adjNotes} onChange={(e) => setAdjNotes(e.target.value)}
                placeholder="Reason for adjustment" />
              <p className="text-[11px] text-muted-foreground leading-tight">Brief reason (e.g. &quot;Damaged goods&quot;, &quot;Physical count correction&quot;)</p>
            </div>
          </div>
          <Button type="submit">Save Adjustment</Button>
        </form>
      </CardContent>
    </Card>
  );
}
