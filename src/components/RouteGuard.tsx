'use client';

import { usePathname } from 'next/navigation';
import { ProtectedPage } from './ProtectedPage';

const ROUTE_TO_MODULE: Record<string, string> = {
  '/masters/company': 'company',
  '/masters/items': 'items',
  '/masters/ledgers': 'ledgers',
  '/sales/enquiry': 'sales_enquiry',
  '/sales/quotation': 'sales_quotation',
  '/sales/proforma': 'sales_proforma',
  '/sales/challan': 'sales_challan',
  '/sales/invoice': 'sales_invoice',
  '/sales/return': 'sales_return',
  '/purchase/order': 'purchase_order',
  '/purchase/grn': 'purchase_grn',
  '/purchase/invoice': 'purchase_invoice',
  '/purchase/return': 'purchase_return',
  '/inventory': 'inventory',
  '/inventory/movements': 'inventory_movements',
  '/inventory/alerts': 'inventory',
  '/reports': 'reports',
  '/support': 'support',
  '/settings': 'settings',
};

function getModule(pathname: string): string | null {
  // Exact match first
  if (ROUTE_TO_MODULE[pathname]) return ROUTE_TO_MODULE[pathname];
  // Prefix match for nested routes
  for (const [route, mod] of Object.entries(ROUTE_TO_MODULE)) {
    if (pathname.startsWith(route + '/') || pathname === route) return mod;
  }
  return null;
}

export function RouteGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const module = getModule(pathname);

  // No module mapping = no restriction (dashboard, login, etc.)
  if (!module) return <>{children}</>;

  return <ProtectedPage module={module}>{children}</ProtectedPage>;
}
