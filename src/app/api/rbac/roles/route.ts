import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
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

  const roles = await db.role.findMany({
    orderBy: { createdAt: 'asc' },
    include: { permissions: true, _count: { select: { users: true } } },
  });
  return NextResponse.json(roles);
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

  const { name, description, permissions } = await request.json();
  if (!name?.trim()) return NextResponse.json({ error: 'Role name is required' }, { status: 400 });

  const existing = await db.role.findUnique({ where: { name: name.trim() } });
  if (existing) return NextResponse.json({ error: `Role "${name}" already exists` }, { status: 409 });

  const role = await db.role.create({
    data: {
      name: name.trim(),
      description: description?.trim() || null,
      permissions: {
        create: (permissions || []).map((p: { module: string; permission: string }) => ({
          module: p.module,
          permission: p.permission,
        })),
      },
    },
    include: { permissions: true },
  });
  await logAudit({ action: 'CREATE', module: 'settings', recordId: role.id, recordRef: role.name });
  return NextResponse.json(role, { status: 201 });
}
