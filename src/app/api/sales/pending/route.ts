import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { requirePermission } from '@/lib/require-permission';

export async function GET(request: Request) {
  try {
    const auth = await requirePermission('sales_invoice', 'VIEW');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const { searchParams } = new URL(request.url);
    const docType = searchParams.get('docType');

    const items = await db.salesDocumentItem.findMany({
      where: docType ? { salesDocument: { docType } } : undefined,
      include: {
        salesDocument: {
          select: {
            id: true,
            docNumber: true,
            docType: true,
            docDate: true,
            customerName: true,
            billingChannel: true,
          },
        },
      },
      orderBy: { salesDocument: { createdAt: 'desc' } },
    });

    const pending = items
      .map((it) => {
        const qty = Number(it.quantity);
        const converted = Number(it.convertedQty);
        const remaining = Number((qty - converted).toFixed(4));
        return {
          id: it.id,
          docId: it.salesDocument.id,
          docNumber: it.salesDocument.docNumber,
          docType: it.salesDocument.docType,
          docDate: it.salesDocument.docDate,
          customerName: it.salesDocument.customerName,
          itemName: it.itemName,
          hsnCode: it.hsnCode,
          unit: it.unit,
          quantity: qty,
          convertedQty: converted,
          pendingQty: remaining,
        };
      })
      .filter((r) => r.pendingQty > 0);

    return NextResponse.json(pending);
  } catch (err) {
    console.error('GET /api/sales/pending error:', err);
    return NextResponse.json({ error: 'Failed to fetch pending report' }, { status: 500 });
  }
}
