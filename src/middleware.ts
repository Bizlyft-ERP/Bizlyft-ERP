import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

const SECRET = process.env.SESSION_SECRET || 'dev-secret-change-me';
const SESSION_COOKIE = 'erp_session';

const SUPER_ADMIN_PATHS = [
  '/super-admin/dashboard',
  '/super-admin/activity',
  '/super-admin/announcements',
  '/api/super-admin/dashboard',
  '/api/super-admin/activity',
  '/api/super-admin/announcements',
];

function verifyToken(token: string | undefined) {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
  if (sig !== expected) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtected = SUPER_ADMIN_PATHS.some((p) => pathname.startsWith(p));
  if (!isProtected) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = verifyToken(token);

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
    '/super-admin/dashboard/:path*',
    '/super-admin/activity/:path*',
    '/super-admin/announcements/:path*',
    '/api/super-admin/dashboard/:path*',
    '/api/super-admin/activity/:path*',
    '/api/super-admin/announcements/:path*',
  ],
};
