'use client';

import { useEffect, useState } from 'react';
import { BarChart3, FileSpreadsheet, Download } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';

const MONTHS = [
  { value: 4, label: 'April' }, { value: 5, label: 'May' }, { value: 6, label: 'June' },
  { value: 7, label: 'July' }, { value: 8, label: 'August' }, { value: 9, label: 'September' },
  { value: 10, label: 'October' }, { value: 11, label: 'November' }, { value: 12, label: 'December' },
  { value: 1, label: 'January' }, { value: 2, label: 'February' }, { value: 3, label: 'March' },
];

interface GstRow { gstRate: number; taxable: number; cgst: number; sgst: number; igst: number; totalTax: number; }
interface Report { month: number; year: number; invoiceCount: number; b2bTotal: number; b2cTotal: number; rows: GstRow[]; }

export default function GSTR1Page() {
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
      const res = await fetch(`/api/reports/gstr1?month=${m}&year=${y}`);
      if (res.ok) setReport(await res.json());
    } finally { setLoading(false); }
  }

  useEffect(() => { if (ready) loadReport(month, year); }, [month, year, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const totalTaxable = report?.rows.reduce((s, r) => s + r.taxable, 0) ?? 0;
  const totalTax = report?.rows.reduce((s, r) => s + r.totalTax, 0) ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">GSTR-1 Summary</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Outward supplies — Sales Invoices grouped by GST rate</p>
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
          <Button variant="default" onClick={() => {
            const link = document.createElement('a');
            link.href = `/api/reports/gstr1/export?month=${month}&year=${year}`;
            link.download = `GSTR1_${String(month).padStart(2, '0')}${year}.json`;
            link.click();
            toast.success('GSTR-1 JSON exported');
          }}>
            <Download className="w-3.5 h-3.5" /> Export JSON
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">Invoices</div>
            <div className="text-2xl font-semibold tabular-nums mt-1">{report?.invoiceCount ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">B2B Sales</div>
            <div className="text-2xl font-semibold tabular-nums mt-1">₹{(report?.b2bTotal ?? 0).toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">B2C Sales</div>
            <div className="text-2xl font-semibold tabular-nums mt-1">₹{(report?.b2cTotal ?? 0).toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">Total Tax Collected</div>
            <div className="text-2xl font-semibold tabular-nums mt-1 text-primary">₹{totalTax.toFixed(2)}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-sm flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4" /> Tax Breakdown by GST Rate
          </CardTitle>
          <Badge variant="secondary">{MONTHS.find((m) => m.value === month)?.label} {year}</Badge>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">Loading report...</div>
          ) : !report || report.rows.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <BarChart3 className="w-8 h-8 text-muted-foreground mx-auto" />
              <div className="text-sm font-medium">No invoices found</div>
              <div className="text-sm text-muted-foreground">No Sales Invoices for the selected period.</div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>GST Rate</TableHead>
                  <TableHead className="text-right">Taxable Value (₹)</TableHead>
                  <TableHead className="text-right">CGST (₹)</TableHead>
                  <TableHead className="text-right">SGST (₹)</TableHead>
                  <TableHead className="text-right">IGST (₹)</TableHead>
                  <TableHead className="text-right">Total Tax (₹)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.rows.map((row) => (
                  <TableRow key={row.gstRate}>
                    <TableCell><Badge variant="secondary">{row.gstRate}%</Badge></TableCell>
                    <TableCell className="text-right tabular-nums">₹{row.taxable.toFixed(2)}</TableCell>
                    <TableCell className="text-right tabular-nums">₹{row.cgst.toFixed(2)}</TableCell>
                    <TableCell className="text-right tabular-nums">₹{row.sgst.toFixed(2)}</TableCell>
                    <TableCell className="text-right tabular-nums">₹{row.igst.toFixed(2)}</TableCell>
                    <TableCell className="text-right tabular-nums font-semibold">₹{row.totalTax.toFixed(2)}</TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/50 font-semibold">
                  <TableCell>Total</TableCell>
                  <TableCell className="text-right tabular-nums">₹{totalTaxable.toFixed(2)}</TableCell>
                  <TableCell className="text-right tabular-nums">₹{report.rows.reduce((s, r) => s + r.cgst, 0).toFixed(2)}</TableCell>
                  <TableCell className="text-right tabular-nums">₹{report.rows.reduce((s, r) => s + r.sgst, 0).toFixed(2)}</TableCell>
                  <TableCell className="text-right tabular-nums">₹{report.rows.reduce((s, r) => s + r.igst, 0).toFixed(2)}</TableCell>
                  <TableCell className="text-right tabular-nums text-primary">₹{totalTax.toFixed(2)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
