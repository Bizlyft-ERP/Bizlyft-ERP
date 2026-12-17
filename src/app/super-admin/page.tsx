'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Plus, Database, Power } from 'lucide-react';
import { TableSkeleton } from '@/components/TableSkeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';

interface Tenant {
  id: string; companyCode: string; companyName: string; databaseUrl: string;
  adminUser: string; plan: 'MONTHLY' | 'ANNUAL'; status: 'ACTIVE' | 'SUSPENDED'; expiresAt: string | null;
}

export default function SuperAdminPortalPage() {
  const router = useRouter();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ companyName: '', companyCode: '', adminUser: '', adminPassword: '', plan: 'MONTHLY' as 'MONTHLY' | 'ANNUAL' });
  const [codeError, setCodeError] = useState('');

  async function loadTenants() {
    setLoading(true);
    try {
      const res = await fetch('/api/super-admin/tenants');
      if (res.status === 401) { router.push('/super-admin/login'); return; }
      if (res.ok) setTenants(await res.json());
    } finally { setLoading(false); }
  }

  useEffect(() => { loadTenants(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault(); setError('');
    const code = form.companyCode.trim();
    if (tenants.some((t) => t.companyCode === code)) { setCodeError(`Code "${code}" is already in use.`); return; }
    const res = await fetch('/api/super-admin/tenants', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    const data = await res.json();
    if (!res.ok) { setError(data.error || 'Failed to provision database'); toast.error(data.error || 'Failed to provision database'); return; }
    toast.success('Customer database provisioned');
    setShowForm(false); setForm({ companyName: '', companyCode: '', adminUser: '', adminPassword: '', plan: 'MONTHLY' }); setCodeError('');
    await loadTenants();
  }

  async function toggleStatus(t: Tenant) {
    const nextStatus = t.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const res = await fetch('/api/super-admin/tenants', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: t.id, status: nextStatus }) });
    if (res.ok) { toast.success(`Tenant ${nextStatus.toLowerCase()}`); await loadTenants(); } else { toast.error('Failed to update tenant status'); }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-foreground text-background flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Super-Admin Portal</h1>
            <p className="text-sm text-muted-foreground">Create isolated customer databases &amp; control monthly/annual subscriptions.</p>
          </div>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          <Plus className="w-4 h-4" /> {showForm ? 'Cancel' : 'Provision Customer DB'}
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader><CardTitle>New Customer Database</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-5">
              {error && <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="space-y-1.5"><Label className="text-xs">Company Name *</Label><Input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} placeholder="Apex Hardware" required /></div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Company Code Suffix *</Label>
                  <Input value={form.companyCode} onChange={(e) => { setForm({ ...form, companyCode: e.target.value.toUpperCase() }); setCodeError(''); }} onBlur={() => { const code = form.companyCode.trim(); if (code && tenants.some((t) => t.companyCode === code)) setCodeError(`Code "${code}" is already in use.`); }} placeholder="APEX" required className={`font-mono uppercase ${codeError ? 'border-destructive' : ''}`} />
                  {codeError && <p className="text-xs text-destructive">{codeError}</p>}
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Admin Username *</Label><Input value={form.adminUser} onChange={(e) => setForm({ ...form, adminUser: e.target.value })} placeholder="rahul" required /></div>
                <div className="space-y-1.5"><Label className="text-xs">Admin Password *</Label><Input type="password" value={form.adminPassword} onChange={(e) => setForm({ ...form, adminPassword: e.target.value })} required /></div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Plan</Label>
                  <select value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value as 'MONTHLY' | 'ANNUAL' })} className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs">
                    <option value="MONTHLY">Monthly</option>
                    <option value="ANNUAL">Annual</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end"><Button type="submit">Create Database</Button></div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <TableSkeleton rows={3} columns={5} />
          ) : tenants.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Database className="w-8 h-8 text-muted-foreground mx-auto" />
              <div className="text-sm font-medium">No customer databases yet</div>
              <div className="text-sm text-muted-foreground">Click &ldquo;Provision Customer DB&rdquo; to create your first client.</div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Company</TableHead>
                  <TableHead>Login Format</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Subscription Control</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tenants.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium">{t.companyName}</TableCell>
                    <TableCell className="font-mono text-xs text-primary">{t.adminUser}@{t.companyCode}</TableCell>
                    <TableCell className="text-muted-foreground">{t.plan}</TableCell>
                    <TableCell>
                      <Badge variant={t.status === 'ACTIVE' ? 'outline' : 'destructive'}
                        className={t.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : ''}>
                        {t.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm"
                        className={t.status === 'ACTIVE' ? 'text-destructive hover:text-destructive' : 'text-emerald-600 hover:text-emerald-600'}
                        onClick={() => toggleStatus(t)}>
                        <Power className="w-3.5 h-3.5" />
                        {t.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                      </Button>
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
