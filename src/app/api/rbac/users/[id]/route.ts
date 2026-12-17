import { NextResponse } from 'next/server';
import { getSession, hashPassword } from '@/lib/auth';
import { getActiveDb } from '@/lib/tenant-prisma';
import { requirePermission } from '@/lib/require-permission';
import { logAudit } from '@/lib/audit';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== 'TENANT_USER') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const auth = await requirePermission('settings', 'EDIT');
  if (!auth.allowed) return auth.response!;
  const { db, error, status } = await getActiveDb();
  if (error) return NextResponse.json({ error }, { status });

  const { id } = await params;
  const body = await request.json();
  const data: Record<string, unknown> = {};
  if (body.fullName !== undefined) data.fullName = body.fullName.trim();
  if (body.email !== undefined) data.email = body.email.trim() || null;
  if (body.roleId !== undefined) data.roleId = body.roleId;
  if (body.active !== undefined) data.active = body.active;
  if (body.password) data.password = hashPassword(body.password);

  const updated = await db.tenantUser.update({
    where: { id },
    data,
    select: { id: true, username: true, fullName: true, email: true, active: true, role: { select: { id: true, name: true } } },
  });
  await logAudit({ action: 'UPDATE', module: 'settings', recordId: updated.id, recordRef: updated.username });
  return NextResponse.json(updated);
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== 'TENANT_USER') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const auth = await requirePermission('settings', 'DELETE');
  if (!auth.allowed) return auth.response!;
  const { db, error, status } = await getActiveDb();
  if (error) return NextResponse.json({ error }, { status });

  const { id } = await params;
  await db.tenantUser.delete({ where: { id } });
  await logAudit({ action: 'DELETE', module: 'settings', recordId: id });
  return NextResponse.json({ ok: true });
}
