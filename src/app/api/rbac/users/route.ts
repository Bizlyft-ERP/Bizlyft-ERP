import { NextResponse } from 'next/server';
import { getSession, hashPassword } from '@/lib/auth';
import { getActiveDb } from '@/lib/tenant-prisma';
import { requirePermission } from '@/lib/require-permission';
import { logAudit } from '@/lib/audit';

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== 'TENANT_USER') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const auth = await requirePermission('settings', 'VIEW');
  if (!auth.allowed) return auth.response!;
  const { db, error, status } = await getActiveDb();
  if (error) return NextResponse.json({ error }, { status });

  const users = await db.tenantUser.findMany({
    orderBy: { createdAt: 'asc' },
    select: { id: true, username: true, fullName: true, email: true, active: true, lastLogin: true, createdAt: true, role: { select: { id: true, name: true } } },
  });
  return NextResponse.json(users);
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== 'TENANT_USER') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const auth = await requirePermission('settings', 'CREATE');
  if (!auth.allowed) return auth.response!;
  const { db, error, status } = await getActiveDb();
  if (error) return NextResponse.json({ error }, { status });

  const { username, password, fullName, email, roleId } = await request.json();
  if (!username?.trim() || !password || !fullName?.trim() || !roleId) {
    return NextResponse.json({ error: 'Username, password, full name, and role are required' }, { status: 400 });
  }

  const existing = await db.tenantUser.findUnique({ where: { username: username.trim() } });
  if (existing) return NextResponse.json({ error: `Username "${username}" already exists` }, { status: 409 });

  const user = await db.tenantUser.create({
    data: {
      username: username.trim(),
      password: hashPassword(password),
      fullName: fullName.trim(),
      email: email?.trim() || null,
      roleId,
    },
    select: { id: true, username: true, fullName: true, email: true, active: true, role: { select: { id: true, name: true } } },
  });
  await logAudit({ action: 'CREATE', module: 'settings', recordId: user.id, recordRef: user.username });
  return NextResponse.json(user, { status: 201 });
}
