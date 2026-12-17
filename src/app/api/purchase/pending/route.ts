import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { requirePermission } from '@/lib/require-permission';

export async function GET(request: Request) {
  try {
    const auth = await requirePermission('purchase_invoice', 'VIEW');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const { searchParams } = new URL(request.url);
    const docType = searchParams.get('docType');

    const items = await db.purchaseDocumentItem.findMany({
      where: docType ? { purchaseDocument: { docType } } : undefined,
      include: {
        purchaseDocument: {
          select: {
            id: true,
            docNumber: true,
            docType: true,
            docDate: true,
            supplierName: true,
          },
        },
      },
      orderBy: { purchaseDocument: { createdAt: 'desc' } },
    });

    const pending = items
      .map((it) => {
        const qty = Number(it.quantity);
        const converted = Number(it.convertedQty);
        const remaining = Number((qty - converted).toFixed(4));
        return {
          id: it.id,
          docId: it.purchaseDocument.id,
          docNumber: it.purchaseDocument.docNumber,
          docType: it.purchaseDocument.docType,
          docDate: it.purchaseDocument.docDate,
          supplierName: it.purchaseDocument.supplierName,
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
    console.error('GET /api/purchase/pending error:', err);
    return NextResponse.json({ error: 'Failed to fetch pending report' }, { status: 500 });
  }
}
