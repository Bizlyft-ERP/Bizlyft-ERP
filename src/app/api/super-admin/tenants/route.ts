import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { prisma } from '@/lib/prisma';
import { getSession, hashPassword } from '@/lib/auth';
import { logActivity } from '@/lib/activity-log';

async function requireSuperAdmin() {
  const session = await getSession();
  if (!session || session.role !== 'SUPER_ADMIN') {
    return false;
  }
  return true;
}

export async function GET() {
  if (!(await requireSuperAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const tenants = await prisma.tenant.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      companyCode: true,
      companyName: true,
      databaseUrl: true,
      adminUser: true,
      plan: true,
      status: true,
      expiresAt: true,
      createdAt: true,
    },
  });
  return NextResponse.json(tenants);
}

export async function POST(request: Request) {
  if (!(await requireSuperAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = await request.json();
    const companyCode = (body.companyCode || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const companyName = (body.companyName || '').trim();
    const adminUser = (body.adminUser || '').trim();
    const adminPassword = body.adminPassword || '';
    const plan = body.plan === 'ANNUAL' ? 'ANNUAL' : 'MONTHLY';

    if (!companyCode || !companyName || !adminUser || !adminPassword) {
      return NextResponse.json(
        { error: 'Company Code, Company Name, Admin Username, and Password are required.' },
        { status: 400 }
      );
    }

    const tenantsDir = path.join(process.cwd(), 'prisma', 'tenants');
    fs.mkdirSync(tenantsDir, { recursive: true });

    const dbFileName = `tenant_${companyCode}.db`;
    const dbFilePath = path.join(tenantsDir, dbFileName);
    const templatePath = path.join(process.cwd(), 'prisma', 'dev.db');

    if (fs.existsSync(templatePath) && !fs.existsSync(dbFilePath)) {
      fs.copyFileSync(templatePath, dbFilePath);
    }

    const databaseUrl = `file:./tenants/${dbFileName}`;
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + (plan === 'ANNUAL' ? 365 : 30));

    const tenant = await prisma.tenant.create({
      data: {
        companyCode,
        companyName,
        databaseUrl,
        adminUser,
        adminPass: hashPassword(adminPassword),
        plan,
        status: 'ACTIVE',
        expiresAt,
      },
      select: {
        id: true,
        companyCode: true,
        companyName: true,
        databaseUrl: true,
        adminUser: true,
        plan: true,
        status: true,
        expiresAt: true,
        createdAt: true,
      },
    });

    logActivity({ tenantId: tenant.id, companyCode, username: adminUser, action: 'CREATE_TENANT', resource: 'Tenant', resourceId: tenant.id, details: { companyName, plan } });
    return NextResponse.json(tenant, { status: 201 });
  } catch (error) {
    console.error('Create tenant error:', error);
    return NextResponse.json({ error: 'Failed to create customer database' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (!(await requireSuperAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const { id, status } = await request.json();
    if (!id || (status !== 'ACTIVE' && status !== 'SUSPENDED')) {
      return NextResponse.json({ error: 'Valid id and status required' }, { status: 400 });
    }
    const updated = await prisma.tenant.update({
      where: { id },
      data: { status },
      select: {
        id: true,
        companyCode: true,
        companyName: true,
        status: true,
        plan: true,
      },
    });
    logActivity({ tenantId: updated.id, companyCode: updated.companyCode, action: 'TOGGLE_TENANT', resource: 'Tenant', resourceId: updated.id, details: { status, companyName: updated.companyName } });
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: 'Failed to update subscription status' }, { status: 500 });
  }
}
