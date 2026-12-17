import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  const session = await getSession();
  if (!session || session.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const companyCode = searchParams.get('companyCode');
  const days = parseInt(searchParams.get('days') || '30', 10);

  const since = new Date();
  since.setDate(since.getDate() - days);

  const where: Record<string, unknown> = { date: { gte: since } };
  if (companyCode) where.companyCode = companyCode;

  const logs = await prisma.usageLog.findMany({
    where,
    orderBy: { date: 'asc' },
  });

  // Aggregate per tenant
  const tenants = await prisma.tenant.findMany({ where: { status: 'ACTIVE' }, select: { companyCode: true, companyName: true } });
  const summary = tenants.map((t) => {
    const tenantLogs = logs.filter((l) => l.companyCode === t.companyCode);
    return {
      companyCode: t.companyCode,
      companyName: t.companyName,
      totalApiCalls: tenantLogs.reduce((sum, l) => sum + l.apiCalls, 0),
      peakActiveUsers: tenantLogs.length ? Math.max(...tenantLogs.map((l) => l.activeUsers)) : 0,
      latestStorageKb: tenantLogs.length ? Number(tenantLogs[tenantLogs.length - 1].storageKb) : 0,
      dailyData: tenantLogs.map((l) => ({
        date: l.date,
        apiCalls: l.apiCalls,
        activeUsers: l.activeUsers,
        storageKb: Number(l.storageKb),
      })),
    };
  });

  return NextResponse.json({ summary, totalTenants: tenants.length });
}
