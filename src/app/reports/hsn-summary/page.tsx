'use client';

import { useEffect, useState } from 'react';
import { BarChart3, FileSpreadsheet, Package } from 'lucide-react';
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

interface HsnRow {
  hsnCode: string;
  description: string;
  quantity: number;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalTax: number;
}
interface Report {
  month: number;
  year: number;
  rows: HsnRow[];
  totalTaxable: number;
  totalTax: number;
  totalQty: number;
}

export default function HsnSummaryPage() {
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
      const res = await fetch(`/api/reports/hsn-summary?month=${m}&year=${y}`);
      if (res.ok) setReport(await res.json());
    } finally { setLoading(false); }
  }

  useEffect(() => { if (ready) loadReport(month, year); }, [month, year, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">HSN-Wise Summary</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Outward supplies grouped by HSN/SAC code</p>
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
            <div className="text-xs text-muted-foreground">HSN Codes</div>
            <div className="text-2xl font-semibold tabular-nums mt-1">{report?.rows.length ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">Total Quantity</div>
            <div className="text-2xl font-semibold tabular-nums mt-1">{(report?.totalQty ?? 0).toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">Total Taxable</div>
            <div className="text-2xl font-semibold tabular-nums mt-1">₹{(report?.totalTaxable ?? 0).toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">Total Tax</div>
            <div className="text-2xl font-semibold tabular-nums mt-1 text-primary">₹{(report?.totalTax ?? 0).toFixed(2)}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-sm flex items-center gap-2">
            <Package className="w-4 h-4" /> HSN/SAC Breakdown
          </CardTitle>
          <Badge variant="secondary">{MONTHS.find((m) => m.value === month)?.label} {year}</Badge>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4"><TableSkeleton rows={5} columns={8} /></div>
          ) : !report || report.rows.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <FileSpreadsheet className="w-8 h-8 text-muted-foreground mx-auto" />
              <div className="text-sm font-medium">No data found</div>
              <div className="text-sm text-muted-foreground">No Sales Invoices for the selected period.</div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>HSN/SAC Code</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Taxable (₹)</TableHead>
                  <TableHead className="text-right">CGST (₹)</TableHead>
                  <TableHead className="text-right">SGST (₹)</TableHead>
                  <TableHead className="text-right">IGST (₹)</TableHead>
                  <TableHead className="text-right">Total Tax (₹)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.rows.map((row) => (
                  <TableRow key={row.hsnCode}>
                    <TableCell><Badge variant="secondary">{row.hsnCode}</Badge></TableCell>
                    <TableCell className="max-w-[200px] truncate">{row.description}</TableCell>
                    <TableCell className="text-right tabular-nums">{row.quantity}</TableCell>
                    <TableCell className="text-right tabular-nums">₹{row.taxable.toFixed(2)}</TableCell>
                    <TableCell className="text-right tabular-nums">₹{row.cgst.toFixed(2)}</TableCell>
                    <TableCell className="text-right tabular-nums">₹{row.sgst.toFixed(2)}</TableCell>
                    <TableCell className="text-right tabular-nums">₹{row.igst.toFixed(2)}</TableCell>
                    <TableCell className="text-right tabular-nums font-semibold">₹{row.totalTax.toFixed(2)}</TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/50 font-semibold">
                  <TableCell>Total</TableCell>
                  <TableCell />
                  <TableCell className="text-right tabular-nums">{report.totalQty.toFixed(2)}</TableCell>
                  <TableCell className="text-right tabular-nums">₹{report.totalTaxable.toFixed(2)}</TableCell>
                  <TableCell className="text-right tabular-nums">₹{report.rows.reduce((s, r) => s + r.cgst, 0).toFixed(2)}</TableCell>
                  <TableCell className="text-right tabular-nums">₹{report.rows.reduce((s, r) => s + r.sgst, 0).toFixed(2)}</TableCell>
                  <TableCell className="text-right tabular-nums">₹{report.rows.reduce((s, r) => s + r.igst, 0).toFixed(2)}</TableCell>
                  <TableCell className="text-right tabular-nums text-primary">₹{report.totalTax.toFixed(2)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
