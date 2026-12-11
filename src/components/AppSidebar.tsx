'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Building2,
  Package,
  BookOpen,
  LayoutDashboard,
  Wrench,
  ShieldCheck,
  LogIn,
  FileText,
  ClipboardList,
  FileCheck,
  Receipt,
  Truck,
  ArrowLeftRight,
  ShoppingCart,
  ClipboardCheck,
  Warehouse,
  BarChart3,
  TrendingUp,
  Clock,
  PackageSearch,
  LogOut,
  FileSpreadsheet,
  Calculator,
  Scale,
  Activity,
  Megaphone,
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

const mastersNav = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/masters/company', label: 'Company', icon: Building2 },
  { href: '/masters/items', label: 'Items & GST', icon: Package },
  { href: '/masters/ledgers', label: 'Ledgers', icon: BookOpen },
];

const salesNav = [
  { href: '/sales/enquiry', label: 'Enquiry', icon: ClipboardList },
  { href: '/sales/quotation', label: 'Quotation', icon: FileText },
  { href: '/sales/proforma', label: 'Proforma', icon: FileCheck },
  { href: '/sales/challan', label: 'Challan', icon: Truck },
  { href: '/sales/invoice', label: 'Invoice', icon: Receipt },
  { href: '/sales/return', label: 'Return', icon: ArrowLeftRight },
];

const purchaseNav = [
  { href: '/purchase/order', label: 'Order', icon: ShoppingCart },
  { href: '/purchase/grn', label: 'GRN', icon: ClipboardCheck },
  { href: '/purchase/invoice', label: 'Invoice', icon: Receipt },
  { href: '/purchase/return', label: 'Return', icon: ArrowLeftRight },
];

const inventoryNav = [
  { href: '/inventory', label: 'Stock Overview', icon: Warehouse },
  { href: '/inventory/movements', label: 'Movements', icon: PackageSearch },
];

const reportsNav = [
  { href: '/reports/gstr1', label: 'GSTR-1', icon: TrendingUp },
  { href: '/reports/gstr3b', label: 'GSTR-3B', icon: BarChart3 },
  { href: '/reports/gstr2-recon', label: 'GSTR-2 Recon', icon: Scale },
  { href: '/reports/hsn-summary', label: 'HSN Summary', icon: FileSpreadsheet },
  { href: '/reports/tax-summary', label: 'Tax Summary', icon: Calculator },
  { href: '/reports/aging', label: 'Credit Aging', icon: Clock },
];

const accessNav = [
  { href: '/login', label: 'Customer Login', icon: LogIn },
  { href: '/super-admin', label: 'Super Admin', icon: ShieldCheck },
];

const superAdminNav = [
  { href: '/super-admin/dashboard', label: 'Tenant Stats', icon: BarChart3 },
  { href: '/super-admin/activity', label: 'Activity Log', icon: Activity },
  { href: '/super-admin/announcements', label: 'Announcements', icon: Megaphone },
];

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  return pathname.startsWith(href);
}


export function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  useEffect(() => {
    fetch('/api/auth/me').then((r) => r.ok ? r.json() : null).then((s) => {
      setIsSuperAdmin(s?.role === 'SUPER_ADMIN');
    }).catch(() => {});
  }, []);

  const navGroups = [
    { label: 'Masters', items: mastersNav },
    { label: 'Sales', items: salesNav },
    { label: 'Purchase', items: purchaseNav },
    { label: 'Inventory', items: inventoryNav },
    { label: 'Reports', items: reportsNav },
    { label: 'Access', items: accessNav },
    ...(isSuperAdmin ? [{ label: 'Admin', items: superAdminNav }] : []),
  ];

  return (
    <Sidebar collapsible="icon" className="border-r-0">
      <SidebarHeader className="border-b border-sidebar-border px-3 py-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link href="/" />}>
              <div className="flex size-8 items-center justify-center rounded-lg bg-white/10 text-white font-semibold text-sm shadow-sm">
                <Wrench className="size-4" />
              </div>
              <div className="grid flex-1 text-left leading-tight">
                <span className="truncate text-sm font-semibold tracking-tight">53 ERP</span>
                <span className="truncate text-xs opacity-60">Hardware & Tools</span>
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
