'use client';

import { useState } from 'react';
import { Landmark, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface GroupedLedger { name: string; code: string; amount: number; }
interface LedgerGroup { groupName: string; ledgers: GroupedLedger[]; total: number; }
interface BSData {
  assets: { groups: LedgerGroup[]; total: number };
  liabilities: { groups: LedgerGroup[]; total: number };
  capital: { groups: LedgerGroup[]; total: number; retainedProfit: number };
  totalAssets: number;
  totalLiabilitiesAndCapital: number;
}

const fmt = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function GroupCard({ title, groups, total, extraLine }: { title: string; groups: LedgerGroup[]; total: number; extraLine?: { label: string; amount: number } }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {groups.length === 0 && !extraLine && (
          <p className="text-sm text-muted-foreground py-4 text-center">No entries.</p>
        )}
        {groups.map((g) => (
          <div key={g.groupName}>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">{g.groupName}</p>
            {g.ledgers.map((l) => (
              <div key={l.code} className="flex justify-between py-1 text-sm">
                <span className="text-muted-foreground">{l.name}</span>
                <span className="tabular-nums">₹{fmt(l.amount)}</span>
              </div>
            ))}
            <div className="flex justify-between py-1 text-sm font-medium border-t mt-1">
              <span>{g.groupName} Total</span>
              <span className="tabular-nums">₹{fmt(g.total)}</span>
            </div>
          </div>
        ))}
        {extraLine && Math.abs(extraLine.amount) >= 0.01 && (
          <div>
            <div className="flex justify-between py-1 text-sm font-medium">
              <span>{extraLine.label}</span>
              <span className="tabular-nums">₹{fmt(extraLine.amount)}</span>
            </div>
          </div>
        )}
        <div className="flex justify-between pt-3 border-t-2 text-base font-semibold">
          <span>Total {title}</span>
          <span className="tabular-nums">₹{fmt(total)}</span>
        </div>
      </CardContent>
    </Card>
  );
}

export default function BalanceSheetPage() {
  const [asOfDate, setAsOfDate] = useState(new Date().toISOString().slice(0, 10));
  const [data, setData] = useState<BSData | null>(null);
  const [loading, setLoading] = useState(false);

  async function generate() {
    setLoading(true);
    try {
      const res = await fetch(`/api/reports/balance-sheet?asOfDate=${asOfDate}`);
      if (res.ok) setData(await res.json());
    } finally { setLoading(false); }
  }

  const diff = data ? Math.abs(data.totalAssets - data.totalLiabilitiesAndCapital) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Balance Sheet</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Assets, Liabilities and Capital as of a date</p>
        </div>
        <div className="flex items-center gap-2">
          <Input type="date" value={asOfDate} onChange={(e) => setAsOfDate(e.target.value)} className="w-40" />
          <Button onClick={generate} disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Landmark className="w-4 h-4 mr-1" />}
            Generate
          </Button>
        </div>
      </div>

      {data && (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card><CardContent className="pt-4">
              <p className="text-xs text-muted-foreground">Total Assets</p>
              <p className="text-2xl font-semibold tabular-nums mt-1">₹{fmt(data.totalAssets)}</p>
            </CardContent></Card>
            <Card><CardContent className="pt-4">
              <p className="text-xs text-muted-foreground">Liabilities & Capital</p>
              <p className="text-2xl font-semibold tabular-nums mt-1">₹{fmt(data.totalLiabilitiesAndCapital)}</p>
            </CardContent></Card>
            <Card><CardContent className="pt-4">
              <p className="text-xs text-muted-foreground">Difference</p>
              <p className={`text-2xl font-semibold tabular-nums mt-1 ${diff < 0.01 ? 'text-green-600' : 'text-red-600'}`}>
                ₹{fmt(diff)}
              </p>
            </CardContent></Card>
          </div>

          {/* Two-column layout */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <GroupCard title="Assets" groups={data.assets.groups} total={data.totalAssets} />
            <div className="space-y-6">
              <GroupCard title="Liabilities" groups={data.liabilities.groups} total={data.liabilities.total} />
              <GroupCard
                title="Capital"
                groups={data.capital.groups}
                total={data.capital.total}
                extraLine={data.capital.retainedProfit !== 0 ? { label: 'Retained Profit (P&L)', amount: data.capital.retainedProfit } : undefined}
              />
            </div>
          </div>
        </>
      )}

      {!data && !loading && (
        <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">
          Select a date and click Generate to view the Balance Sheet.
        </CardContent></Card>
      )}
    </div>
  );
}
