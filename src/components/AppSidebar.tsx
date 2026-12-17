'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BizlyftLogo } from '@/components/BizlyftLogo';
import {
  AlertTriangle,
  Building2,
  Package,
  BookOpen,
  LayoutDashboard,
  ShieldCheck,
  LogIn,
  FileText,
  ClipboardList,
  FileCheck,
  Receipt,
  Truck,
  ArrowLeftRight,
  Wallet,
  HandCoins,
  ShoppingCart,
  ClipboardCheck,
  Warehouse,
  BarChart3,
  TrendingUp,
  Clock,
  PackageSearch,
  Landmark,
  LogOut,
  MessageSquare,
  Shield,
  Users,
  FileSpreadsheet,
  Calculator,
  Scale,
  History,
} from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarRail,
} from '@/components/ui/sidebar';

type NavItem = { href: string; label: string; icon: React.ComponentType; module?: string };

const mastersNav: NavItem[] = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard, module: 'dashboard' },
  { href: '/masters/company', label: 'Company', icon: Building2, module: 'company' },
  { href: '/masters/items', label: 'Items & GST', icon: Package, module: 'items' },
  { href: '/masters/ledgers', label: 'Ledgers', icon: BookOpen, module: 'ledgers' },
];

const salesNav: NavItem[] = [
  { href: '/sales/enquiry', label: 'Enquiry', icon: ClipboardList, module: 'sales_enquiry' },
  { href: '/sales/quotation', label: 'Quotation', icon: FileText, module: 'sales_quotation' },
  { href: '/sales/proforma', label: 'Proforma', icon: FileCheck, module: 'sales_proforma' },
  { href: '/sales/challan', label: 'Challan', icon: Truck, module: 'sales_challan' },
  { href: '/sales/invoice', label: 'Invoice', icon: Receipt, module: 'sales_invoice' },
  { href: '/sales/return', label: 'Return', icon: ArrowLeftRight, module: 'sales_return' },
];

const purchaseNav: NavItem[] = [
  { href: '/purchase/order', label: 'Order', icon: ShoppingCart, module: 'purchase_order' },
  { href: '/purchase/grn', label: 'GRN', icon: ClipboardCheck, module: 'purchase_grn' },
  { href: '/purchase/invoice', label: 'Invoice', icon: Receipt, module: 'purchase_invoice' },
  { href: '/purchase/return', label: 'Return', icon: ArrowLeftRight, module: 'purchase_return' },
];

const accountingNav: NavItem[] = [
  { href: '/accounting/payments', label: 'Payments', icon: Wallet, module: 'accounting' },
  { href: '/accounting/receipts', label: 'Receipts', icon: HandCoins, module: 'accounting' },
  { href: '/accounting/journals', label: 'Journal', icon: BookOpen, module: 'accounting' },
];

const inventoryNav: NavItem[] = [
  { href: '/inventory', label: 'Stock Overview', icon: Warehouse, module: 'inventory' },
  { href: '/inventory/movements', label: 'Movements', icon: PackageSearch, module: 'inventory_movements' },
  { href: '/inventory/alerts', label: 'Stock Alerts', icon: AlertTriangle, module: 'inventory' },
];

const financialReportsNav: NavItem[] = [
  { href: '/reports/trial-balance', label: 'Trial Balance', icon: Scale, module: 'reports' },
  { href: '/reports/profit-loss', label: 'Profit & Loss', icon: TrendingUp, module: 'reports' },
  { href: '/reports/balance-sheet', label: 'Balance Sheet', icon: Landmark, module: 'reports' },
  { href: '/reports/ledger-statement', label: 'Ledger Statement', icon: BookOpen, module: 'reports' },
  { href: '/reports/profit-report', label: 'Profit Report', icon: TrendingUp, module: 'reports' },
];

const reportsNav: NavItem[] = [
  { href: '/reports/gstr1', label: 'GSTR-1', icon: TrendingUp, module: 'reports' },
  { href: '/reports/gstr3b', label: 'GSTR-3B', icon: BarChart3, module: 'reports' },
  { href: '/reports/gstr2-recon', label: 'GSTR-2 Recon', icon: Scale, module: 'reports' },
  { href: '/reports/hsn-summary', label: 'HSN Summary', icon: FileSpreadsheet, module: 'reports' },
  { href: '/reports/tax-summary', label: 'Tax Summary', icon: Calculator, module: 'reports' },
  { href: '/reports/aging', label: 'Credit Aging', icon: Clock, module: 'reports' },
];

const supportNav: NavItem[] = [
  { href: '/support', label: 'Support Tickets', icon: MessageSquare, module: 'support' },
];

const settingsNav: NavItem[] = [
  { href: '/settings/roles', label: 'Roles & Permissions', icon: Shield, module: 'settings' },
  { href: '/settings/users', label: 'Users', icon: Users, module: 'settings' },
  { href: '/settings/audit-log', label: 'Audit Log', icon: History, module: 'settings' },
];

const accessNav: NavItem[] = [
  { href: '/login', label: 'Customer Login', icon: LogIn },
  { href: '/super-admin', label: 'Super Admin', icon: ShieldCheck },
];

const allGroups = [
  { label: 'Masters', items: mastersNav },
  { label: 'Sales', items: salesNav },
  { label: 'Purchase', items: purchaseNav },
  { label: 'Accounting', items: accountingNav },
  { label: 'Inventory', items: inventoryNav },
  { label: 'Financial Reports', items: financialReportsNav },
  { label: 'GST Reports', items: reportsNav },
  { label: 'Support', items: supportNav },
  { label: 'Settings', items: settingsNav },
  { label: 'Access', items: accessNav },
];

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  return pathname.startsWith(href);
}


export function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [allowedModules, setAllowedModules] = useState<Set<string> | null>(null);

  useEffect(() => {
    fetch('/api/rbac/my-permissions')
      .then((r) => r.ok ? r.json() : null)
      .then((data) => {
        if (!data) return;
        if (data.isAdmin) { setAllowedModules(null); return; }
        setAllowedModules(new Set(data.permissions.map((p: { module: string }) => p.module)));
      })
      .catch(() => {});
  }, []);

  const navGroups = allGroups
    .map((g) => ({
      ...g,
      items: g.items.filter((item) => {
        if (!item.module) return true; // no module = always visible (Access group)
        if (allowedModules === null) return true; // admin = all visible
        return allowedModules.has(item.module);
      }),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <Sidebar collapsible="icon" className="border-r-0">
      <SidebarHeader className="border-b border-sidebar-border px-3 py-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link href="/" />}>
              <div className="flex size-8 items-center justify-center rounded-lg bg-white/10 text-white font-semibold text-sm shadow-sm">
                <BizlyftLogo className="size-4" />
              </div>
              <div className="grid flex-1 text-left leading-tight">
                <span className="truncate text-sm font-semibold tracking-tight">Bizlyft</span>
                <span className="truncate text-xs opacity-60">Business Management</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {navGroups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel className="text-[10px] uppercase tracking-widest opacity-50">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      render={<Link href={item.href} />}
                      isActive={isActive(pathname, item.href)}
                      tooltip={item.label}
                    >
                      <item.icon />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border px-3 py-3 space-y-1">
        <ThemeToggle />
        <button
          onClick={async () => {
            await fetch('/api/auth/logout', { method: 'POST' });
            router.push('/welcome');
            router.refresh();
          }}
          className="flex items-center gap-2 w-full px-2 py-1.5 rounded-md text-xs opacity-60 hover:opacity-100 hover:bg-sidebar-accent transition-opacity group-data-[collapsible=icon]:justify-center"
        >
          <LogOut className="w-4 h-4" />
          <span className="group-data-[collapsible=icon]:hidden">Logout</span>
        </button>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
