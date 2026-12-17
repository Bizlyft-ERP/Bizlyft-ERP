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

    const record = await db.ledgerItemRate.findUnique({
      where: { ledgerId_itemId: { ledgerId, itemId } },
    });

    if (!record) {
      return NextResponse.json({ found: false });
    }

    return NextResponse.json({
      found: true,
      rate: Number(record.rate),
      discountPercent: Number(record.discountPercent),
      voucherType: record.voucherType,
      updatedAt: record.updatedAt,
    });
  } catch (err) {
    console.error('GET /api/purchase/last-rate error:', err);
    return NextResponse.json({ error: 'Failed to fetch last rate' }, { status: 500 });
  }
}
