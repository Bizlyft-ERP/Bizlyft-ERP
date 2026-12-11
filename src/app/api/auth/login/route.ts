import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword, SESSION_COOKIE, signSession } from '@/lib/auth';
import { rateLimit, getClientIp } from '@/lib/rate-limit';

export async function POST(request: Request) {
  const limited = rateLimit(`auth:login:${getClientIp(request)}`);
  if (limited) return limited;

  try {
    const body = await request.json();
    let username = (body.username || '').trim();
    let companyCode = (body.companyCode || '').trim().toUpperCase();
    const password = body.password || '';

    // Support "username@COMPANYCODE" suffix format in the username field
    if (!companyCode && username.includes('@')) {
      const idx = username.lastIndexOf('@');
      companyCode = username.slice(idx + 1).trim().toUpperCase();
      username = username.slice(0, idx).trim();
    }

    if (!username || !companyCode || !password) {
      return NextResponse.json(
        { error: 'Username, Company Code, and Password are required.' },
        { status: 400 }
      );
    }

    const tenant = await prisma.tenant.findUnique({
      where: { companyCode },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Invalid company code or credentials.' }, { status: 401 });
    }

    if (tenant.status !== 'ACTIVE') {
      return NextResponse.json(
        { error: 'Subscription suspended. Please contact your software provider.' },
        { status: 403 }
      );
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

    const res = NextResponse.json({
      ok: true,
      companyCode: tenant.companyCode,
      companyName: tenant.companyName,
    });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (error) {
    console.error('Tenant login error:', error);
    return NextResponse.json({ error: 'Login failed' }, { status: 500 });
  }
}
