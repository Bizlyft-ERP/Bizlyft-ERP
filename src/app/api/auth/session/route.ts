import { NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/auth';

export async function GET() {
  const session = await getSession();
  return NextResponse.json({ session });
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
