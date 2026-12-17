'use client';

import { useState } from 'react';
import { Scale, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';

interface LedgerBalance {
  ledgerId: string; ledgerName: string; ledgerCode: string; groupName: string;
  category: string; closingDebit: number; closingCredit: number;
}

const fmt = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function fyStart(): string {
  const now = new Date();
  const year = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  return `${year}-04-01`;
}

export default function TrialBalancePage() {
  const [fromDate, setFromDate] = useState(fyStart);
  const [toDate, setToDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [data, setData] = useState<LedgerBalance[] | null>(null);
  const [loading, setLoading] = useState(false);

  async function generate() {
    setLoading(true);
    try {
      const res = await fetch(`/api/reports/trial-balance?fromDate=${fromDate}&toDate=${toDate}`);
      if (res.ok) setData(await res.json());
    } finally { setLoading(false); }
  }

  const totalDebit = data?.reduce((s, b) => s + b.closingDebit, 0) ?? 0;
  const totalCredit = data?.reduce((s, b) => s + b.closingCredit, 0) ?? 0;
  const diff = Math.abs(totalDebit - totalCredit);

  // Group by groupName
  const groups: Record<string, LedgerBalance[]> = {};
  data?.forEach(b => {
    if (!groups[b.groupName]) groups[b.groupName] = [];
    groups[b.groupName].push(b);
  });
  const sortedGroups = Object.keys(groups).sort();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Trial Balance</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Ledger-wise debit and credit balances for the period</p>
        </div>
        <div className="flex items-end gap-3">
          <div className="space-y-1">
            <Label className="text-xs">From</Label>
            <Input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} className="w-36" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">To</Label>
            <Input type="date" value={toDate} onChange={e => setToDate(e.target.value)} className="w-36" />
          </div>
          <Button onClick={generate} disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Scale className="w-4 h-4 mr-1" />}
            Generate
          </Button>
        </div>
      </div>

      {data && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card><CardContent className="pt-4">
              <p className="text-xs text-muted-foreground">Total Debit</p>
              <p className="text-2xl font-semibold tabular-nums mt-1">₹{fmt(totalDebit)}</p>
            </CardContent></Card>
            <Card><CardContent className="pt-4">
              <p className="text-xs text-muted-foreground">Total Credit</p>
              <p className="text-2xl font-semibold tabular-nums mt-1">₹{fmt(totalCredit)}</p>
            </CardContent></Card>
            <Card><CardContent className="pt-4">
              <p className="text-xs text-muted-foreground">Difference</p>
              <p className={`text-2xl font-semibold tabular-nums mt-1 ${diff < 0.01 ? 'text-green-600' : 'text-red-600'}`}>
                ₹{fmt(diff)}
              </p>
            </CardContent></Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Trial Balance</CardTitle>
            </CardHeader>
            <CardContent>
              {data.length === 0 ? (
                <p className="text-sm text-muted-foreground py-8 text-center">No ledger balances found for this period.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Code</TableHead>
                      <TableHead className="text-xs">Ledger Name</TableHead>
                      <TableHead className="text-xs">Group</TableHead>
                      <TableHead className="text-xs text-right">Debit (₹)</TableHead>
                      <TableHead className="text-xs text-right">Credit (₹)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedGroups.map(group => {
                      const items = groups[group];
                      const groupDebit = items.reduce((s, b) => s + b.closingDebit, 0);
                      const groupCredit = items.reduce((s, b) => s + b.closingCredit, 0);
                      return (
                        <>{/* Fragment key on the group subtotal row */}
                          {items.map(b => (
                            <TableRow key={b.ledgerId}>
                              <TableCell className="font-mono text-sm text-primary">{b.ledgerCode}</TableCell>
                              <TableCell className="text-sm">{b.ledgerName}</TableCell>
                              <TableCell className="text-sm text-muted-foreground">{b.groupName}</TableCell>
                              <TableCell className="text-sm text-right tabular-nums">{b.closingDebit > 0 ? `₹${fmt(b.closingDebit)}` : ''}</TableCell>
                              <TableCell className="text-sm text-right tabular-nums">{b.closingCredit > 0 ? `₹${fmt(b.closingCredit)}` : ''}</TableCell>
                            </TableRow>
                          ))}
                          <TableRow key={`subtotal-${group}`} className="bg-muted/40">
                            <TableCell colSpan={3} className="text-sm font-semibold">{group} Subtotal</TableCell>
                            <TableCell className="text-sm text-right tabular-nums font-semibold">{groupDebit > 0 ? `₹${fmt(groupDebit)}` : ''}</TableCell>
                            <TableCell className="text-sm text-right tabular-nums font-semibold">{groupCredit > 0 ? `₹${fmt(groupCredit)}` : ''}</TableCell>
                          </TableRow>
                        </>
                      );
                    })}
                    <TableRow className="bg-primary/5 border-t-2">
                      <TableCell colSpan={3} className="text-sm font-bold">Grand Total</TableCell>
                      <TableCell className="text-sm text-right tabular-nums font-bold">₹{fmt(totalDebit)}</TableCell>
                      <TableCell className="text-sm text-right tabular-nums font-bold">₹{fmt(totalCredit)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {!data && !loading && (
        <Card>
          <CardContent className="py-12">
            <p className="text-sm text-muted-foreground text-center">Select a date range and click Generate to view the Trial Balance.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
