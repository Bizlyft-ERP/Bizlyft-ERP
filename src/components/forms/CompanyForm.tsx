'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { FormField } from '@/components/ui/form-field';

interface CompanyData {
  id?: string; name: string; legalName: string | null; gstin: string; pan: string | null;
  stateCode: string; stateName: string; address: string; city: string; pincode: string;
  phone: string | null; email: string | null; website?: string | null;
  bankName: string | null; bankAccountNo: string | null; bankIfsc: string | null;
  invoicePrefix: string; costingMethod?: string; isDefault: boolean;
  financialYearStart?: number;
  fyBasedSeries?: boolean; shortcodeBasedSeries?: boolean; seriesShortcode?: string | null;
}

interface CompanyFormProps {
  onSaved: () => void;
  onCancel: () => void;
  initialData?: CompanyData;
}

export function CompanyForm({ onSaved, onCancel, initialData }: CompanyFormProps) {
  const isEdit = !!initialData?.id;
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: initialData?.name || '', legalName: initialData?.legalName || '',
    gstin: initialData?.gstin || '', pan: initialData?.pan || '',
    stateCode: initialData?.stateCode || '', stateName: initialData?.stateName || '',
    address: initialData?.address || '', city: initialData?.city || '',
    pincode: initialData?.pincode || '', phone: initialData?.phone || '',
    email: initialData?.email || '',
    bankName: initialData?.bankName || '', bankAccountNo: initialData?.bankAccountNo || '',
    bankIfsc: initialData?.bankIfsc || '', invoicePrefix: initialData?.invoicePrefix || 'INV-',
    costingMethod: initialData?.costingMethod || 'LAST_PURCHASE',
    fyBasedSeries: initialData?.fyBasedSeries === true,
    shortcodeBasedSeries: initialData?.shortcodeBasedSeries === true,
    seriesShortcode: initialData?.seriesShortcode || '',
    isDefault: initialData?.isDefault ?? true,
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const url = isEdit ? `/api/companies/${initialData!.id}` : '/api/companies';
      const res = await fetch(url, {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Failed to save company'); toast.error(data.error || 'Failed to save company'); return; }
      toast.success('Company saved');
      onSaved();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>{isEdit ? 'Edit Company' : 'New Company'}</CardTitle>
          <Button variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField label="Trade Name *" value={form.name} onChange={(v) => setForm({ ...form, name: v })}
              hint="Your business name as known to customers" required />
            <FormField label="Legal Name" value={form.legalName} onChange={(v) => setForm({ ...form, legalName: v })}
              hint="Registered name as per GST certificate" />
            <FormField label="GSTIN *" value={form.gstin} onChange={(v) => setForm({ ...form, gstin: v })}
              placeholder="27AABCU9603R1ZM" hint="15-digit GST Identification Number" required />
            <FormField label="PAN" value={form.pan} onChange={(v) => setForm({ ...form, pan: v })}
              hint="10-character Permanent Account Number" />
            <FormField label="State Code *" value={form.stateCode} onChange={(v) => setForm({ ...form, stateCode: v })}
              placeholder="27" hint="2-digit GST state code (e.g. 27 for Maharashtra)" required />
            <FormField label="State Name *" value={form.stateName} onChange={(v) => setForm({ ...form, stateName: v })}
              placeholder="Maharashtra" hint="Used for inter/intra-state GST calculation" required />
            <FormField label="Address *" value={form.address} onChange={(v) => setForm({ ...form, address: v })}
              hint="Registered office or principal place of business" required />
            <FormField label="City *" value={form.city} onChange={(v) => setForm({ ...form, city: v })} required />
            <FormField label="Pincode *" value={form.pincode} onChange={(v) => setForm({ ...form, pincode: v })}
              hint="6-digit postal code" required />
            <FormField label="Phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })}
              hint="Contact number for business enquiries" />
            <FormField label="Email" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })}
              hint="Primary business email" />
            <FormField label="Invoice Prefix" value={form.invoicePrefix} onChange={(v) => setForm({ ...form, invoicePrefix: v })}
              hint="Prefix for auto-generated invoice numbers" />
            <FormField label="Bank Name" value={form.bankName} onChange={(v) => setForm({ ...form, bankName: v })}
              hint="Bank name printed on invoices for payments" />
            <FormField label="Bank Account No." value={form.bankAccountNo} onChange={(v) => setForm({ ...form, bankAccountNo: v })}
              hint="Current account number for receiving payments" />
            <FormField label="Bank IFSC" value={form.bankIfsc} onChange={(v) => setForm({ ...form, bankIfsc: v })}
              hint="11-character IFSC code of your bank branch" />
            <div className="space-y-1.5">
              <Label className="text-xs">Costing Method</Label>
              <select value={form.costingMethod} onChange={(e) => setForm({ ...form, costingMethod: e.target.value })}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs">
                <option value="LAST_PURCHASE">Last Purchase Price</option>
                <option value="AVERAGE">Weighted Average</option>
                <option value="FIFO">FIFO (First In, First Out)</option>
              </select>
              <p className="text-[11px] text-muted-foreground leading-tight">Default method for calculating item cost price on sales forms. Can be overridden per item.</p>
            </div>
          </div>

          <div className="border rounded-lg p-4 space-y-4 bg-muted/30">
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Voucher series settings</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Checkbox id="fyBasedSeries" checked={form.fyBasedSeries}
                    onCheckedChange={(checked) => setForm({ ...form, fyBasedSeries: checked === true })} />
                  <div>
                    <Label htmlFor="fyBasedSeries" className="text-sm">FY based series</Label>
                    <p className="text-[11px] text-muted-foreground leading-tight">Adds financial year to voucher numbers, e.g. 25-26/INV-0001</p>
                  </div>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Checkbox id="shortcodeBasedSeries" checked={form.shortcodeBasedSeries}
                    onCheckedChange={(checked) => setForm({ ...form, shortcodeBasedSeries: checked === true })} />
                  <div>
                    <Label htmlFor="shortcodeBasedSeries" className="text-sm">Shortcode based series</Label>
                    <p className="text-[11px] text-muted-foreground leading-tight">Adds a custom shortcode prefix, e.g. HQ/INV-0001</p>
                  </div>
                </div>
                {form.shortcodeBasedSeries && (
                  <FormField label="Series Shortcode" value={form.seriesShortcode}
                    onChange={(v) => setForm({ ...form, seriesShortcode: v.toUpperCase() })}
                    placeholder="HQ" hint="Short code for this company's voucher series (e.g. HQ, MUM, DEL)" />
                )}
              </div>
            </div>
            {(form.fyBasedSeries || form.shortcodeBasedSeries) && (
              <div className="text-xs text-muted-foreground bg-background rounded-md px-3 py-2 border">
                Preview: <span className="font-mono font-medium text-foreground">
                  {form.fyBasedSeries ? (() => { const now = new Date(); const y = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1; return `${String(y).slice(2)}-${String(y + 1).slice(2)}`; })() : ''}
                  {form.fyBasedSeries && form.shortcodeBasedSeries ? '/' : ''}
                  {form.shortcodeBasedSeries && form.seriesShortcode ? form.seriesShortcode : ''}
                  {(form.fyBasedSeries || form.shortcodeBasedSeries) ? '/' : ''}
                  INV-0001
                </span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="isDefault"
              checked={form.isDefault}
              onCheckedChange={(checked) => setForm({ ...form, isDefault: checked === true })}
            />
            <div>
              <Label htmlFor="isDefault" className="text-sm">Set as default company</Label>
              <p className="text-[11px] text-muted-foreground">Default company details auto-fill on new vouchers</p>
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : isEdit ? 'Update Company' : 'Save Company'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
