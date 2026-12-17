'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { TrendingUp, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';

interface PnLLedger {
  ledgerId: string; ledgerName: string; groupName: string; amount: number;
}
interface PnLData {
  income: PnLLedger[]; expense: PnLLedger[];
  totalIncome: number; totalExpense: number; netProfit: number;
}

const fmt = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function fyStart() {
  const now = new Date();
  const year = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  return `${year}-04-01`;
}

function groupByGroup(items: PnLLedger[]) {
  const map: Record<string, PnLLedger[]> = {};
  for (const i of items) {
    (map[i.groupName] ||= []).push(i);
  }
  return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
}

export default function ProfitLossPage() {
  const [fromDate, setFromDate] = useState(fyStart());
  const [toDate, setToDate] = useState(new Date().toISOString().slice(0, 10));
  const [data, setData] = useState<PnLData | null>(null);
  const [loading, setLoading] = useState(false);

  async function generate() {
    setLoading(true);
    try {
      const res = await fetch(`/api/reports/profit-loss?fromDate=${fromDate}&toDate=${toDate}`);
      if (!res.ok) { toast.error('Failed to generate report'); return; }
      setData(await res.json());
    } catch { toast.error('Network error'); }
    finally { setLoading(false); }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Profit & Loss</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Income and expense summary for the period</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="space-y-1">
            <Label className="text-xs">From</Label>
            <Input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} className="w-36" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">To</Label>
            <Input type="date" value={toDate} onChange={e => setToDate(e.target.value)} className="w-36" />
          </div>
          <Button onClick={generate} disabled={loading} className="mt-5">
            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <TrendingUp className="w-4 h-4 mr-1" />}
            Generate
          </Button>
        </div>
      </div>

      {data && (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card><CardContent className="pt-4">
              <p className="text-xs text-muted-foreground">Total Income</p>
              <p className="text-2xl font-semibold tabular-nums mt-1 text-green-600">₹{fmt(data.totalIncome)}</p>
            </CardContent></Card>
            <Card><CardContent className="pt-4">
              <p className="text-xs text-muted-foreground">Total Expenses</p>
              <p className="text-2xl font-semibold tabular-nums mt-1 text-red-600">₹{fmt(data.totalExpense)}</p>
            </CardContent></Card>
            <Card><CardContent className="pt-4">
              <p className="text-xs text-muted-foreground">{data.netProfit >= 0 ? 'Net Profit' : 'Net Loss'}</p>
              <p className={`text-2xl font-semibold tabular-nums mt-1 ${data.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                ₹{fmt(Math.abs(data.netProfit))}
              </p>
            </CardContent></Card>
          </div>

          {/* Two-column layout */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Income */}
            <Card>
              <CardHeader><CardTitle className="text-base text-green-700">Income</CardTitle></CardHeader>
              <CardContent>
                {data.income.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">No income entries.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs">Account</TableHead>
                        <TableHead className="text-xs text-right">Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {groupByGroup(data.income).map(([group, items]) => (
                        <GroupRows key={group} group={group} items={items} />
                      ))}
                      <TableRow className="font-semibold border-t-2">
                        <TableCell>Total Income</TableCell>
                        <TableCell className="text-right tabular-nums">₹{fmt(data.totalIncome)}</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            {/* Expenses */}
            <Card>
              <CardHeader><CardTitle className="text-base text-red-700">Expenses</CardTitle></CardHeader>
              <CardContent>
                {data.expense.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">No expense entries.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs">Account</TableHead>
                        <TableHead className="text-xs text-right">Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {groupByGroup(data.expense).map(([group, items]) => (
                        <GroupRows key={group} group={group} items={items} />
                      ))}
                      <TableRow className="font-semibold border-t-2">
                        <TableCell>Total Expenses</TableCell>
                        <TableCell className="text-right tabular-nums">₹{fmt(data.totalExpense)}</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Net line */}
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <span className="text-lg font-semibold">{data.netProfit >= 0 ? 'Net Profit' : 'Net Loss'}</span>
                <span className={`text-2xl font-bold tabular-nums ${data.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  ₹{fmt(Math.abs(data.netProfit))}
                </span>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {!data && !loading && (
        <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">
          Select a date range and click Generate to view the Profit & Loss statement.
        </CardContent></Card>
      )}
    </div>
  );
}

function GroupRows({ group, items }: { group: string; items: PnLLedger[] }) {
  const subtotal = items.reduce((s, i) => s + i.amount, 0);
  return (
    <>
      <TableRow className="bg-muted/30">
        <TableCell colSpan={2} className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{group}</TableCell>
      </TableRow>
      {items.map(i => (
        <TableRow key={i.ledgerId}>
          <TableCell className="text-sm pl-6">{i.ledgerName}</TableCell>
          <TableCell className="text-sm text-right tabular-nums">₹{fmt(i.amount)}</TableCell>
        </TableRow>
      ))}
      <TableRow>
        <TableCell className="text-xs font-medium pl-6 text-muted-foreground">Subtotal</TableCell>
        <TableCell className="text-xs text-right tabular-nums font-medium text-muted-foreground">₹{fmt(subtotal)}</TableCell>
      </TableRow>
    </>
  );
}
