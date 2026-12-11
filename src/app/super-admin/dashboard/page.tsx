'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Users, FileText, HardDrive, AlertTriangle, Building2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { TableSkeleton } from '@/components/TableSkeleton';

interface TenantStat {
  id: string;
  companyCode: string;
  companyName: string;
  adminUser: string;
  plan: string;
  status: string;
  createdAt: string;
  expiresAt: string | null;
  daysLeft: number | null;
  invoiceCount: number;
  itemCount: number;
  ledgerCount: number;
  dbSizeKb: number;
}

interface DashboardData {
  summary: {
    totalTenants: number;
    activeTenants: number;
    suspendedTenants: number;
    totalInvoices: number;
    totalStorageMb: number;
  };
  tenants: TenantStat[];
}

export default function TenantDashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch('/api/super-admin/dashboard');
      if (res.status === 401) { router.push('/super-admin/login'); return; }
      if (res.ok) setData(await res.json());
    } finally { setLoading(false); }
  }

  useEffect(() => { loadData(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-foreground text-background flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Tenant Dashboard</h1>
            <p className="text-sm text-muted-foreground">Per-customer stats: invoices, storage, subscription status</p>
          </div>
        </div>
        <Button variant="outline" onClick={() => loadData()}>Refresh</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground"><Users className="w-3.5 h-3.5" /> Total Tenants</div>
            <div className="text-2xl font-semibold tabular-nums mt-1">{data?.summary.totalTenants ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground"><Building2 className="w-3.5 h-3.5 text-[var(--color-success)]" /> Active</div>
            <div className="text-2xl font-semibold tabular-nums mt-1 text-[var(--color-success)]">{data?.summary.activeTenants ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground"><AlertTriangle className="w-3.5 h-3.5 text-destructive" /> Suspended</div>
            <div className="text-2xl font-semibold tabular-nums mt-1 text-destructive">{data?.summary.suspendedTenants ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground"><FileText className="w-3.5 h-3.5" /> Total Invoices</div>
            <div className="text-2xl font-semibold tabular-nums mt-1">{data?.summary.totalInvoices ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground"><HardDrive className="w-3.5 h-3.5" /> Storage Used</div>
            <div className="text-2xl font-semibold tabular-nums mt-1">{data?.summary.totalStorageMb ?? 0} MB</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-sm flex items-center gap-2">
            <Building2 className="w-4 h-4" /> Per-Customer Breakdown
          </CardTitle>
          <Badge variant="secondary">{data?.tenants.length ?? 0} tenants</Badge>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <TableSkeleton rows={3} columns={8} />
          ) : !data || data.tenants.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Users className="w-8 h-8 text-muted-foreground mx-auto" />
              <div className="text-sm font-medium">No tenants provisioned</div>
              <div className="text-sm text-muted-foreground">Go to the Super-Admin Portal to create your first customer.</div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Company</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Invoices</TableHead>
                  <TableHead className="text-right">Items</TableHead>
                  <TableHead className="text-right">Ledgers</TableHead>
                  <TableHead className="text-right">DB Size</TableHead>
                  <TableHead className="text-right">Days Left</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.tenants.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium">{t.companyName}</TableCell>
                    <TableCell className="font-mono text-xs">{t.companyCode}</TableCell>
                    <TableCell className="text-muted-foreground">{t.plan}</TableCell>
                    <TableCell>
                      <Badge variant={t.status === 'ACTIVE' ? 'outline' : 'destructive'}
                        className={t.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : ''}>
                        {t.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{t.invoiceCount}</TableCell>
                    <TableCell className="text-right tabular-nums">{t.itemCount}</TableCell>
                    <TableCell className="text-right tabular-nums">{t.ledgerCount}</TableCell>
                    <TableCell className="text-right tabular-nums">{t.dbSizeKb >= 1024 ? `${(t.dbSizeKb / 1024).toFixed(1)} MB` : `${t.dbSizeKb} KB`}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {t.daysLeft !== null ? (
                        <span className={t.daysLeft <= 7 ? 'text-destructive font-semibold' : t.daysLeft <= 30 ? 'text-[var(--color-warning)]' : ''}>
                          {t.daysLeft}
                        </span>
                      ) : '—'}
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
