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
    const ledgerId = searchParams.get('ledgerId');
    const itemId = searchParams.get('itemId');

    if (!ledgerId || !itemId) {
      return NextResponse.json({ error: 'ledgerId and itemId are required' }, { status: 400 });
    }

    const docs = await db.purchaseDocument.findMany({
      where: { supplierId: ledgerId, items: { some: { itemId } } },
      include: { items: { where: { itemId } } },
      orderBy: { docDate: 'desc' },
      take: 20,
    });

    const history = docs.flatMap((doc) =>
      doc.items.map((item) => ({
        docNumber: doc.docNumber,
        docType: doc.docType,
        docDate: doc.docDate,
        rate: Number(item.rate),
        discountPercent: Number(item.discountPercent),
        quantity: Number(item.quantity),
        unit: item.unit,
      }))
    );

    return NextResponse.json(history);
  } catch (err) {
    console.error('GET /api/purchase/rate-history error:', err);
    return NextResponse.json({ error: 'Failed to fetch rate history' }, { status: 500 });
  }
}
