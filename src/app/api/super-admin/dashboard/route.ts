import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { getPrismaForDatabase } from '@/lib/tenant-prisma';

async function requireSuperAdmin() {
  const session = await getSession();
  return session?.role === 'SUPER_ADMIN';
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

  const stats = await Promise.all(
    tenants.map(async (t) => {
      let invoiceCount = 0;
      let itemCount = 0;
      let ledgerCount = 0;
      let dbSizeKb = 0;

      try {
        const tenantDb = getPrismaForDatabase(t.databaseUrl);
        const [sales, purchases, items, ledgers] = await Promise.all([
          tenantDb.salesDocument.count({ where: { docType: 'SALES_INVOICE' } }).catch(() => 0),
          tenantDb.purchaseDocument.count({ where: { docType: 'PURCHASE_INVOICE' } }).catch(() => 0),
          tenantDb.item.count().catch(() => 0),
          tenantDb.ledger.count().catch(() => 0),
        ]);
        invoiceCount = sales + purchases;
        itemCount = items;
        ledgerCount = ledgers;
      } catch {
        // tenant DB may not be accessible
      }

      try {
        const dbPath = t.databaseUrl.replace('file:./', path.join(process.cwd(), 'prisma') + '/');
        const stat = fs.statSync(dbPath);
        dbSizeKb = Math.round(stat.size / 1024);
      } catch {
        // file may not exist
      }

      const daysLeft = t.expiresAt
        ? Math.max(0, Math.ceil((new Date(t.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
        : null;

      return {
        id: t.id,
        companyCode: t.companyCode,
        companyName: t.companyName,
        adminUser: t.adminUser,
        plan: t.plan,
        status: t.status,
        createdAt: t.createdAt,
        expiresAt: t.expiresAt,
        daysLeft,
        invoiceCount,
        itemCount,
        ledgerCount,
        dbSizeKb,
      };
    }),
  );

  const totalTenants = tenants.length;
  const activeTenants = tenants.filter((t) => t.status === 'ACTIVE').length;
  const suspendedTenants = totalTenants - activeTenants;
  const totalInvoices = stats.reduce((s, t) => s + t.invoiceCount, 0);
  const totalStorageKb = stats.reduce((s, t) => s + t.dbSizeKb, 0);

  return NextResponse.json({
    summary: {
      totalTenants,
      activeTenants,
      suspendedTenants,
      totalInvoices,
      totalStorageMb: Number((totalStorageKb / 1024).toFixed(1)),
    },
    tenants: stats,
  });
}
