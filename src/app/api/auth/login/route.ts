import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword, SESSION_COOKIE, signSession } from '@/lib/auth';
import { rateLimit, getClientIp } from '@/lib/rate-limit';
import { logActivity } from '@/lib/activity-log';

const SUPER_ADMIN_EMAIL = process.env.SUPER_ADMIN_EMAIL || 'admin@bizlyft.com';
const SUPER_ADMIN_PASSWORD = process.env.SUPER_ADMIN_PASSWORD || 'admin123';

export async function POST(request: Request) {
  const limited = rateLimit(`auth:login:${getClientIp(request)}`);
  if (limited) return limited;

  try {
    const body = await request.json();
    const userId = (body.userId || '').trim();
    const password = body.password || '';

    if (!userId || !password) {
      return NextResponse.json({ error: 'User ID and password are required.' }, { status: 400 });
    }

    const atIdx = userId.lastIndexOf('@');

    // If it looks like an email (domain has a dot), try super-admin
    if (atIdx > 0) {
      const afterAt = userId.slice(atIdx + 1);
      if (afterAt.includes('.')) {
        // Email-style → super admin
        if (userId.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase() && password === SUPER_ADMIN_PASSWORD) {
          const token = signSession({ role: 'SUPER_ADMIN', username: userId });
          const res = NextResponse.json({ ok: true, role: 'SUPER_ADMIN' });
          res.cookies.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7 });
          logActivity({ username: userId, action: 'LOGIN', resource: 'SuperAdminAuth', ipAddress: getClientIp(request) });
          return res;
        }
        return NextResponse.json({ error: 'Invalid credentials.' }, { status: 401 });
      }
    }

    // username@COMPANYCODE format
    if (atIdx < 1) {
      return NextResponse.json({ error: 'Use format: username@CompanyCode' }, { status: 400 });
    }

    const username = userId.slice(0, atIdx).trim();
    const companyCode = userId.slice(atIdx + 1).trim().toUpperCase();

    if (!username || !companyCode) {
      return NextResponse.json({ error: 'Use format: username@CompanyCode' }, { status: 400 });
    }

    const tenant = await prisma.tenant.findUnique({ where: { companyCode } });

    if (!tenant) {
      return NextResponse.json({ error: 'Invalid company code or credentials.' }, { status: 401 });
    }

    if (tenant.status !== 'ACTIVE') {
      return NextResponse.json({ error: 'Subscription suspended. Contact your software provider.' }, { status: 403 });
    }

    if (tenant.adminUser !== username || tenant.adminPass !== hashPassword(password)) {
      return NextResponse.json({ error: 'Invalid username or password.' }, { status: 401 });
    }

    const token = signSession({
      role: 'TENANT_USER',
      username,
      companyCode: tenant.companyCode,
      tenantId: tenant.id,
    });

    const res = NextResponse.json({ ok: true, role: 'TENANT_USER', companyCode: tenant.companyCode, companyName: tenant.companyName });
    res.cookies.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7 });
    logActivity({ tenantId: tenant.id, companyCode: tenant.companyCode, username, action: 'LOGIN', resource: 'CustomerAuth', ipAddress: getClientIp(request) });
    return res;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Login failed' }, { status: 500 });
  }
}
