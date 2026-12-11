'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';

interface AgingRow { name: string; current: number; days31_60: number; days61_90: number; days90plus: number; total: number; }
type AgingType = 'customer' | 'supplier';

export default function AgingPage() {
  const [type, setType] = useState<AgingType>('customer');
  const [rows, setRows] = useState<AgingRow[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadReport() {
    setLoading(true);
    try {
      const res = await fetch(`/api/reports/aging?type=${type}`);
      if (res.ok) {
        const data = await res.json();
        setRows(data.rows || []);
      }
    } finally { setLoading(false); }
  }

  useEffect(() => { loadReport(); }, [type]); // eslint-disable-line react-hooks/exhaustive-deps

  const totals = rows.reduce(
    (acc, r) => ({
      current: acc.current + r.current,
      days31_60: acc.days31_60 + r.days31_60,
      days61_90: acc.days61_90 + r.days61_90,
      days90plus: acc.days90plus + r.days90plus,
      total: acc.total + r.total,
    }),
    { current: 0, days31_60: 0, days61_90: 0, days90plus: 0, total: 0 }
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Credit Aging Report</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Outstanding amounts by aging buckets</p>
        </div>
        <Button variant="outline" onClick={loadReport}>
          <BarChart3 className="w-3.5 h-3.5" /> Refresh
        </Button>
      </div>

      <Tabs value={type} onValueChange={(v) => setType(v as AgingType)}>
        <TabsList>
          <TabsTrigger value="customer">Customer Aging (AR)</TabsTrigger>
          <TabsTrigger value="supplier">Supplier Aging (AP)</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">Current (0–30 days)</div>
            <div className="text-xl font-semibold tabular-nums mt-1 text-green-600">₹{totals.current.toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">31–60 days</div>
            <div className="text-xl font-semibold tabular-nums mt-1 text-yellow-600">₹{totals.days31_60.toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">61–90 days</div>
            <div className="text-xl font-semibold tabular-nums mt-1 text-orange-600">₹{totals.days61_90.toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">90+ days</div>
            <div className="text-xl font-semibold tabular-nums mt-1 text-red-600">₹{totals.days90plus.toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">Total Outstanding</div>
            <div className="text-xl font-semibold tabular-nums mt-1">₹{totals.total.toFixed(2)}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4" /> {type === 'customer' ? 'Customer' : 'Supplier'} Outstanding
          </CardTitle>
          <Badge variant="secondary">{rows.length} {type === 'customer' ? 'customers' : 'suppliers'}</Badge>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">Loading report...</div>
          ) : rows.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <BarChart3 className="w-8 h-8 text-muted-foreground mx-auto" />
              <div className="text-sm font-medium">No outstanding amounts</div>
              <div className="text-sm text-muted-foreground">
                All {type === 'customer' ? 'customer' : 'supplier'} invoices are settled.
              </div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{type === 'customer' ? 'Customer' : 'Supplier'}</TableHead>
                  <TableHead className="text-right">Current (₹)</TableHead>
                  <TableHead className="text-right">31–60 days (₹)</TableHead>
                  <TableHead className="text-right">61–90 days (₹)</TableHead>
                  <TableHead className="text-right">90+ days (₹)</TableHead>
                  <TableHead className="text-right">Total (₹)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.name}>
                    <TableCell className="font-medium">{row.name}</TableCell>
                    <TableCell className="text-right tabular-nums text-green-600">
                      {row.current > 0 ? `₹${row.current.toFixed(2)}` : '—'}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-yellow-600">
                      {row.days31_60 > 0 ? `₹${row.days31_60.toFixed(2)}` : '—'}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-orange-600">
                      {row.days61_90 > 0 ? `₹${row.days61_90.toFixed(2)}` : '—'}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-red-600">
                      {row.days90plus > 0 ? `₹${row.days90plus.toFixed(2)}` : '—'}
                    </TableCell>
                    <TableCell className="text-right tabular-nums font-semibold">₹{row.total.toFixed(2)}</TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/50 font-semibold">
                  <TableCell>Total</TableCell>
                  <TableCell className="text-right tabular-nums text-green-600">₹{totals.current.toFixed(2)}</TableCell>
                  <TableCell className="text-right tabular-nums text-yellow-600">₹{totals.days31_60.toFixed(2)}</TableCell>
                  <TableCell className="text-right tabular-nums text-orange-600">₹{totals.days61_90.toFixed(2)}</TableCell>
                  <TableCell className="text-right tabular-nums text-red-600">₹{totals.days90plus.toFixed(2)}</TableCell>
                  <TableCell className="text-right tabular-nums text-lg">₹{totals.total.toFixed(2)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
