import { NextResponse } from 'next/server';
import { SESSION_COOKIE, signSession } from '@/lib/auth';
import { rateLimit, getClientIp } from '@/lib/rate-limit';
import { logActivity } from '@/lib/activity-log';

const SUPER_ADMIN_EMAIL = process.env.SUPER_ADMIN_EMAIL || 'admin@bizlyft.com';
const SUPER_ADMIN_PASSWORD = process.env.SUPER_ADMIN_PASSWORD || 'admin123';

export async function POST(request: Request) {
  const limited = rateLimit(`auth:super-admin:${getClientIp(request)}`);
  if (limited) return limited;

  try {
    const { email, password } = await request.json();
    if (email !== SUPER_ADMIN_EMAIL || password !== SUPER_ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Invalid super-admin credentials' }, { status: 401 });
    }

    const token = signSession({ role: 'SUPER_ADMIN', username: email });
    const res = NextResponse.json({ ok: true, role: 'SUPER_ADMIN' });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    logActivity({ username: email, action: 'LOGIN', resource: 'SuperAdminAuth', ipAddress: getClientIp(request) });
    return res;
  } catch {
    return NextResponse.json({ error: 'Login failed' }, { status: 500 });
  }
}
