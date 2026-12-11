'use client';

import { useEffect, useState } from 'react';
import { BarChart3, TrendingUp, TrendingDown } from 'lucide-react';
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

interface LiabilityRow {
  gstRate: number; outputTaxable: number; outputTax: number;
  inputTaxable: number; inputTax: number; netPayable: number;
}
interface Report {
  month: number; year: number; rows: LiabilityRow[];
  totalOutputTax: number; totalInputTax: number; netPayable: number;
}

export default function GSTR3BPage() {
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
      const res = await fetch(`/api/reports/gstr3b?month=${m}&year=${y}`);
      if (res.ok) setReport(await res.json());
    } finally { setLoading(false); }
  }

  useEffect(() => { if (ready) loadReport(month, year); }, [month, year, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">GSTR-3B Summary</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Net GST liability — Output tax minus Input tax credit</p>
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <TrendingUp className="w-3.5 h-3.5" /> Output Tax (Sales)
            </div>
            <div className="text-2xl font-semibold tabular-nums mt-1">₹{(report?.totalOutputTax ?? 0).toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <TrendingDown className="w-3.5 h-3.5" /> Input Tax Credit (Purchases)
            </div>
            <div className="text-2xl font-semibold tabular-nums mt-1 text-green-600">₹{(report?.totalInputTax ?? 0).toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card className={report && report.netPayable < 0 ? 'border-green-200' : ''}>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">Net GST Payable</div>
            <div className={`text-2xl font-semibold tabular-nums mt-1 ${report && report.netPayable < 0 ? 'text-green-600' : 'text-primary'}`}>
              ₹{(report?.netPayable ?? 0).toFixed(2)}
            </div>
            {report && report.netPayable < 0 && (
              <div className="text-xs text-green-600 mt-1">ITC surplus — carry forward</div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-sm flex items-center gap-2">
            <BarChart3 className="w-4 h-4" /> Rate-wise Liability Breakdown
          </CardTitle>
          <Badge variant="secondary">{MONTHS.find((m) => m.value === month)?.label} {year}</Badge>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">Loading report...</div>
          ) : !report || report.rows.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <BarChart3 className="w-8 h-8 text-muted-foreground mx-auto" />
              <div className="text-sm font-medium">No tax data</div>
              <div className="text-sm text-muted-foreground">No invoices found for the selected period.</div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>GST Rate</TableHead>
                  <TableHead className="text-right">Output Taxable (₹)</TableHead>
                  <TableHead className="text-right">Output Tax (₹)</TableHead>
                  <TableHead className="text-right">Input Taxable (₹)</TableHead>
                  <TableHead className="text-right">Input Tax (₹)</TableHead>
                  <TableHead className="text-right">Net Payable (₹)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.rows.map((row) => (
                  <TableRow key={row.gstRate}>
                    <TableCell><Badge variant="secondary">{row.gstRate}%</Badge></TableCell>
                    <TableCell className="text-right tabular-nums">₹{row.outputTaxable.toFixed(2)}</TableCell>
                    <TableCell className="text-right tabular-nums">₹{row.outputTax.toFixed(2)}</TableCell>
                    <TableCell className="text-right tabular-nums text-green-600">₹{row.inputTaxable.toFixed(2)}</TableCell>
                    <TableCell className="text-right tabular-nums text-green-600">₹{row.inputTax.toFixed(2)}</TableCell>
                    <TableCell className={`text-right tabular-nums font-semibold ${row.netPayable < 0 ? 'text-green-600' : ''}`}>
                      ₹{row.netPayable.toFixed(2)}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/50 font-semibold">
                  <TableCell>Total</TableCell>
                  <TableCell className="text-right tabular-nums">—</TableCell>
                  <TableCell className="text-right tabular-nums">₹{report.totalOutputTax.toFixed(2)}</TableCell>
                  <TableCell className="text-right tabular-nums text-green-600">—</TableCell>
                  <TableCell className="text-right tabular-nums text-green-600">₹{report.totalInputTax.toFixed(2)}</TableCell>
                  <TableCell className={`text-right tabular-nums text-lg ${report.netPayable < 0 ? 'text-green-600' : 'text-primary'}`}>
                    ₹{report.netPayable.toFixed(2)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
