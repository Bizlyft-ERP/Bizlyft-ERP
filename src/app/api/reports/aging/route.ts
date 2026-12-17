import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { requirePermission } from '@/lib/require-permission';

function getAgingBucket(daysOutstanding: number): string {
  if (daysOutstanding <= 30) return '0-30';
  if (daysOutstanding <= 60) return '31-60';
  if (daysOutstanding <= 90) return '61-90';
  return '90+';
}

export async function GET(request: Request) {
  try {
    const auth = await requirePermission('reports', 'VIEW');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'customer';
    const now = new Date();

    if (type === 'customer') {
      const invoices = await db.salesDocument.findMany({
        where: {
          docType: 'SALES_INVOICE',
          status: { not: 'PAID' },
        },
        orderBy: { docDate: 'asc' },
      });

      const ledgerMap: Record<string, { name: string; buckets: Record<string, number>; total: number }> = {};

      for (const inv of invoices) {
        const key = inv.customerId || inv.customerName;
        if (!ledgerMap[key]) ledgerMap[key] = { name: inv.customerName, buckets: { '0-30': 0, '31-60': 0, '61-90': 0, '90+': 0 }, total: 0 };
        const days = Math.floor((now.getTime() - new Date(inv.docDate).getTime()) / (1000 * 60 * 60 * 24));
        const bucket = getAgingBucket(days);
        const amount = Number(inv.grandTotal);
        ledgerMap[key].buckets[bucket] += amount;
        ledgerMap[key].total += amount;
      }

      const rows = Object.values(ledgerMap)
        .sort((a, b) => b.total - a.total)
        .map((r) => ({
          name: r.name,
          current: Number(r.buckets['0-30'].toFixed(2)),
          days31_60: Number(r.buckets['31-60'].toFixed(2)),
          days61_90: Number(r.buckets['61-90'].toFixed(2)),
          days90plus: Number(r.buckets['90+'].toFixed(2)),
          total: Number(r.total.toFixed(2)),
        }));

      return NextResponse.json({ type: 'customer', rows });
    } else {
      let rows: { name: string; current: number; days31_60: number; days61_90: number; days90plus: number; total: number }[] = [];

      try {
        const invoices = await db.purchaseDocument.findMany({
          where: {
            docType: 'PURCHASE_INVOICE',
            status: { not: 'PAID' },
          },
          orderBy: { docDate: 'asc' },
        });

        const ledgerMap: Record<string, { name: string; buckets: Record<string, number>; total: number }> = {};

        for (const inv of invoices) {
          const key = inv.supplierId || inv.supplierName;
          if (!ledgerMap[key]) ledgerMap[key] = { name: inv.supplierName, buckets: { '0-30': 0, '31-60': 0, '61-90': 0, '90+': 0 }, total: 0 };
          const days = Math.floor((now.getTime() - new Date(inv.docDate).getTime()) / (1000 * 60 * 60 * 24));
          const bucket = getAgingBucket(days);
          const amount = Number(inv.grandTotal);
          ledgerMap[key].buckets[bucket] += amount;
          ledgerMap[key].total += amount;
        }

        rows = Object.values(ledgerMap)
          .sort((a, b) => b.total - a.total)
          .map((r) => ({
            name: r.name,
            current: Number(r.buckets['0-30'].toFixed(2)),
            days31_60: Number(r.buckets['31-60'].toFixed(2)),
            days61_90: Number(r.buckets['61-90'].toFixed(2)),
            days90plus: Number(r.buckets['90+'].toFixed(2)),
            total: Number(r.total.toFixed(2)),
          }));
      } catch {
        // PurchaseDocument table may not have data yet
      }

      return NextResponse.json({ type: 'supplier', rows });
    }
  } catch (err) {
    console.error('GET /api/reports/aging error:', err);
    return NextResponse.json({ error: 'Failed to generate aging report' }, { status: 500 });
  }
}
