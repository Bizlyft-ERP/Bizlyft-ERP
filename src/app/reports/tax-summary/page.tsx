'use client';

import React, { useEffect, useState } from 'react';
import { TrendingUp, Calculator } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { TableSkeleton } from '@/components/TableSkeleton';

interface MonthRow { month: number; year: number; label: string; outputTax: number; inputTax: number; netPayable: number; }
interface QuarterRow { quarter: string; outputTax: number; inputTax: number; netPayable: number; }
interface Report {
  financialYear: string;
  months: MonthRow[];
  quarters: QuarterRow[];
  annualTotal: { outputTax: number; inputTax: number; netPayable: number };
}

function fyOptions(): { value: number; label: string }[] {
  const now = new Date();
  const current = now.getMonth() + 1 >= 4 ? now.getFullYear() : now.getFullYear() - 1;
  const opts = [];
  for (let y = current - 2; y <= current + 1; y++) {
    opts.push({ value: y, label: `${y}-${String(y + 1).slice(2)}` });
  }
  return opts;
}

function NetCell({ value }: { value: number }) {
  const cls = value < 0 ? 'text-[var(--color-success)]' : value > 0 ? 'text-destructive' : '';
  return <span className={cls}>₹{Math.abs(value).toFixed(2)}{value < 0 ? ' (R)' : ''}</span>;
}

export default function TaxSummaryPage() {
  const [fyYear, setFyYear] = useState(0);
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const now = new Date();
    setFyYear(now.getMonth() + 1 >= 4 ? now.getFullYear() : now.getFullYear() - 1);
    setReady(true);
  }, []);

  async function loadReport(y: number) {
    if (!y) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/reports/tax-summary?year=${y}`);
      if (res.ok) setReport(await res.json());
    } finally { setLoading(false); }
  }

  useEffect(() => { if (ready) loadReport(fyYear); }, [fyYear, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const annual = report?.annualTotal;
  const avgMonthly = annual ? annual.netPayable / 12 : 0;

  const quarterEndMonths = [6, 9, 12, 3];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tax Summary</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Monthly &amp; quarterly GST liability overview</p>
        </div>
        <div className="flex items-center gap-2">
          <select value={fyYear} onChange={(e) => setFyYear(Number(e.target.value))}
            className="flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs">
            {fyOptions().map((o) => <option key={o.value} value={o.value}>FY {o.label}</option>)}
          </select>
          <Button variant="outline" onClick={() => loadReport(fyYear)}>
            <TrendingUp className="w-3.5 h-3.5" /> Refresh
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">Annual Output Tax</div>
            <div className="text-2xl font-semibold tabular-nums mt-1">₹{(annual?.outputTax ?? 0).toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">Annual Input Tax (ITC)</div>
            <div className="text-2xl font-semibold tabular-nums mt-1">₹{(annual?.inputTax ?? 0).toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">Net Payable</div>
            <div className="text-2xl font-semibold tabular-nums mt-1">
              {annual ? <NetCell value={annual.netPayable} /> : '₹0.00'}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">Avg Monthly Liability</div>
            <div className="text-2xl font-semibold tabular-nums mt-1">
              {annual ? <NetCell value={Number(avgMonthly.toFixed(2))} /> : '₹0.00'}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-sm flex items-center gap-2">
            <Calculator className="w-4 h-4" /> Monthly &amp; Quarterly Breakdown
          </CardTitle>
          <Badge variant="secondary">FY {report?.financialYear ?? `${fyYear}-${String(fyYear + 1).slice(2)}`}</Badge>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4"><TableSkeleton rows={16} columns={4} /></div>
          ) : !report ? (
            <div className="p-12 text-center space-y-2">
              <TrendingUp className="w-8 h-8 text-muted-foreground mx-auto" />
              <div className="text-sm font-medium">No data</div>
              <div className="text-sm text-muted-foreground">No tax data for the selected financial year.</div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Period</TableHead>
                  <TableHead className="text-right">Output Tax (₹)</TableHead>
                  <TableHead className="text-right">Input Tax / ITC (₹)</TableHead>
                  <TableHead className="text-right">Net Payable (₹)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.months.map((row, idx) => {
                  const qIdx = quarterEndMonths.indexOf(row.month);
                  const quarter = qIdx !== -1 ? report.quarters[qIdx] : null;
                  return (
                    <React.Fragment key={`m-${row.month}-${row.year}`}>
                      <TableRow>
                        <TableCell>{row.label} {row.year}</TableCell>
                        <TableCell className="text-right tabular-nums">₹{row.outputTax.toFixed(2)}</TableCell>
                        <TableCell className="text-right tabular-nums">₹{row.inputTax.toFixed(2)}</TableCell>
                        <TableCell className="text-right tabular-nums"><NetCell value={row.netPayable} /></TableCell>
                      </TableRow>
                      {quarter && (
                        <TableRow className="bg-muted/50 font-semibold">
                          <TableCell>{quarter.quarter} Subtotal</TableCell>
                          <TableCell className="text-right tabular-nums">₹{quarter.outputTax.toFixed(2)}</TableCell>
                          <TableCell className="text-right tabular-nums">₹{quarter.inputTax.toFixed(2)}</TableCell>
                          <TableCell className="text-right tabular-nums"><NetCell value={quarter.netPayable} /></TableCell>
                        </TableRow>
                      )}
                    </React.Fragment>
                  );
                })}
                <TableRow className="bg-primary/5 font-bold border-t-2">
                  <TableCell>Annual Total</TableCell>
                  <TableCell className="text-right tabular-nums">₹{report.annualTotal.outputTax.toFixed(2)}</TableCell>
                  <TableCell className="text-right tabular-nums">₹{report.annualTotal.inputTax.toFixed(2)}</TableCell>
                  <TableCell className="text-right tabular-nums"><NetCell value={report.annualTotal.netPayable} /></TableCell>
                </TableRow>
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
