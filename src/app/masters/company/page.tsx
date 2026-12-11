'use client';

import { useEffect, useState } from 'react';
import { Building2, Plus, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface Company {
  id: string;
  name: string;
  legalName: string | null;
  gstin: string;
  pan: string | null;
  stateCode: string;
  stateName: string;
  address: string;
  city: string;
  pincode: string;
  phone: string | null;
  email: string | null;
  invoicePrefix: string;
  isDefault: boolean;
}

export default function CompanyMasterPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    legalName: '',
    gstin: '',
    pan: '',
    stateCode: '',
    stateName: '',
    address: '',
    city: '',
    pincode: '',
    phone: '',
    email: '',
    bankName: '',
    bankAccountNo: '',
    bankIfsc: '',
    invoicePrefix: 'INV-',
    isDefault: true,
  });

  async function loadCompanies() {
    setLoading(true);
    try {
      const res = await fetch('/api/companies');
      if (res.ok) setCompanies(await res.json());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCompanies();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to save company');
        return;
      }
      setShowForm(false);
      setForm({
        name: '', legalName: '', gstin: '', pan: '', stateCode: '', stateName: '',
        address: '', city: '', pincode: '', phone: '', email: '',
        bankName: '', bankAccountNo: '', bankIfsc: '', invoicePrefix: 'INV-', isDefault: false,
      });
      await loadCompanies();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Company Master</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage your business entities, GSTIN, place of supply, and bank details.
          </p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          <Plus className="w-4 h-4" />
          {showForm ? 'Cancel' : 'Add Company'}
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>New Company</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField label="Trade Name *" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
                <FormField label="Legal Name" value={form.legalName} onChange={(v) => setForm({ ...form, legalName: v })} />
                <FormField label="GSTIN *" value={form.gstin} onChange={(v) => setForm({ ...form, gstin: v })} placeholder="27AABCU9603R1ZM" required />
                <FormField label="PAN" value={form.pan} onChange={(v) => setForm({ ...form, pan: v })} />
                <FormField label="State Code *" value={form.stateCode} onChange={(v) => setForm({ ...form, stateCode: v })} placeholder="27" required />
                <FormField label="State Name *" value={form.stateName} onChange={(v) => setForm({ ...form, stateName: v })} placeholder="Maharashtra" required />
                <FormField label="Address *" value={form.address} onChange={(v) => setForm({ ...form, address: v })} required />
                <FormField label="City *" value={form.city} onChange={(v) => setForm({ ...form, city: v })} required />
                <FormField label="Pincode *" value={form.pincode} onChange={(v) => setForm({ ...form, pincode: v })} required />
                <FormField label="Phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
                <FormField label="Email" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
                <FormField label="Invoice Prefix" value={form.invoicePrefix} onChange={(v) => setForm({ ...form, invoicePrefix: v })} />
                <FormField label="Bank Name" value={form.bankName} onChange={(v) => setForm({ ...form, bankName: v })} />
                <FormField label="Bank Account No." value={form.bankAccountNo} onChange={(v) => setForm({ ...form, bankAccountNo: v })} />
                <FormField label="Bank IFSC" value={form.bankIfsc} onChange={(v) => setForm({ ...form, bankIfsc: v })} />
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="isDefault"
                  checked={form.isDefault}
                  onCheckedChange={(checked) => setForm({ ...form, isDefault: checked === true })}
                />
                <Label htmlFor="isDefault" className="text-sm">Set as default company</Label>
              </div>
              <div className="flex justify-end">
                <Button type="submit" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Save Company'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">Loading companies...</div>
          ) : companies.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Building2 className="w-8 h-8 text-muted-foreground mx-auto" />
              <div className="text-sm font-medium">No companies configured</div>
              <div className="text-sm text-muted-foreground">
                Add your primary company with GSTIN to start billing.
              </div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Company</TableHead>
                  <TableHead>GSTIN</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead>Prefix</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {companies.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell className="font-mono text-xs">{c.gstin}</TableCell>
                    <TableCell className="text-muted-foreground">{c.stateName} ({c.stateCode})</TableCell>
                    <TableCell className="text-muted-foreground">{c.city}</TableCell>
                    <TableCell className="font-mono text-xs">{c.invoicePrefix}</TableCell>
                    <TableCell>
                      {c.isDefault && (
                        <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                          <CheckCircle2 className="w-3 h-3 mr-1" /> Default
                        </Badge>
                      )}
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

function FormField({
  label, value, onChange, type = 'text', placeholder, required,
}: {
  label: string; value: string; onChange: (v: string) => void;
  type?: string; placeholder?: string; required?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      <Input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
      />
    </div>
  );
}
