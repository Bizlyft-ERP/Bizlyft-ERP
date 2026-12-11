'use client';

import { useEffect, useState } from 'react';
import { BarChart3, ShieldCheck, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { TableSkeleton } from '@/components/TableSkeleton';

const MONTHS = [
  { value: 4, label: 'April' }, { value: 5, label: 'May' }, { value: 6, label: 'June' },
  { value: 7, label: 'July' }, { value: 8, label: 'August' }, { value: 9, label: 'September' },
  { value: 10, label: 'October' }, { value: 11, label: 'November' }, { value: 12, label: 'December' },
  { value: 1, label: 'January' }, { value: 2, label: 'February' }, { value: 3, label: 'March' },
];

interface Invoice {
  docNumber: string;
  docDate: string;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
  matched: boolean;
}
interface Supplier {
  supplierName: string;
  supplierGstin: string;
  invoices: Invoice[];
  invoiceCount: number;
  totalTaxable: number;
  totalTax: number;
}
interface Report {
  month: number;
  year: number;
  totalInvoices: number;
  matchedCount: number;
  unmatchedCount: number;
  totalItc: number;
  suppliers: Supplier[];
}

export default function GSTR2ReconPage() {
  const [month, setMonth] = useState(0);
  const [year, setYear] = useState(0);
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const now = new Date();
    setMonth(now.getMonth() + 1);
    setYear(now.getFullYear());
    setReady(true);
  }, []);

  async function loadReport(m: number, y: number) {
    if (!m || !y) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/reports/gstr2-recon?month=${m}&year=${y}`);
      if (res.ok) setReport(await res.json());
    } finally { setLoading(false); }
  }

  useEffect(() => { if (ready) loadReport(month, year); }, [month, year, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const matchRate = report && report.totalInvoices > 0
    ? Math.round((report.matchedCount / report.totalInvoices) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">GSTR-2A/2B Reconciliation</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Purchase invoice ITC reconciliation by supplier GSTIN</p>
        </div>
        <div className="flex items-center gap-2">
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))}
            className="flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs">
            {MONTHS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
          <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))}
            className="flex h-9 w-20 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs tabular-nums" />
          <Button variant="outline" onClick={() => loadReport(month, year)}>
            <BarChart3 className="w-3.5 h-3.5" /> Refresh
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">Total Invoices</div>
            <div className="text-2xl font-semibold tabular-nums mt-1">{report?.totalInvoices ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-[var(--color-success)]" /> Matched (GSTIN)</div>
            <div className="text-2xl font-semibold tabular-nums mt-1 text-[var(--color-success)]">{report?.matchedCount ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground flex items-center gap-1"><AlertTriangle className="w-3 h-3 text-[var(--color-warning)]" /> Unmatched</div>
            <div className="text-2xl font-semibold tabular-nums mt-1 text-[var(--color-warning)]">{report?.unmatchedCount ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">Total ITC Claimable</div>
            <div className="text-2xl font-semibold tabular-nums mt-1 text-primary">₹{(report?.totalItc ?? 0).toFixed(2)}</div>
          </CardContent>
        </Card>
      </div>

      {matchRate > 0 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Match Rate</span>
              <span className="text-sm tabular-nums font-semibold">{matchRate}%</span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className="h-2 rounded-full transition-all"
                style={{
                  width: `${matchRate}%`,
                  backgroundColor: matchRate >= 80 ? 'var(--color-success)' : matchRate >= 50 ? 'var(--color-warning)' : 'var(--destructive)',
                }}
              />
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-sm flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" /> Supplier-wise Breakdown
          </CardTitle>
          <Badge variant="secondary">{MONTHS.find((m) => m.value === month)?.label} {year}</Badge>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4"><TableSkeleton rows={5} columns={7} /></div>
          ) : !report || report.suppliers.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <ShieldCheck className="w-8 h-8 text-muted-foreground mx-auto" />
              <div className="text-sm font-medium">No purchase invoices found</div>
              <div className="text-sm text-muted-foreground">No Purchase Invoices for the selected period.</div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Supplier</TableHead>
                  <TableHead>GSTIN</TableHead>
                  <TableHead className="text-center">Invoices</TableHead>
                  <TableHead className="text-right">Taxable (₹)</TableHead>
                  <TableHead className="text-right">Tax / ITC (₹)</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.suppliers.map((s) => (
                  <TableRow key={s.supplierGstin}>
                    <TableCell className="font-medium">{s.supplierName}</TableCell>
                    <TableCell className="font-mono text-xs">{s.supplierGstin === 'UNREGISTERED' ? '—' : s.supplierGstin}</TableCell>
                    <TableCell className="text-center tabular-nums">{s.invoiceCount}</TableCell>
                    <TableCell className="text-right tabular-nums">₹{s.totalTaxable.toFixed(2)}</TableCell>
                    <TableCell className="text-right tabular-nums">₹{s.totalTax.toFixed(2)}</TableCell>
                    <TableCell className="text-center">
                      {s.supplierGstin !== 'UNREGISTERED' ? (
                        <Badge variant="secondary" className="text-[var(--color-success)] border-[var(--color-success)]/30 bg-[var(--color-success)]/10">Matched</Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[var(--color-warning)] border-[var(--color-warning)]/30 bg-[var(--color-warning)]/10">Unregistered</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/50 font-semibold">
                  <TableCell>Total</TableCell>
                  <TableCell />
                  <TableCell className="text-center tabular-nums">{report.totalInvoices}</TableCell>
                  <TableCell className="text-right tabular-nums">₹{report.suppliers.reduce((s, r) => s + r.totalTaxable, 0).toFixed(2)}</TableCell>
                  <TableCell className="text-right tabular-nums text-primary">₹{report.totalItc.toFixed(2)}</TableCell>
                  <TableCell />
                </TableRow>
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
