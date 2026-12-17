'use client';

import { useEffect, useState } from 'react';
import { BookOpen, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';

interface LedgerOption { id: string; name: string; code: string; groupName: string; }
interface Transaction {
  date: string; voucherType: string; voucherNumber: string; particulars: string;
  debit: number; credit: number; runningBalance: number; balanceType: 'DR' | 'CR';
}
interface StatementData {
  ledger: { name: string; code: string; groupName: string; openingBalance: number; openingBalanceType: string };
  transactions: Transaction[];
}

const fmt = (n: number | string) => Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });

function fyStart() {
  const now = new Date();
  const year = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  return `${year}-04-01`;
}

export default function LedgerStatementPage() {
  const [ledgers, setLedgers] = useState<LedgerOption[]>([]);
  const [ledgerId, setLedgerId] = useState('');
  const [fromDate, setFromDate] = useState(fyStart());
  const [toDate, setToDate] = useState(new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<StatementData | null>(null);

  useEffect(() => {
    fetch('/api/ledgers').then(r => r.ok ? r.json() : []).then(setLedgers);
  }, []);

  async function generate() {
    if (!ledgerId) return;
    setLoading(true); setData(null);
    try {
      const res = await fetch(`/api/reports/ledger-statement?ledgerId=${ledgerId}&fromDate=${fromDate}&toDate=${toDate}`);
      if (res.ok) setData(await res.json());
    } finally { setLoading(false); }
  }

  const closingBalance = data?.transactions.length
    ? data.transactions[data.transactions.length - 1]
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Ledger Statement</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Transaction-wise detail for any ledger account</p>
      </div>

      {/* Filter bar */}
      <Card>
        <CardContent className="pt-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="space-y-1.5">
              <Label className="text-xs">Ledger Account *</Label>
              <select value={ledgerId} onChange={e => setLedgerId(e.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs">
                <option value="">-- Select Ledger --</option>
                {ledgers.map(l => <option key={l.id} value={l.id}>{l.name} ({l.groupName})</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">From Date</Label>
              <Input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">To Date</Label>
              <Input type="date" value={toDate} onChange={e => setToDate(e.target.value)} />
            </div>
            <Button onClick={generate} disabled={!ledgerId || loading}>
              {loading ? <><Loader2 className="w-4 h-4 animate-spin mr-1" /> Generating...</> : 'Generate'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Summary */}
      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <Card><CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Ledger</p>
            <p className="text-lg font-semibold mt-1 truncate">{data.ledger.name}</p>
          </CardContent></Card>
          <Card><CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Group</p>
            <p className="text-lg font-semibold mt-1">{data.ledger.groupName}</p>
          </CardContent></Card>
          <Card><CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Opening Balance</p>
            <p className="text-lg font-semibold tabular-nums mt-1">
              ₹{fmt(data.ledger.openingBalance)} <span className="text-xs text-muted-foreground">{data.ledger.openingBalanceType}</span>
            </p>
          </CardContent></Card>
          <Card><CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Closing Balance</p>
            <p className="text-lg font-semibold tabular-nums mt-1">
              {closingBalance ? <>₹{fmt(closingBalance.runningBalance)} <span className="text-xs text-muted-foreground">{closingBalance.balanceType}</span></> : '₹0.00'}
            </p>
          </CardContent></Card>
        </div>
      )}

      {/* Transactions */}
      {data && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            {data.transactions.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">No transactions in this period.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">Date</TableHead>
                    <TableHead className="text-xs">Type</TableHead>
                    <TableHead className="text-xs">Voucher No.</TableHead>
                    <TableHead className="text-xs">Particulars</TableHead>
                    <TableHead className="text-xs text-right">Debit (₹)</TableHead>
                    <TableHead className="text-xs text-right">Credit (₹)</TableHead>
                    <TableHead className="text-xs text-right">Balance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {/* Opening balance row */}
                  <TableRow className="bg-muted/30">
                    <TableCell className="text-sm tabular-nums">{fmtDate(fromDate)}</TableCell>
                    <TableCell className="text-sm" colSpan={3}>
                      <span className="font-medium">Opening Balance</span>
                    </TableCell>
                    <TableCell className="text-sm text-right tabular-nums">
                      {data.ledger.openingBalanceType === 'DR' ? `₹${fmt(data.ledger.openingBalance)}` : ''}
                    </TableCell>
                    <TableCell className="text-sm text-right tabular-nums">
                      {data.ledger.openingBalanceType === 'CR' ? `₹${fmt(data.ledger.openingBalance)}` : ''}
                    </TableCell>
                    <TableCell className="text-sm text-right tabular-nums font-medium">
                      ₹{fmt(data.ledger.openingBalance)} <span className="text-xs text-muted-foreground">{data.ledger.openingBalanceType}</span>
                    </TableCell>
                  </TableRow>

                  {data.transactions.map((t, i) => (
                    <TableRow key={i}>
                      <TableCell className="text-sm tabular-nums">{fmtDate(t.date)}</TableCell>
                      <TableCell><Badge variant="outline" className="text-xs">{t.voucherType}</Badge></TableCell>
                      <TableCell className="text-sm font-mono text-primary">{t.voucherNumber}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{t.particulars}</TableCell>
                      <TableCell className="text-sm text-right tabular-nums">{t.debit > 0 ? `₹${fmt(t.debit)}` : ''}</TableCell>
                      <TableCell className="text-sm text-right tabular-nums">{t.credit > 0 ? `₹${fmt(t.credit)}` : ''}</TableCell>
                      <TableCell className={`text-sm text-right tabular-nums font-medium ${t.balanceType === 'DR' ? 'text-green-700 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                        ₹{fmt(t.runningBalance)} {t.balanceType}
                      </TableCell>
                    </TableRow>
                  ))}

                  {/* Closing balance row */}
                  {closingBalance && (
                    <TableRow className="bg-muted/30 font-semibold">
                      <TableCell className="text-sm">{fmtDate(toDate)}</TableCell>
                      <TableCell className="text-sm" colSpan={3}>Closing Balance</TableCell>
                      <TableCell className="text-sm text-right tabular-nums">
                        ₹{fmt(data.transactions.reduce((s, t) => s + t.debit, 0))}
                      </TableCell>
                      <TableCell className="text-sm text-right tabular-nums">
                        ₹{fmt(data.transactions.reduce((s, t) => s + t.credit, 0))}
                      </TableCell>
                      <TableCell className={`text-sm text-right tabular-nums ${closingBalance.balanceType === 'DR' ? 'text-green-700 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                        ₹{fmt(closingBalance.runningBalance)} {closingBalance.balanceType}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
