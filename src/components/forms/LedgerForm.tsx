'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { FormField } from '@/components/ui/form-field';

interface LedgerFormProps {
  editingId: string | null;
  initialValues?: {
    code: string; name: string; type: 'CUSTOMER' | 'SUPPLIER' | 'GENERAL_LEDGER';
    groupName: string; gstin: string; stateCode: string; stateName: string; phone: string; email: string;
    creditLimit: string; creditDays: string; openingBalance: string; openingBalanceType: 'DR' | 'CR';
    isInterState: boolean;
  };
  onSaved: () => void;
  onCancel: () => void;
}

const DEFAULT_VALUES = {
  code: '', name: '', type: 'CUSTOMER' as const,
  groupName: 'Sundry Debtors', gstin: '', stateCode: '', stateName: '', phone: '', email: '',
  creditLimit: '0', creditDays: '30', openingBalance: '0', openingBalanceType: 'DR' as const,
  isInterState: false,
};

export function LedgerForm({ editingId, initialValues, onSaved, onCancel }: LedgerFormProps) {
  const [error, setError] = useState('');
  const [form, setForm] = useState(initialValues || DEFAULT_VALUES);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const url = editingId ? `/api/ledgers/${editingId}` : '/api/ledgers';
    const method = editingId ? 'PATCH' : 'POST';
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    const data = await res.json();
    if (!res.ok) { setError(data.error || 'Failed to save ledger'); toast.error(data.error || 'Failed to save ledger'); return; }
    toast.success(editingId ? 'Ledger updated' : 'Ledger created');
    onSaved();
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>{editingId ? 'Edit Ledger Account' : 'New Ledger Account'}</CardTitle>
          <Button variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <FormField label="Ledger Code *" value={form.code} onChange={(v) => setForm({ ...form, code: v })}
              placeholder="CUST-001" hint="Unique short code for quick lookup" required />
            <FormField label="Account Name *" value={form.name} onChange={(v) => setForm({ ...form, name: v })}
              placeholder="Apex Builders Pvt Ltd" hint="Full name of the customer, supplier, or account" required />
            <div className="space-y-1.5">
              <Label className="text-xs">Ledger Type *</Label>
              <select value={form.type} onChange={(e) => {
                const type = e.target.value as 'CUSTOMER' | 'SUPPLIER' | 'GENERAL_LEDGER';
                const defaultGroup = type === 'CUSTOMER' ? 'Sundry Debtors' : type === 'SUPPLIER' ? 'Sundry Creditors' : 'Direct Expenses';
                setForm({ ...form, type, groupName: defaultGroup });
              }} className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs">
                <option value="CUSTOMER">Customer</option>
                <option value="SUPPLIER">Supplier</option>
                <option value="GENERAL_LEDGER">General Ledger</option>
              </select>
              <p className="text-[11px] text-muted-foreground leading-tight">Determines where this account appears in vouchers</p>
            </div>
            <FormField label="Group Name *" value={form.groupName} onChange={(v) => setForm({ ...form, groupName: v })}
              hint="Accounting group (e.g. Sundry Debtors, Sundry Creditors)" required />
            <FormField label="GSTIN" value={form.gstin} onChange={(v) => setForm({ ...form, gstin: v })}
              placeholder="Optional for B2C / GL" hint="Required for B2B customers/suppliers for GST filing" />
            <FormField label="State Code" value={form.stateCode} onChange={(v) => setForm({ ...form, stateCode: v })}
              placeholder="27" hint="2-digit code — determines inter/intra-state GST" />
            <FormField label="State Name" value={form.stateName} onChange={(v) => setForm({ ...form, stateName: v })}
              placeholder="Maharashtra" hint="State of the customer or supplier" />
            <div className="space-y-1.5 flex flex-col justify-center">
              <div className="flex items-center gap-2">
                <Checkbox id="isInterState" checked={form.isInterState} onCheckedChange={(v) => setForm({ ...form, isInterState: v === true })} />
                <Label htmlFor="isInterState" className="text-sm">Inter-State (IGST)</Label>
              </div>
              <p className="text-[11px] text-muted-foreground leading-tight">Check if this party is in a different state — vouchers will use IGST instead of CGST+SGST</p>
            </div>
            <FormField label="Phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })}
              hint="Contact number for this account" />
            <FormField label="Credit Limit (₹)" type="number" value={form.creditLimit} onChange={(v) => setForm({ ...form, creditLimit: v })}
              hint="Maximum outstanding balance allowed" />
            <FormField label="Credit Days" type="number" value={form.creditDays} onChange={(v) => setForm({ ...form, creditDays: v })}
              hint="Payment due period — used for aging reports" step="1" />
            <FormField label="Opening Balance (₹)" type="number" value={form.openingBalance} onChange={(v) => setForm({ ...form, openingBalance: v })}
              hint="Starting balance when migrating from another system" />
            <div className="space-y-1.5">
              <Label className="text-xs">DR / CR</Label>
              <select value={form.openingBalanceType} onChange={(e) => setForm({ ...form, openingBalanceType: e.target.value as 'DR' | 'CR' })}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs">
                <option value="DR">DR (Debit)</option>
                <option value="CR">CR (Credit)</option>
              </select>
              <p className="text-[11px] text-muted-foreground leading-tight">DR = they owe you, CR = you owe them</p>
            </div>
          </div>
          <div className="flex justify-end"><Button type="submit">Save Ledger</Button></div>
        </form>
      </CardContent>
    </Card>
  );
}
