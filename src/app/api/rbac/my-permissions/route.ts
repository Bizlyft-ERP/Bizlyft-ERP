import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getActiveDb } from '@/lib/tenant-prisma';
import { MODULES } from '@/lib/rbac';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  // Super admin sees everything — not relevant for tenant sidebar
  if (session.role === 'SUPER_ADMIN') {
    return NextResponse.json({ isAdmin: true, permissions: MODULES.map((m) => ({ module: m.key, permission: 'FULL' })) });
  }

  if (session.role !== 'TENANT_USER' || !session.companyCode) {
    return NextResponse.json({ isAdmin: true, permissions: [] });
  }

  const { db, error, status } = await getActiveDb();
  if (error) return NextResponse.json({ error }, { status });

  // Check if the logged-in user is the tenant admin (from Tenant record) — full access
  const tenantUser = await db.tenantUser.findUnique({
    where: { username: session.username },
    include: { role: { include: { permissions: true } } },
  });

  if (!tenantUser) {
    // Admin user from Tenant record (not in TenantUser table) — full access
    return NextResponse.json({ isAdmin: true, permissions: MODULES.map((m) => ({ module: m.key, permission: 'FULL' })) });
  }

  return NextResponse.json({
    isAdmin: false,
    permissions: tenantUser.role.permissions.map((p) => ({ module: p.module, permission: p.permission })),
  });
}
