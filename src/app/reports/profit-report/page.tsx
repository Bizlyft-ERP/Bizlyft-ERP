'use client';

import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, Loader2, IndianRupee, BarChart3, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';

interface DocRow {
  id: string; docNumber: string; docDate: string; customerName: string;
  subtotal: number; grandTotal: number; totalProfit: number; margin: number; itemCount: number;
}
interface ItemRow {
  itemId: string; itemName: string; totalQty: number; totalRevenue: number;
  totalCost: number; totalProfit: number; margin: number;
}
interface ReportData {
  totalRevenue: number; totalProfit: number; totalGrand: number;
  overallMargin: number; invoiceCount: number;
  documentSummary: DocRow[]; itemSummary: ItemRow[];
}

const fmt = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function fyStart(): string {
  const now = new Date();
  const year = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  return `${year}-04-01`;
}

export default function ProfitReportPage() {
  const [fromDate, setFromDate] = useState(fyStart);
  const [toDate, setToDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<'documents' | 'items'>('documents');
  const [customerId, setCustomerId] = useState('');
  const [itemId, setItemId] = useState('');
  const [customers, setCustomers] = useState<{ id: string; name: string }[]>([]);
  const [items, setItems] = useState<{ id: string; sku: string; name: string }[]>([]);

  useEffect(() => {
    fetch('/api/ledgers?type=CUSTOMER').then(r => r.ok ? r.json() : []).then(setCustomers);
    fetch('/api/items').then(r => r.ok ? r.json() : []).then(setItems);
  }, []);

  async function generate() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ fromDate, toDate });
      if (customerId) params.set('customerId', customerId);
      if (itemId) params.set('itemId', itemId);
      const res = await fetch(`/api/reports/profit-report?${params}`);
      if (res.ok) setData(await res.json());
    } finally { setLoading(false); }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Profit Report</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Actual profit analysis from sales invoices with stored cost prices.</p>
      </div>

      <Card>
        <CardContent className="pt-5">
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">From Date</Label>
              <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-40" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">To Date</Label>
              <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="w-40" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Customer</Label>
              <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}
                className="flex h-9 w-48 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs">
                <option value="">All Customers</option>
                {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Item</Label>
              <select value={itemId} onChange={(e) => setItemId(e.target.value)}
                className="flex h-9 w-48 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs">
                <option value="">All Items</option>
                {items.map(i => <option key={i.id} value={i.id}>{i.sku} — {i.name}</option>)}
              </select>
            </div>
            <Button onClick={generate} disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <BarChart3 className="w-4 h-4" />}
              Generate
            </Button>
          </div>
        </CardContent>
      </Card>

      {data && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <SummaryCard label="Invoices" value={String(data.invoiceCount)} icon={<BarChart3 className="w-4 h-4" />} />
            <SummaryCard label="Total Revenue" value={`₹${fmt(data.totalRevenue)}`} icon={<IndianRupee className="w-4 h-4" />} />
            <SummaryCard label="Grand Total (incl. GST)" value={`₹${fmt(data.totalGrand)}`} icon={<IndianRupee className="w-4 h-4" />} />
            <SummaryCard label="Total Profit" value={`₹${fmt(data.totalProfit)}`}
              icon={data.totalProfit >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
              className={data.totalProfit >= 0 ? 'text-emerald-600' : 'text-red-500'} />
            <SummaryCard label="Overall Margin" value={`${data.overallMargin.toFixed(1)}%`}
              icon={data.overallMargin >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
              className={data.overallMargin >= 0 ? 'text-emerald-600' : 'text-red-500'} />
          </div>

          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-sm">Profit Details</CardTitle>
              <div className="inline-flex p-0.5 rounded-lg bg-muted">
                {(['documents', 'items'] as const).map((v) => (
                  <button key={v} type="button" onClick={() => setView(v)}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${view === v ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground'}`}>
                    {v === 'documents' ? 'By Invoice' : 'By Item'}
                  </button>
                ))}
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {view === 'documents' ? (
                data.documentSummary.length === 0 ? (
                  <div className="p-10 text-center text-sm text-muted-foreground">No invoices with profit data in this period.</div>
                ) : (
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead>Invoice #</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead className="text-right">Revenue (₹)</TableHead>
                      <TableHead className="text-right">Profit (₹)</TableHead>
                      <TableHead className="text-right">Margin %</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {data.documentSummary.map((d) => (
                        <TableRow key={d.id}>
                          <TableCell className="font-mono text-xs text-primary font-medium">{d.docNumber}</TableCell>
                          <TableCell className="text-sm">{new Date(d.docDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}</TableCell>
                          <TableCell className="font-medium">{d.customerName}</TableCell>
                          <TableCell className="text-right tabular-nums">₹{fmt(d.subtotal)}</TableCell>
                          <TableCell className={`text-right tabular-nums font-medium ${d.totalProfit >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                            ₹{fmt(d.totalProfit)}
                          </TableCell>
                          <TableCell className={`text-right tabular-nums ${d.margin >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                            {d.margin.toFixed(1)}%
                          </TableCell>
                        </TableRow>
                      ))}
                      <TableRow className="border-t-2 font-semibold">
                        <TableCell colSpan={3}>Total</TableCell>
                        <TableCell className="text-right tabular-nums">₹{fmt(data.totalRevenue)}</TableCell>
                        <TableCell className={`text-right tabular-nums ${data.totalProfit >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                          ₹{fmt(data.totalProfit)}
                        </TableCell>
                        <TableCell className={`text-right tabular-nums ${data.overallMargin >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                          {data.overallMargin.toFixed(1)}%
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                )
              ) : (
                data.itemSummary.length === 0 ? (
                  <div className="p-10 text-center text-sm text-muted-foreground">No item-level profit data in this period.</div>
                ) : (
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead>Item</TableHead>
                      <TableHead className="text-right">Qty Sold</TableHead>
                      <TableHead className="text-right">Revenue (₹)</TableHead>
                      <TableHead className="text-right">Cost (₹)</TableHead>
                      <TableHead className="text-right">Profit (₹)</TableHead>
                      <TableHead className="text-right">Margin %</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {data.itemSummary.map((i) => (
                        <TableRow key={i.itemId}>
                          <TableCell className="font-medium flex items-center gap-2">
                            <Package className="w-3.5 h-3.5 text-muted-foreground" />
                            {i.itemName}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">{i.totalQty}</TableCell>
                          <TableCell className="text-right tabular-nums">₹{fmt(i.totalRevenue)}</TableCell>
                          <TableCell className="text-right tabular-nums text-muted-foreground">₹{fmt(i.totalCost)}</TableCell>
                          <TableCell className={`text-right tabular-nums font-medium ${i.totalProfit >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                            ₹{fmt(i.totalProfit)}
                          </TableCell>
                          <TableCell className={`text-right tabular-nums ${i.margin >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                            {i.margin.toFixed(1)}%
                          </TableCell>
                        </TableRow>
                      ))}
                      <TableRow className="border-t-2 font-semibold">
                        <TableCell colSpan={2}>Total</TableCell>
                        <TableCell className="text-right tabular-nums">
                          ₹{fmt(data.itemSummary.reduce((s, i) => s + i.totalRevenue, 0))}
                        </TableCell>
                        <TableCell className="text-right tabular-nums text-muted-foreground">
                          ₹{fmt(data.itemSummary.reduce((s, i) => s + i.totalCost, 0))}
                        </TableCell>
                        <TableCell className={`text-right tabular-nums ${data.totalProfit >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                          ₹{fmt(data.totalProfit)}
                        </TableCell>
                        <TableCell className={`text-right tabular-nums ${data.overallMargin >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                          {data.overallMargin.toFixed(1)}%
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                )
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function SummaryCard({ label, value, icon, className }: { label: string; value: string; icon: React.ReactNode; className?: string }) {
  return (
    <Card>
      <CardContent className="pt-4 pb-3">
        <div className="flex items-center gap-2 text-muted-foreground mb-1">
          {icon}
          <span className="text-xs">{label}</span>
        </div>
        <div className={`text-lg font-semibold tabular-nums ${className || ''}`}>{value}</div>
      </CardContent>
    </Card>
  );
}
