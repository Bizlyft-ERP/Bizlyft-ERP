import { NextResponse } from 'next/server';
import { execSync } from 'child_process';
import { prisma } from '@/lib/prisma';
import { getSession, hashPassword } from '@/lib/auth';
import { logActivity } from '@/lib/activity-log';

function provisionDatabase(companyCode: string, databaseUrl: string) {
  const dbName = `Bizlyft-${companyCode}`;
  const instance = process.env.SQL_SERVER_INSTANCE || 'SQLEXPRESS';
  const serverArg = `.\\${instance}`;

  // Create the database via sqlcmd
  execSync(
    `sqlcmd -S ${serverArg} -E -Q "IF DB_ID('${dbName}') IS NULL CREATE DATABASE [${dbName}]"`,
    { timeout: 30000 }
  );

  // Push the Prisma schema to the new database
  execSync(
    `npx prisma db push --skip-generate --accept-data-loss`,
    { timeout: 60000, env: { ...process.env, DATABASE_URL: databaseUrl }, cwd: process.cwd() }
  );
}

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

    const existing = await prisma.tenant.findUnique({ where: { companyCode } });
    if (existing) {
      return NextResponse.json(
        { error: `Company code "${companyCode}" is already in use.` },
        { status: 409 }
      );
    }

    const instance = process.env.SQL_SERVER_INSTANCE || 'SQLEXPRESS';
    const password = process.env.SQL_PASSWORD || '';
    const base = `sqlserver://localhost;database=Bizlyft-${companyCode};trustServerCertificate=true;instanceName=${instance}`;
    const databaseUrl = password
      ? `${base};user=sa;password=${password}`
      : `${base};integratedSecurity=true`;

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

    // Create the SQL Server database and push the schema
    try {
      provisionDatabase(companyCode, databaseUrl);
    } catch (provisionError) {
      // Roll back the tenant row if provisioning fails
      await prisma.tenant.delete({ where: { id: tenant.id } });
      console.error('Database provisioning failed:', provisionError);
      return NextResponse.json(
        { error: 'Failed to provision database. Tenant rolled back.' },
        { status: 500 }
      );
    }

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
