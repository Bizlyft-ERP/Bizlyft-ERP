'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CardSkeleton } from '@/components/CardSkeleton';
import { TableSkeleton } from '@/components/TableSkeleton';
import {
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Receipt,
  ShoppingCart,
  Warehouse,
  ArrowRight,
  Building2,
  Package,
  BookOpen,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface StockItem {
  id: string; sku: string; name: string; currentStock: number; minStockLevel: number; isLowStock: boolean;
}

export default function DashboardPage() {
  const [stockItems, setStockItems] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/inventory')
      .then((res) => res.json())
      .then(setStockItems)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const [dateStr, setDateStr] = useState('');
  useEffect(() => {
    setDateStr(new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
  }, []);

  const lowStockItems = stockItems.filter((i) => i.isLowStock);
  const totalItems = stockItems.length;
  const totalStock = stockItems.reduce((sum, i) => sum + i.currentStock, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-0.5">{dateStr}</p>
      </div>

      {/* KPI strip */}
      {loading ? <CardSkeleton count={4} /> : <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-[#1E3A5F]">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-muted-foreground font-medium">Total items</div>
                <div className="text-2xl font-semibold tabular-nums mt-1">{totalItems}</div>
              </div>
              <div className="w-10 h-10 rounded-lg bg-[#1E3A5F]/10 flex items-center justify-center">
                <Package className="w-5 h-5 text-[#1E3A5F]" />
              </div>
            </div>
            <div className="text-xs text-muted-foreground mt-2">In product catalog</div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-[#059669]">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-muted-foreground font-medium">Stock units</div>
                <div className="text-2xl font-semibold tabular-nums mt-1">{totalStock}</div>
              </div>
              <div className="w-10 h-10 rounded-lg bg-[#059669]/10 flex items-center justify-center">
                <Warehouse className="w-5 h-5 text-[#059669]" />
              </div>
            </div>
            <div className="text-xs text-[#059669] mt-2 flex items-center gap-1">
              <TrendingUp className="w-3 h-3" /> Total across all items
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-[#0369A1]">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-muted-foreground font-medium">Sales flow</div>
                <div className="text-2xl font-semibold tabular-nums mt-1">6</div>
              </div>
              <div className="w-10 h-10 rounded-lg bg-[#0369A1]/10 flex items-center justify-center">
                <Receipt className="w-5 h-5 text-[#0369A1]" />
              </div>
            </div>
            <div className="text-xs text-muted-foreground mt-2">Enquiry → Invoice stages</div>
          </CardContent>
        </Card>

        <Card className={`border-l-4 ${lowStockItems.length > 0 ? 'border-l-destructive' : 'border-l-[#059669]'}`}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-muted-foreground font-medium">Low stock alerts</div>
                <div className={`text-2xl font-semibold tabular-nums mt-1 ${lowStockItems.length > 0 ? 'text-destructive' : ''}`}>
                  {lowStockItems.length}
                </div>
              </div>
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${lowStockItems.length > 0 ? 'bg-destructive/10' : 'bg-[#059669]/10'}`}>
                <AlertTriangle className={`w-5 h-5 ${lowStockItems.length > 0 ? 'text-destructive' : 'text-[#059669]'}`} />
              </div>
            </div>
            <div className="text-xs text-muted-foreground mt-2">Items below min level</div>
          </CardContent>
        </Card>
      </div>}

      {/* Low stock alerts table */}
      {lowStockItems.length > 0 && (
        <Card>
          <CardContent className="p-0">
            <div className="px-4 py-3 border-b flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-destructive" />
                <span className="text-sm font-medium">Low stock alerts</span>
                <Badge variant="destructive" className="text-xs">{lowStockItems.length}</Badge>
              </div>
              <Link href="/inventory" className="text-xs text-[#0369A1] hover:underline flex items-center gap-1">
                View all stock <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="divide-y">
              {lowStockItems.slice(0, 5).map((item) => (
                <div key={item.id} className="px-4 py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <span className="font-mono text-xs text-muted-foreground mr-2">{item.sku}</span>
                    <span className="font-medium">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground">Min: {item.minStockLevel}</span>
                    <Badge variant="destructive" className="tabular-nums">{item.currentStock} left</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick access */}
      <div>
        <h2 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wider">Quick access</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { title: 'Company Master', desc: 'Business entity, GSTIN, bank details', href: '/masters/company', icon: Building2, color: '#1E3A5F' },
            { title: 'Item Master & GST', desc: 'SKUs, HSN codes, tax slabs, pricing', href: '/masters/items', icon: Package, color: '#059669' },
            { title: 'Ledger Master', desc: 'Customers, suppliers, GL accounts', href: '/masters/ledgers', icon: BookOpen, color: '#7C3AED' },
            { title: 'Sales Invoice', desc: 'Create GST-compliant B2B/B2C invoices', href: '/sales/invoice', icon: Receipt, color: '#0369A1' },
            { title: 'Purchase Order', desc: 'Create and manage supplier POs', href: '/purchase/order', icon: ShoppingCart, color: '#D97706' },
            { title: 'Stock Movements', desc: 'Track all stock in/out/adjustments', href: '/inventory/movements', icon: Warehouse, color: '#059669' },
          ].map((m) => (
            <Link key={m.href} href={m.href} className="group">
              <Card className="h-full hover:shadow-md hover:border-[#1E3A5F]/20 transition-all">
                <CardContent className="flex items-start gap-4 p-4">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${m.color}10`, color: m.color }}>
                    <m.icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-medium tracking-tight group-hover:text-[#1E3A5F] transition-colors">{m.title}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{m.desc}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-[#1E3A5F] group-hover:translate-x-0.5 transition-all shrink-0 mt-0.5" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
