// All available modules and their labels for the RBAC UI
export const MODULES = [
  { key: 'dashboard', label: 'Dashboard', group: 'General' },
  { key: 'company', label: 'Company Master', group: 'Masters' },
  { key: 'items', label: 'Items & GST', group: 'Masters' },
  { key: 'ledgers', label: 'Ledgers', group: 'Masters' },
  { key: 'sales_enquiry', label: 'Enquiry', group: 'Sales' },
  { key: 'sales_quotation', label: 'Quotation', group: 'Sales' },
  { key: 'sales_proforma', label: 'Proforma', group: 'Sales' },
  { key: 'sales_challan', label: 'Challan', group: 'Sales' },
  { key: 'sales_invoice', label: 'Invoice', group: 'Sales' },
  { key: 'sales_return', label: 'Return', group: 'Sales' },
  { key: 'purchase_order', label: 'Order', group: 'Purchase' },
  { key: 'purchase_grn', label: 'GRN', group: 'Purchase' },
  { key: 'purchase_invoice', label: 'Invoice', group: 'Purchase' },
  { key: 'purchase_return', label: 'Return', group: 'Purchase' },
  { key: 'inventory', label: 'Stock Overview', group: 'Inventory' },
  { key: 'inventory_movements', label: 'Movements', group: 'Inventory' },
  { key: 'reports', label: 'Reports', group: 'Reports' },
  { key: 'support', label: 'Support', group: 'General' },
  { key: 'settings', label: 'Settings & Users', group: 'Admin' },
] as const;

export type ModuleKey = (typeof MODULES)[number]['key'];

export const PERMISSIONS = ['VIEW', 'CREATE', 'EDIT', 'DELETE', 'FULL'] as const;
export type Permission = (typeof PERMISSIONS)[number];

// Map route paths to module keys for menu filtering
export const ROUTE_MODULE_MAP: Record<string, ModuleKey> = {
  '/': 'dashboard',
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
  '/reports': 'reports',
  '/support': 'support',
  '/settings': 'settings',
};

export function hasPermission(
  permissions: Array<{ module: string; permission: string }>,
  module: string,
  required: Permission = 'VIEW'
): boolean {
  const perm = permissions.find((p) => p.module === module);
  if (!perm) return false;
  if (perm.permission === 'FULL') return true;
  const levels: Permission[] = ['VIEW', 'CREATE', 'EDIT', 'DELETE', 'FULL'];
  return levels.indexOf(perm.permission as Permission) >= levels.indexOf(required);
}
