import { NextRequest, NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { requirePermission } from '@/lib/require-permission';

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  const auth = await requirePermission('items', 'VIEW');
  if (!auth.allowed) return auth.response!;
  const { db, error, status } = await getActiveDb();
  if (error) return NextResponse.json({ error }, { status });

  const { id: itemId } = await params;
  const method = req.nextUrl.searchParams.get('method') || 'LAST_PURCHASE';

  try {
    // Get all purchase invoice line items for this item, ordered by date
    const purchaseLines = await db.purchaseDocumentItem.findMany({
      where: {
        itemId,
        purchaseDocument: { docType: 'PURCHASE_INVOICE', status: { not: 'CANCELLED' } },
      },
      include: { purchaseDocument: { select: { docDate: true, docNumber: true } } },
      orderBy: { purchaseDocument: { docDate: 'desc' } },
    });

    if (purchaseLines.length === 0) {
      // Fall back to item master purchase price
      const item = await db.item.findUnique({ where: { id: itemId }, select: { purchasePrice: true } });
      return NextResponse.json({
        costPrice: item ? Number(item.purchasePrice) : 0,
        method,
        source: 'ITEM_MASTER',
        purchaseCount: 0,
      });
    }

    let costPrice = 0;
    let source = 'PURCHASE_HISTORY';

    switch (method) {
      case 'LAST_PURCHASE': {
        // Latest purchase rate (after discount)
        const latest = purchaseLines[0];
        const rate = Number(latest.rate);
        const disc = Number(latest.discountPercent);
        costPrice = rate * (1 - disc / 100);
        break;
      }

      case 'AVERAGE': {
        // Weighted average: sum(qty * effective_rate) / sum(qty)
        let totalValue = 0, totalQty = 0;
        for (const pl of purchaseLines) {
          const qty = Number(pl.quantity);
          const rate = Number(pl.rate) * (1 - Number(pl.discountPercent) / 100);
          totalValue += qty * rate;
          totalQty += qty;
        }
        costPrice = totalQty > 0 ? totalValue / totalQty : 0;
        break;
      }

      case 'FIFO': {
        // Approximate FIFO: find the cost of remaining stock
        // Get current stock balance
        const stockBal = await db.stockBalance.findFirst({ where: { itemId } });
        const currentStock = stockBal ? Number(stockBal.currentStock) : 0;

        if (currentStock <= 0) {
          // No stock — use last purchase
          const latest = purchaseLines[0];
          costPrice = Number(latest.rate) * (1 - Number(latest.discountPercent) / 100);
          break;
        }

        // Walk purchases from oldest to newest, consume qty sold, cost the remainder
        const purchasesOldest = [...purchaseLines].reverse();
        // Total purchased
        const totalPurchased = purchasesOldest.reduce((s, pl) => s + Number(pl.quantity), 0);
        const consumed = totalPurchased - currentStock;

        let remaining = consumed;
        let fifoValue = 0, fifoQty = 0;

        for (const pl of purchasesOldest) {
          const qty = Number(pl.quantity);
          const effectiveRate = Number(pl.rate) * (1 - Number(pl.discountPercent) / 100);

          if (remaining >= qty) {
            // This batch is fully consumed
            remaining -= qty;
          } else {
            // Part of this batch remains in stock
            const availableFromBatch = qty - remaining;
            remaining = 0;
            fifoValue += availableFromBatch * effectiveRate;
            fifoQty += availableFromBatch;
          }
        }

        costPrice = fifoQty > 0 ? fifoValue / fifoQty : 0;
        break;
      }

      default:
        return NextResponse.json({ error: `Unknown method: ${method}` }, { status: 400 });
    }

    return NextResponse.json({
      costPrice: Math.round(costPrice * 100) / 100,
      method,
      source,
      purchaseCount: purchaseLines.length,
    });
  } catch (e: unknown) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
