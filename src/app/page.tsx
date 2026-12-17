'use client';

import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  AlertTriangle, Receipt, ShoppingCart, Warehouse,
  ArrowRight, Building2, Package, BookOpen, GripVertical,
  Pencil, Check, RotateCcw, IndianRupee, Wallet, HandCoins,
  Eye, EyeOff,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

type LayoutItem = { i: string; x: number; y: number; w: number; h: number; minW?: number; minH?: number };
type Layouts = Record<string, LayoutItem[]>;

const fmt = (n: number) => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

interface DashboardData {
  totalItems: number; lowStockCount: number; totalSales: number; salesCount: number;
  totalPurchases: number; purchaseCount: number; totalPayments: number; paymentCount: number;
  totalReceipts: number; receiptCount: number; receivables: number; payables: number;
  lowStockItems: { id: string; sku: string; name: string; currentStock: number; minStockLevel: number }[];
  recentSales: { id: string; docNumber: string; docDate: string; grandTotal: number; customerName: string }[];
  recentPurchases: { id: string; docNumber: string; docDate: string; grandTotal: number; supplierName: string }[];
}

// --- Widget definitions ---
type WidgetId = 'kpi-items' | 'kpi-sales' | 'kpi-purchases' | 'kpi-receivables' | 'kpi-payables' | 'kpi-payments' | 'kpi-receipts' | 'kpi-lowstock' | 'low-stock-table' | 'recent-sales' | 'recent-purchases' | 'quick-access';

interface WidgetDef {
  id: WidgetId; label: string; defaultW: number; defaultH: number; minW?: number; minH?: number;
}

const WIDGET_DEFS: WidgetDef[] = [
  { id: 'kpi-items', label: 'Total Items', defaultW: 3, defaultH: 2, minW: 2, minH: 2 },
  { id: 'kpi-sales', label: 'Sales (FY)', defaultW: 3, defaultH: 2, minW: 2, minH: 2 },
  { id: 'kpi-purchases', label: 'Purchases (FY)', defaultW: 3, defaultH: 2, minW: 2, minH: 2 },
  { id: 'kpi-lowstock', label: 'Low Stock Alerts', defaultW: 3, defaultH: 2, minW: 2, minH: 2 },
  { id: 'kpi-receivables', label: 'Receivables', defaultW: 3, defaultH: 2, minW: 2, minH: 2 },
  { id: 'kpi-payables', label: 'Payables', defaultW: 3, defaultH: 2, minW: 2, minH: 2 },
  { id: 'kpi-payments', label: 'Payments (FY)', defaultW: 3, defaultH: 2, minW: 2, minH: 2 },
  { id: 'kpi-receipts', label: 'Receipts (FY)', defaultW: 3, defaultH: 2, minW: 2, minH: 2 },
  { id: 'low-stock-table', label: 'Low Stock Alerts Table', defaultW: 6, defaultH: 5, minW: 4, minH: 3 },
  { id: 'recent-sales', label: 'Recent Sales', defaultW: 6, defaultH: 5, minW: 4, minH: 3 },
  { id: 'recent-purchases', label: 'Recent Purchases', defaultW: 6, defaultH: 5, minW: 4, minH: 3 },
  { id: 'quick-access', label: 'Quick Access', defaultW: 12, defaultH: 5, minW: 6, minH: 3 },
];

const STORAGE_KEY = 'bizlyft-dashboard-layout';
const HIDDEN_KEY = 'bizlyft-dashboard-hidden';

function defaultLayouts(): Layouts {
  const lg: LayoutItem[] = [
    { i: 'kpi-items', x: 0, y: 0, w: 3, h: 2 },
    { i: 'kpi-sales', x: 3, y: 0, w: 3, h: 2 },
    { i: 'kpi-purchases', x: 6, y: 0, w: 3, h: 2 },
    { i: 'kpi-lowstock', x: 9, y: 0, w: 3, h: 2 },
    { i: 'kpi-receivables', x: 0, y: 2, w: 3, h: 2 },
    { i: 'kpi-payables', x: 3, y: 2, w: 3, h: 2 },
    { i: 'kpi-payments', x: 6, y: 2, w: 3, h: 2 },
    { i: 'kpi-receipts', x: 9, y: 2, w: 3, h: 2 },
    { i: 'low-stock-table', x: 0, y: 4, w: 6, h: 5 },
    { i: 'recent-sales', x: 6, y: 4, w: 6, h: 5 },
    { i: 'recent-purchases', x: 0, y: 9, w: 6, h: 5 },
    { i: 'quick-access', x: 6, y: 9, w: 6, h: 5 },
  ];
  return { lg, md: lg.map(l => ({ ...l, w: Math.min(l.w, 10) })), sm: lg.map(l => ({ ...l, x: 0, w: 6 })) };
}

function KpiCard({ label, value, sub, icon: Icon, color }: { label: string; value: string | number; sub?: string; icon: React.ElementType; color: string }) {
  return (
    <div className="h-full flex flex-col justify-center p-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs text-muted-foreground font-medium">{label}</div>
          <div className="text-2xl font-semibold tabular-nums mt-1">{value}</div>
        </div>
        <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: `${color}18` }}>
          <Icon className="w-5 h-5" style={{ color }} />
        </div>
      </div>
      {sub && <div className="text-xs text-muted-foreground mt-2">{sub}</div>}
    </div>
  );
}

function WidgetContent({ id, data }: { id: WidgetId; data: DashboardData | null }) {
  if (!data) return <div className="h-full flex items-center justify-center text-sm text-muted-foreground">Loading...</div>;

  switch (id) {
    case 'kpi-items': return <KpiCard label="Total Items" value={data.totalItems} sub="In product catalog" icon={Package} color="#1E3A5F" />;
    case 'kpi-sales': return <KpiCard label="Sales (FY)" value={fmt(data.totalSales)} sub={`${data.salesCount} invoices`} icon={Receipt} color="#059669" />;
    case 'kpi-purchases': return <KpiCard label="Purchases (FY)" value={fmt(data.totalPurchases)} sub={`${data.purchaseCount} invoices`} icon={ShoppingCart} color="#0369A1" />;
    case 'kpi-lowstock': return <KpiCard label="Low Stock" value={data.lowStockCount} sub="Items below min level" icon={AlertTriangle} color={data.lowStockCount > 0 ? '#DC2626' : '#059669'} />;
    case 'kpi-receivables': return <KpiCard label="Receivables" value={fmt(data.receivables)} sub="Outstanding from customers" icon={IndianRupee} color="#7C3AED" />;
    case 'kpi-payables': return <KpiCard label="Payables" value={fmt(data.payables)} sub="Outstanding to suppliers" icon={IndianRupee} color="#D97706" />;
    case 'kpi-payments': return <KpiCard label="Payments (FY)" value={fmt(data.totalPayments)} sub={`${data.paymentCount} vouchers`} icon={Wallet} color="#0369A1" />;
    case 'kpi-receipts': return <KpiCard label="Receipts (FY)" value={fmt(data.totalReceipts)} sub={`${data.receiptCount} vouchers`} icon={HandCoins} color="#059669" />;

    case 'low-stock-table':
      return (
        <div className="h-full flex flex-col">
          <div className="px-4 py-2.5 border-b flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-destructive" />
              <span className="text-sm font-medium">Low Stock Alerts</span>
              {data.lowStockCount > 0 && <Badge variant="destructive" className="text-xs">{data.lowStockCount}</Badge>}
            </div>
            <Link href="/inventory" className="text-xs text-[#007AFF] hover:underline flex items-center gap-1">View all <ArrowRight className="w-3 h-3" /></Link>
          </div>
          <div className="flex-1 overflow-y-auto divide-y">
            {data.lowStockItems.length === 0 ? (
              <div className="p-4 text-sm text-muted-foreground text-center">All stock levels healthy</div>
            ) : data.lowStockItems.map(item => (
              <div key={item.id} className="px-4 py-2 flex items-center justify-between text-sm">
                <div><span className="font-mono text-xs text-muted-foreground mr-2">{item.sku}</span><span className="font-medium">{item.name}</span></div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground">Min: {item.minStockLevel}</span>
                  <Badge variant="destructive" className="tabular-nums">{item.currentStock}</Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case 'recent-sales':
      return (
        <div className="h-full flex flex-col">
          <div className="px-4 py-2.5 border-b flex items-center justify-between shrink-0">
            <span className="text-sm font-medium">Recent Sales</span>
            <Link href="/sales/invoice" className="text-xs text-[#007AFF] hover:underline flex items-center gap-1">View all <ArrowRight className="w-3 h-3" /></Link>
          </div>
          <div className="flex-1 overflow-y-auto divide-y">
            {data.recentSales.length === 0 ? (
              <div className="p-4 text-sm text-muted-foreground text-center">No sales yet</div>
            ) : data.recentSales.map(s => (
              <div key={s.id} className="px-4 py-2 flex items-center justify-between text-sm">
                <div><span className="font-mono text-xs text-muted-foreground mr-2">{s.docNumber}</span><span>{s.customerName}</span></div>
                <span className="tabular-nums font-medium">{fmt(s.grandTotal)}</span>
              </div>
            ))}
          </div>
        </div>
      );

    case 'recent-purchases':
      return (
        <div className="h-full flex flex-col">
          <div className="px-4 py-2.5 border-b flex items-center justify-between shrink-0">
            <span className="text-sm font-medium">Recent Purchases</span>
            <Link href="/purchase/invoice" className="text-xs text-[#007AFF] hover:underline flex items-center gap-1">View all <ArrowRight className="w-3 h-3" /></Link>
          </div>
          <div className="flex-1 overflow-y-auto divide-y">
            {data.recentPurchases.length === 0 ? (
              <div className="p-4 text-sm text-muted-foreground text-center">No purchases yet</div>
            ) : data.recentPurchases.map(p => (
              <div key={p.id} className="px-4 py-2 flex items-center justify-between text-sm">
                <div><span className="font-mono text-xs text-muted-foreground mr-2">{p.docNumber}</span><span>{p.supplierName}</span></div>
                <span className="tabular-nums font-medium">{fmt(p.grandTotal)}</span>
              </div>
            ))}
          </div>
        </div>
      );

    case 'quick-access':
      return (
        <div className="h-full flex flex-col">
          <div className="px-4 py-2.5 border-b shrink-0"><span className="text-sm font-medium">Quick Access</span></div>
          <div className="flex-1 overflow-y-auto p-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
            {[
              { title: 'Company', href: '/masters/company', icon: Building2, color: '#1E3A5F' },
              { title: 'Items & GST', href: '/masters/items', icon: Package, color: '#059669' },
              { title: 'Ledgers', href: '/masters/ledgers', icon: BookOpen, color: '#7C3AED' },
              { title: 'Sales Invoice', href: '/sales/invoice', icon: Receipt, color: '#0369A1' },
              { title: 'Purchase Order', href: '/purchase/order', icon: ShoppingCart, color: '#D97706' },
              { title: 'Stock', href: '/inventory', icon: Warehouse, color: '#059669' },
            ].map(m => (
              <Link key={m.href} href={m.href} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted/50 transition-colors group">
                <div className="w-8 h-8 rounded-md flex items-center justify-center shrink-0" style={{ background: `${m.color}18`, color: m.color }}><m.icon className="w-4 h-4" /></div>
                <span className="text-sm font-medium group-hover:text-[#1E3A5F] transition-colors">{m.title}</span>
                <ArrowRight className="w-3 h-3 text-muted-foreground ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
              </Link>
            ))}
          </div>
        </div>
      );
  }
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [editing, setEditing] = useState(false);
  const [layouts, setLayouts] = useState<Layouts>(defaultLayouts);
  const [hiddenWidgets, setHiddenWidgets] = useState<Set<WidgetId>>(new Set());
  const [mounted, setMounted] = useState(false);
  const [containerWidth, setContainerWidth] = useState(0);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [GridComponent, setGridComponent] = useState<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    // Dynamically import react-grid-layout (SSR-safe)
    import('react-grid-layout').then((mod) => {
      setGridComponent(() => mod.Responsive);
    });
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setLayouts(JSON.parse(saved));
      const hidden = localStorage.getItem(HIDDEN_KEY);
      if (hidden) setHiddenWidgets(new Set(JSON.parse(hidden)));
    } catch {}
  }, []);

  useEffect(() => {
    fetch('/api/dashboard').then(r => r.json()).then(setData).catch(() => {});
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver(entries => {
      for (const entry of entries) setContainerWidth(entry.contentRect.width);
    });
    ro.observe(containerRef.current);
    setContainerWidth(containerRef.current.offsetWidth);
    return () => ro.disconnect();
  }, [mounted]);

  const [dateStr, setDateStr] = useState('');
  useEffect(() => {
    setDateStr(new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
  }, []);

  const handleLayoutChange = useCallback((_: LayoutItem[], allLayouts: Layouts) => {
    setLayouts(allLayouts);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(allLayouts));
  }, []);

  const resetLayout = useCallback(() => {
    const def = defaultLayouts();
    setLayouts(def);
    setHiddenWidgets(new Set());
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(HIDDEN_KEY);
  }, []);

  const toggleWidget = useCallback((id: WidgetId) => {
    setHiddenWidgets(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      localStorage.setItem(HIDDEN_KEY, JSON.stringify([...next]));
      return next;
    });
  }, []);

  const visibleWidgets = useMemo(() => WIDGET_DEFS.filter(w => !hiddenWidgets.has(w.id)), [hiddenWidgets]);

  if (!mounted) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{dateStr}</p>
        </div>
        <div className="flex items-center gap-2">
          {editing && (
            <Button variant="ghost" size="sm" onClick={resetLayout} className="text-xs">
              <RotateCcw className="w-3.5 h-3.5 mr-1" /> Reset
            </Button>
          )}
          <Button variant={editing ? 'default' : 'outline'} size="sm" onClick={() => setEditing(!editing)} className="text-xs">
            {editing ? <><Check className="w-3.5 h-3.5 mr-1" /> Done</> : <><Pencil className="w-3.5 h-3.5 mr-1" /> Customize</>}
          </Button>
        </div>
      </div>

      {/* Widget toggle panel (edit mode) */}
      {editing && (
        <Card>
          <CardContent className="p-3">
            <div className="text-xs font-medium text-muted-foreground mb-2">Toggle widgets</div>
            <div className="flex flex-wrap gap-2">
              {WIDGET_DEFS.map(w => (
                <button key={w.id} onClick={() => toggleWidget(w.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-colors border ${hiddenWidgets.has(w.id) ? 'bg-muted text-muted-foreground border-transparent' : 'bg-[#1E3A5F] text-white border-[#1E3A5F]'}`}>
                  {hiddenWidgets.has(w.id) ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  {w.label}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Grid */}
      <div ref={containerRef} className={editing ? 'ring-2 ring-dashed ring-[#007AFF]/30 rounded-xl p-1' : ''}>
        {containerWidth > 0 && GridComponent && (
          <GridComponent
            className="layout"
            layouts={layouts}
            breakpoints={{ lg: 1200, md: 996, sm: 480 }}
            cols={{ lg: 12, md: 10, sm: 6 }}
            rowHeight={48}
            width={containerWidth}
            isDraggable={editing}
            isResizable={editing}
            onLayoutChange={handleLayoutChange}
            draggableHandle=".drag-handle"
            containerPadding={[0, 0] as [number, number]}
            margin={[12, 12] as [number, number]}
          >
            {visibleWidgets.map(w => (
              <div key={w.id} data-grid={{ w: w.defaultW, h: w.defaultH, minW: w.minW, minH: w.minH }}>
                <Card className={`h-full overflow-hidden ${editing ? 'ring-1 ring-[#007AFF]/20' : ''}`}>
                  {editing && (
                    <div className="drag-handle cursor-grab active:cursor-grabbing bg-muted/50 px-2 py-1 flex items-center gap-1 text-xs text-muted-foreground border-b">
                      <GripVertical className="w-3 h-3" /> {w.label}
                    </div>
                  )}
                  <div className={editing ? 'h-[calc(100%-28px)]' : 'h-full'}>
                    <WidgetContent id={w.id} data={data} />
                  </div>
                </Card>
              </div>
            ))}
          </GridComponent>
        )}
      </div>
    </div>
  );
}
