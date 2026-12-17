import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { requirePermission } from '@/lib/require-permission';

export async function GET(request: Request) {
  try {
    const auth = await requirePermission('reports', 'VIEW');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const { searchParams } = new URL(request.url);
    const fromDate = searchParams.get('fromDate');
    const toDate = searchParams.get('toDate');
    const customerId = searchParams.get('customerId');
    const itemId = searchParams.get('itemId');

    if (!fromDate || !toDate) {
      return NextResponse.json({ error: 'fromDate and toDate are required' }, { status: 400 });
    }

    const from = new Date(fromDate);
    const to = new Date(toDate + 'T23:59:59.999Z');

    // Build where clause for sales documents
    const docWhere: Record<string, unknown> = {
      docType: 'SALES_INVOICE',
      docDate: { gte: from, lte: to },
      totalProfit: { not: null },
    };
    if (customerId) docWhere.customerId = customerId;

    // Fetch documents with items
    const docs = await db.salesDocument.findMany({
      where: docWhere,
      include: {
        items: {
          where: itemId ? { itemId, lineProfit: { not: null } } : { lineProfit: { not: null } },
        },
      },
      orderBy: { docDate: 'desc' },
    });

    // Summary by document
    const documentSummary = docs.map((d: Record<string, unknown>) => ({
      id: d.id,
      docNumber: d.docNumber,
      docDate: d.docDate,
      customerName: d.customerName,
      subtotal: Number(d.subtotal),
      grandTotal: Number(d.grandTotal),
      totalProfit: Number(d.totalProfit),
      margin: Number(d.subtotal) > 0 ? (Number(d.totalProfit) / Number(d.subtotal)) * 100 : 0,
      itemCount: (d.items as unknown[]).length,
    }));

    // Summary by item (aggregate across all docs)
    const itemMap = new Map<string, { itemId: string; itemName: string; totalQty: number; totalRevenue: number; totalCost: number; totalProfit: number }>();
    for (const doc of docs) {
      for (const item of (doc as unknown as { items: { itemId: string | null; itemName: string; quantity: unknown; taxableAmount: unknown; costPrice: unknown; lineProfit: unknown }[] }).items) {
        if (!item.itemId) continue;
        const existing = itemMap.get(item.itemId) || { itemId: item.itemId, itemName: item.itemName, totalQty: 0, totalRevenue: 0, totalCost: 0, totalProfit: 0 };
        const qty = Number(item.quantity);
        existing.totalQty += qty;
        existing.totalRevenue += Number(item.taxableAmount);
        existing.totalCost += Number(item.costPrice) * qty;
        existing.totalProfit += Number(item.lineProfit);
        itemMap.set(item.itemId, existing);
      }
    }
    const itemSummary = Array.from(itemMap.values())
      .map(i => ({ ...i, margin: i.totalRevenue > 0 ? (i.totalProfit / i.totalRevenue) * 100 : 0 }))
      .sort((a, b) => b.totalProfit - a.totalProfit);

    // Monthly trend
    const monthlyMap = new Map<string, { month: string; revenue: number; profit: number; count: number }>();
    for (const d of documentSummary) {
      const dt = new Date(d.docDate as unknown as string);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const existing = monthlyMap.get(key) || { month: key, revenue: 0, profit: 0, count: 0 };
      existing.revenue += d.subtotal;
      existing.profit += d.totalProfit;
      existing.count += 1;
      monthlyMap.set(key, existing);
    }
    const monthlyTrend = Array.from(monthlyMap.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .map(m => ({
        month: m.month,
        revenue: Math.round(m.revenue * 100) / 100,
        profit: Math.round(m.profit * 100) / 100,
        margin: m.revenue > 0 ? Math.round((m.profit / m.revenue) * 10000) / 100 : 0,
        invoiceCount: m.count,
      }));

    // Totals
    const totalRevenue = documentSummary.reduce((s, d) => s + d.subtotal, 0);
    const totalProfit = documentSummary.reduce((s, d) => s + d.totalProfit, 0);
    const totalGrand = documentSummary.reduce((s, d) => s + d.grandTotal, 0);

    return NextResponse.json({
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalProfit: Math.round(totalProfit * 100) / 100,
      totalGrand: Math.round(totalGrand * 100) / 100,
      overallMargin: totalRevenue > 0 ? Math.round((totalProfit / totalRevenue) * 10000) / 100 : 0,
      invoiceCount: docs.length,
      documentSummary,
      itemSummary,
      monthlyTrend,
    });
  } catch (e: unknown) {
    console.error('GET /api/reports/profit-report error:', e);
    return NextResponse.json({ error: 'Failed to generate profit report' }, { status: 500 });
  }
}
