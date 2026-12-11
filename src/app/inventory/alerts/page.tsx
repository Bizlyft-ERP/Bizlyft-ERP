'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, PackageX, TrendingUp, Bell } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { TableSkeleton } from '@/components/TableSkeleton';

interface Alert {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  currentStock: number;
  minStockLevel: number;
  maxStockLevel: number;
  alertType: 'LOW' | 'OUT_OF_STOCK' | 'OVERSTOCK';
}

interface AlertData {
  totalAlerts: number;
  outOfStock: number;
  lowStock: number;
  overstock: number;
  alerts: Alert[];
}

const ALERT_STYLES: Record<string, { label: string; badge: string; icon: typeof AlertTriangle }> = {
  OUT_OF_STOCK: { label: 'Out of Stock', badge: 'bg-red-500/10 text-red-600 border-red-500/20', icon: PackageX },
  LOW: { label: 'Low Stock', badge: 'bg-amber-500/10 text-amber-600 border-amber-500/20', icon: AlertTriangle },
  OVERSTOCK: { label: 'Overstock', badge: 'bg-blue-500/10 text-blue-600 border-blue-500/20', icon: TrendingUp },
};

export default function StockAlertsPage() {
  const [data, setData] = useState<AlertData | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('ALL');

  async function loadAlerts() {
    setLoading(true);
    try {
      const res = await fetch('/api/inventory/alerts');
      if (res.ok) setData(await res.json());
    } finally { setLoading(false); }
  }

  useEffect(() => { loadAlerts(); }, []);

  const filtered = data?.alerts.filter((a) => filter === 'ALL' || a.alertType === filter) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-foreground text-background flex items-center justify-center">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Stock Alerts</h1>
            <p className="text-sm text-muted-foreground">Items below minimum or above maximum stock levels</p>
          </div>
        </div>
        <Button variant="outline" onClick={() => loadAlerts()}>Refresh</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className={`cursor-pointer transition-colors ${filter === 'ALL' ? 'ring-2 ring-primary' : ''}`}
          onClick={() => setFilter('ALL')}>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground"><Bell className="w-3.5 h-3.5" /> Total Alerts</div>
            <div className="text-2xl font-semibold tabular-nums mt-1">{data?.totalAlerts ?? 0}</div>
          </CardContent>
        </Card>
        <Card className={`cursor-pointer transition-colors ${filter === 'OUT_OF_STOCK' ? 'ring-2 ring-red-500' : ''}`}
          onClick={() => setFilter('OUT_OF_STOCK')}>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground"><PackageX className="w-3.5 h-3.5 text-red-500" /> Out of Stock</div>
            <div className="text-2xl font-semibold tabular-nums mt-1 text-red-500">{data?.outOfStock ?? 0}</div>
          </CardContent>
        </Card>
        <Card className={`cursor-pointer transition-colors ${filter === 'LOW' ? 'ring-2 ring-amber-500' : ''}`}
          onClick={() => setFilter('LOW')}>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground"><AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> Low Stock</div>
            <div className="text-2xl font-semibold tabular-nums mt-1 text-amber-500">{data?.lowStock ?? 0}</div>
          </CardContent>
        </Card>
        <Card className={`cursor-pointer transition-colors ${filter === 'OVERSTOCK' ? 'ring-2 ring-blue-500' : ''}`}
          onClick={() => setFilter('OVERSTOCK')}>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground"><TrendingUp className="w-3.5 h-3.5 text-blue-500" /> Overstock</div>
            <div className="text-2xl font-semibold tabular-nums mt-1 text-blue-500">{data?.overstock ?? 0}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> Alert Details
          </CardTitle>
          <Badge variant="secondary">{filtered.length} items</Badge>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <TableSkeleton rows={5} columns={7} />
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Bell className="w-8 h-8 text-muted-foreground mx-auto" />
              <div className="text-sm font-medium">No stock alerts</div>
              <div className="text-sm text-muted-foreground">All items are within their configured stock levels.</div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Item Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Current Stock</TableHead>
                  <TableHead className="text-right">Min Level</TableHead>
                  <TableHead className="text-right">Max Level</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((alert) => {
                  const style = ALERT_STYLES[alert.alertType];
                  return (
                    <TableRow key={alert.id}>
                      <TableCell>
                        <Badge variant="outline" className={style.badge}>
                          <style.icon className="w-3 h-3 mr-1" />
                          {style.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{alert.sku}</TableCell>
                      <TableCell className="font-medium">{alert.name}</TableCell>
                      <TableCell className="text-muted-foreground">{alert.category}</TableCell>
                      <TableCell className="text-right tabular-nums font-semibold">
                        <span className={alert.alertType === 'OUT_OF_STOCK' ? 'text-red-500' : alert.alertType === 'LOW' ? 'text-amber-500' : 'text-blue-500'}>
                          {alert.currentStock}
                        </span>
                        {' '}<span className="text-muted-foreground text-xs">{alert.unit}</span>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{alert.minStockLevel}</TableCell>
                      <TableCell className="text-right tabular-nums">{alert.maxStockLevel > 0 ? alert.maxStockLevel : '—'}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
