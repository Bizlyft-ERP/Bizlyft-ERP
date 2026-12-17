import { NextRequest, NextResponse } from 'next/server';

const SECRET = process.env.AUTH_SECRET || 'bizlyft-local-dev-secret-change-in-prod';
const SESSION_COOKIE = 'erp_session';

const SUPER_ADMIN_PATHS = [
  '/super-admin/dashboard',
  '/super-admin/activity',
  '/super-admin/announcements',
  '/api/super-admin/dashboard',
  '/api/super-admin/activity',
  '/api/super-admin/announcements',
];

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

  const isProtected = SUPER_ADMIN_PATHS.some((p) => pathname.startsWith(p));
  if (!isProtected) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = await verifyToken(token);

  if (!session || session.role !== 'SUPER_ADMIN') {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.redirect(new URL('/super-admin/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/',
    '/super-admin/dashboard/:path*',
    '/super-admin/activity/:path*',
    '/super-admin/announcements/:path*',
    '/api/super-admin/dashboard/:path*',
    '/api/super-admin/activity/:path*',
    '/api/super-admin/announcements/:path*',
  ],
};
