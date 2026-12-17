import { NextResponse } from 'next/server';
import { prisma as controlPrisma } from '@/lib/prisma';
import { SESSION_COOKIE, signSession, hashPassword } from '@/lib/auth';
import { rateLimit, getClientIp } from '@/lib/rate-limit';
import { logActivity } from '@/lib/activity-log';
import { trackActiveUser } from '@/lib/usage-tracker';

export async function POST(request: Request) {
  const limited = rateLimit(`auth:customer:${getClientIp(request)}`);
  if (limited) return limited;

  try {
    const { username, companyCode, password } = await request.json();

    if (!username || !companyCode || !password) {
      return NextResponse.json(
        { error: 'Username, company code and password are required' },
        { status: 400 },
      );
    }

    const tenant = await controlPrisma.tenant.findUnique({
      where: { companyCode: companyCode.toUpperCase() },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Invalid company code' }, { status: 401 });
    }

    if (tenant.status !== 'ACTIVE') {
      return NextResponse.json(
        { error: 'Your subscription is suspended. Contact your software provider.' },
        { status: 403 },
      );
    }

    // Check credentials — admin user stored on tenant record
    if (tenant.adminUser !== username) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const hashedInput = hashPassword(password);
    if (hashedInput !== tenant.adminPass) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const token = signSession({
      role: 'TENANT_USER',
      username,
      companyCode: companyCode.toUpperCase(),
      tenantId: tenant.id,
    });

    const res = NextResponse.json({
      ok: true,
      role: 'TENANT_USER',
      companyName: tenant.companyName,
    });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    logActivity({ tenantId: tenant.id, companyCode: companyCode.toUpperCase(), username, action: 'LOGIN', resource: 'CustomerAuth', ipAddress: getClientIp(request) });
    trackActiveUser(companyCode.toUpperCase()).catch(() => {});
    return res;
  } catch {
    return NextResponse.json({ error: 'Login failed' }, { status: 500 });
  }
}
