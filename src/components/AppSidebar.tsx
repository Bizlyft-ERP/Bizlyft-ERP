'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Building2,
  Package,
  BookOpen,
  LayoutDashboard,
  Wrench,
  ShieldCheck,
  LogIn,
  FileText,
  ShoppingCart,
  Warehouse,
  BarChart3,
} from 'lucide-react';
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
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/masters/company', label: 'Company Master', icon: Building2 },
  { href: '/masters/items', label: 'Item Master & GST', icon: Package },
  { href: '/masters/ledgers', label: 'Ledger Master', icon: BookOpen },
];

const salesNav = [
  { href: '/sales/enquiry', label: 'Sales Enquiry', icon: FileText },
  { href: '/sales/quotation', label: 'Sales Quotation', icon: FileText },
  { href: '/sales/proforma', label: 'Proforma Invoice', icon: FileText },
  { href: '/sales/challan', label: 'Sales Challan', icon: FileText },
  { href: '/sales/invoice', label: 'Sales Invoice', icon: FileText },
  { href: '/sales/return', label: 'Sales Return', icon: FileText },
];

const purchaseNav = [
  { href: '/purchase/order', label: 'Purchase Order', icon: FileText },
  { href: '/purchase/grn', label: 'Goods Receipt Note', icon: FileText },
  { href: '/purchase/invoice', label: 'Purchase Invoice', icon: FileText },
  { href: '/purchase/return', label: 'Purchase Return', icon: FileText },
];

const inventoryNav = [
  { href: '/inventory', label: 'Stock Overview', icon: Warehouse },
  { href: '/inventory/movements', label: 'Stock Movements', icon: Package },
];

const reportsNav = [
  { href: '/reports/gstr1', label: 'GSTR-1 Summary', icon: BarChart3 },
  { href: '/reports/gstr3b', label: 'GSTR-3B Summary', icon: BarChart3 },
  { href: '/reports/aging', label: 'Credit Aging', icon: BarChart3 },
];

const accessNav = [
  { href: '/login', label: 'Customer Login', icon: LogIn },
  { href: '/super-admin', label: 'Super-Admin', icon: ShieldCheck },
];

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  return pathname.startsWith(href);
}

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="border-b border-sidebar-border px-3 py-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link href="/" />}>
              <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
                <Wrench className="size-4" />
              </div>
              <div className="grid flex-1 text-left leading-tight">
                <span className="truncate text-sm font-semibold tracking-tight">53 ERP</span>
                <span className="truncate text-xs text-muted-foreground">Hardware & Tools</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Masters</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mastersNav.map((item) => (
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

        <SidebarGroup>
          <SidebarGroupLabel>Sales Flow</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {salesNav.map((item) => (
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

        <SidebarGroup>
          <SidebarGroupLabel>Purchase Flow</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {purchaseNav.map((item) => (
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

        <SidebarGroup>
          <SidebarGroupLabel>Inventory</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {inventoryNav.map((item) => (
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

        <SidebarGroup>
          <SidebarGroupLabel>Reports</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {reportsNav.map((item) => (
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

        <SidebarGroup>
          <SidebarGroupLabel>Access</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {accessNav.map((item) => (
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
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border px-3 py-3">
        <div className="text-[11px] text-muted-foreground group-data-[collapsible=icon]:hidden">
          GST-Ready • B2B & B2C
        </div>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
