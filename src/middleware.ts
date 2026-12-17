import { NextRequest, NextResponse } from 'next/server';

const SECRET = process.env.AUTH_SECRET || 'bizlyft-local-dev-secret-change-in-prod';
const SESSION_COOKIE = 'erp_session';

const SUPER_ADMIN_PATHS = [
  '/super-admin/dashboard',
  '/super-admin/activity',
  '/super-admin/announcements',
  '/super-admin/tickets',
  '/super-admin/usage',
  '/api/super-admin/',
];

// Map route prefixes to RBAC module keys
const ROUTE_MODULE_MAP: [string, string][] = [
  ['/masters/company', 'company'],
  ['/masters/items', 'items'],
  ['/masters/ledgers', 'ledgers'],
  ['/api/companies', 'company'],
  ['/api/items', 'items'],
  ['/api/ledgers', 'ledgers'],
  ['/api/gst-slabs', 'items'],
  ['/sales/enquiry', 'sales_enquiry'],
  ['/sales/quotation', 'sales_quotation'],
  ['/sales/proforma', 'sales_proforma'],
  ['/sales/challan', 'sales_challan'],
  ['/sales/invoice', 'sales_invoice'],
  ['/sales/return', 'sales_return'],
  ['/api/sales', 'sales_invoice'],
  ['/purchase/order', 'purchase_order'],
  ['/purchase/grn', 'purchase_grn'],
  ['/purchase/invoice', 'purchase_invoice'],
  ['/purchase/return', 'purchase_return'],
  ['/api/purchase', 'purchase_order'],
  ['/inventory', 'inventory'],
  ['/api/inventory', 'inventory'],
  ['/reports', 'reports'],
  ['/api/reports', 'reports'],
  ['/support', 'support'],
  ['/api/tickets', 'support'],
  ['/settings', 'settings'],
  ['/api/rbac', 'settings'],
];

function getRequiredModule(pathname: string): string | null {
  for (const [prefix, mod] of ROUTE_MODULE_MAP) {
    if (pathname === prefix || pathname.startsWith(prefix + '/')) return mod;
  }
  return null;
}

function base64urlDecode(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function base64urlEncode(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function verifyToken(token: string | undefined) {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  const expected = base64urlEncode(signature);

  if (sig !== expected) return null;
  try {
    const decoded = new TextDecoder().decode(base64urlDecode(data));
    const parsed = JSON.parse(decoded);
    if (parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Root → redirect unauthenticated users to /welcome
  if (pathname === '/') {
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    const session = await verifyToken(token);
    if (!session) {
      return NextResponse.redirect(new URL('/welcome', request.url));
    }
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = await verifyToken(token);

  // Super admin paths
  const isSuperAdmin = SUPER_ADMIN_PATHS.some((p) => pathname.startsWith(p));
  if (isSuperAdmin) {
    if (!session || session.role !== 'SUPER_ADMIN') {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      return NextResponse.redirect(new URL('/super-admin/login', request.url));
    }
    return NextResponse.next();
  }

  // Always allow the permissions check endpoint
  if (pathname === '/api/rbac/my-permissions') return NextResponse.next();

  // Module-level permission check for tenant users with restricted roles
  const requiredModule = getRequiredModule(pathname);
  if (requiredModule && session?.role === 'TENANT_USER' && session.modules) {
    if (!session.modules.includes(requiredModule)) {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json({ error: 'Access denied' }, { status: 403 });
      }
      return NextResponse.redirect(new URL('/?denied=1', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/',
    '/masters/:path*',
    '/sales/:path*',
    '/purchase/:path*',
    '/inventory/:path*',
    '/reports/:path*',
    '/support/:path*',
    '/settings/:path*',
    '/super-admin/:path*',
    '/api/super-admin/:path*',
    '/api/companies/:path*',
    '/api/items/:path*',
    '/api/ledgers/:path*',
    '/api/gst-slabs/:path*',
    '/api/sales/:path*',
    '/api/purchase/:path*',
    '/api/inventory/:path*',
    '/api/reports/:path*',
    '/api/tickets/:path*',
    '/api/rbac/:path*',
  ],
};
