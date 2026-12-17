import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { requirePermission } from '@/lib/require-permission';

export async function GET() {
  const auth = await requirePermission('dashboard', 'VIEW');
  if (!auth.allowed) return auth.response!;
  const { db, error, status } = await getActiveDb();
  if (error) return NextResponse.json({ error }, { status });

  try {
    const now = new Date();
    const fyYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
    const fyStart = new Date(fyYear, 3, 1);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      items, stockBalances, salesDocs, purchaseDocs, payments, receipts,
      recentSales, recentPurchases, ledgers,
    ] = await Promise.all([
      db.item.findMany({ where: { isActive: true }, select: { id: true, sku: true, name: true, minStockLevel: true } }),
      db.stockBalance.findMany({ select: { itemId: true, currentStock: true } }),
      db.salesDocument.aggregate({ where: { docType: 'SALES_INVOICE', status: { not: 'CANCELLED' }, docDate: { gte: fyStart } }, _sum: { grandTotal: true }, _count: true }),
      db.purchaseDocument.aggregate({ where: { docType: 'PURCHASE_INVOICE', status: { not: 'CANCELLED' }, docDate: { gte: fyStart } }, _sum: { grandTotal: true }, _count: true }),
      db.paymentVoucher.aggregate({ where: { status: { not: 'CANCELLED' }, voucherDate: { gte: fyStart } }, _sum: { amount: true }, _count: true }),
      db.receiptVoucher.aggregate({ where: { status: { not: 'CANCELLED' }, voucherDate: { gte: fyStart } }, _sum: { amount: true }, _count: true }),
      db.salesDocument.findMany({ where: { docType: 'SALES_INVOICE', status: { not: 'CANCELLED' } }, orderBy: { docDate: 'desc' }, take: 5, select: { id: true, docNumber: true, docDate: true, grandTotal: true, customerName: true } }),
      db.purchaseDocument.findMany({ where: { docType: 'PURCHASE_INVOICE', status: { not: 'CANCELLED' } }, orderBy: { docDate: 'desc' }, take: 5, select: { id: true, docNumber: true, docDate: true, grandTotal: true, supplierName: true } }),
      db.ledger.findMany({ where: { isActive: true, type: { in: ['CUSTOMER', 'SUPPLIER'] } }, select: { id: true, type: true, openingBalance: true, openingBalanceType: true } }),
    ]);

    // Compute receivables/payables from opening balances (simplified)
    let receivables = 0, payables = 0;
    for (const l of ledgers) {
      const bal = Number(l.openingBalance);
      if (l.type === 'CUSTOMER' && l.openingBalanceType === 'DR') receivables += bal;
      if (l.type === 'SUPPLIER' && l.openingBalanceType === 'CR') payables += bal;
    }

    // Compute low stock from items + balances
    const balMap = new Map(stockBalances.map((b: { itemId: string; currentStock: unknown }) => [b.itemId, Number(b.currentStock)]));
    const lowStockItems = items
      .map((item: { id: string; sku: string; name: string; minStockLevel: number }) => {
        const currentStock = balMap.get(item.id) ?? 0;
        return { ...item, currentStock, isLowStock: currentStock <= item.minStockLevel };
      })
      .filter((i: { isLowStock: boolean }) => i.isLowStock)
      .slice(0, 10);

    return NextResponse.json({
      totalItems: items.length,
      lowStockItems,
      lowStockCount: lowStockItems.length,
      totalSales: Number(salesDocs._sum.grandTotal ?? 0),
      salesCount: salesDocs._count,
      totalPurchases: Number(purchaseDocs._sum.grandTotal ?? 0),
      purchaseCount: purchaseDocs._count,
      totalPayments: Number(payments._sum.amount ?? 0),
      paymentCount: payments._count,
      totalReceipts: Number(receipts._sum.amount ?? 0),
      receiptCount: receipts._count,
      receivables,
      payables,
      recentSales: recentSales.map(s => ({ ...s, grandTotal: Number(s.grandTotal) })),
      recentPurchases: recentPurchases.map(p => ({ ...p, grandTotal: Number(p.grandTotal) })),
    });
  } catch (e: unknown) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
