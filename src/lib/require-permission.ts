import { NextResponse } from 'next/server';
import { getSession } from './auth';
import { getActiveDb } from './tenant-prisma';
import type { ModuleKey, Permission } from './rbac';

export async function requirePermission(
  module: ModuleKey,
  level: Permission = 'VIEW'
): Promise<{ allowed: boolean; response?: NextResponse }> {
  const session = await getSession();
  if (!session) {
    return { allowed: false, response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }

  if (session.role === 'SUPER_ADMIN') return { allowed: true };

  if (session.role !== 'TENANT_USER' || !session.companyCode) {
    return { allowed: false, response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }

  const { db, error, status } = await getActiveDb();
  if (error) return { allowed: false, response: NextResponse.json({ error }, { status }) };

  const tenantUser = await db.tenantUser.findUnique({
    where: { username: session.username },
    include: { role: { include: { permissions: true } } },
  });

  // Admin user from Tenant record (not in TenantUser table) — full access
  if (!tenantUser) return { allowed: true };

  const perm = tenantUser.role.permissions.find((p) => p.module === module);
  if (!perm) {
    return { allowed: false, response: NextResponse.json({ error: 'Access denied' }, { status: 403 }) };
  }

  if (perm.permission === 'FULL') return { allowed: true };
  const levels: Permission[] = ['VIEW', 'CREATE', 'EDIT', 'DELETE', 'FULL'];
  if (levels.indexOf(perm.permission as Permission) >= levels.indexOf(level)) {
    return { allowed: true };
  }

  return { allowed: false, response: NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 }) };
}
