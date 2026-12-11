import { NextResponse } from 'next/server';
import { SESSION_COOKIE, getSession } from '@/lib/auth';
import { logActivity } from '@/lib/activity-log';

export async function POST(request: Request) {
  const session = await getSession();
  if (session) {
    logActivity({
      tenantId: session.tenantId,
      companyCode: session.companyCode,
      username: session.username,
      action: 'LOGOUT',
      ipAddress: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1',
    });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return res;
}
