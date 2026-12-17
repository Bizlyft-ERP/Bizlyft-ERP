import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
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
  const { name, description, permissions } = await request.json();

  const role = await db.role.findUnique({ where: { id } });
  if (!role) return NextResponse.json({ error: 'Role not found' }, { status: 404 });
  if (role.isSystem) return NextResponse.json({ error: 'Cannot edit system roles' }, { status: 403 });

  // Replace all permissions
  if (permissions) {
    await db.rolePermission.deleteMany({ where: { roleId: id } });
    await db.rolePermission.createMany({
      data: permissions.map((p: { module: string; permission: string }) => ({
        roleId: id,
        module: p.module,
        permission: p.permission,
      })),
    });
  }

  const updated = await db.role.update({
    where: { id },
    data: { name: name?.trim(), description: description?.trim() },
    include: { permissions: true },
  });
  await logAudit({ action: 'UPDATE', module: 'settings', recordId: updated.id, recordRef: updated.name });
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
  const role = await db.role.findUnique({ where: { id }, include: { _count: { select: { users: true } } } });
  if (!role) return NextResponse.json({ error: 'Role not found' }, { status: 404 });
  if (role.isSystem) return NextResponse.json({ error: 'Cannot delete system roles' }, { status: 403 });
  if (role._count.users > 0) return NextResponse.json({ error: 'Role has assigned users. Reassign them first.' }, { status: 400 });

  await db.role.delete({ where: { id } });
  await logAudit({ action: 'DELETE', module: 'settings', recordId: id });
  return NextResponse.json({ ok: true });
}
