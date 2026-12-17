import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { requirePermission } from '@/lib/require-permission';
import { logAudit } from '@/lib/audit';

export async function GET(request: Request) {
  try {
    const auth = await requirePermission('inventory_movements', 'VIEW');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const { searchParams } = new URL(request.url);
    const itemId = searchParams.get('itemId');
    const type = searchParams.get('type');

    const where: Record<string, string> = {};
    if (itemId) where.itemId = itemId;
    if (type) where.movementType = type;

    const movements = await db.stockMovement.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    return NextResponse.json(movements);
  } catch (err) {
    console.error('GET /api/inventory/movements error:', err);
    return NextResponse.json({ error: 'Failed to fetch movements' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requirePermission('inventory_movements', 'CREATE');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const body = await request.json();
    const { itemId, quantity, notes } = body;

    if (!itemId || quantity === undefined || quantity === 0) {
      return NextResponse.json({ error: 'itemId and non-zero quantity are required' }, { status: 400 });
    }

    const qty = Number(quantity);

    const result = await db.$transaction(async (tx: Parameters<Parameters<typeof db.$transaction>[0]>[0]) => {
      const movement = await tx.stockMovement.create({
        data: {
          itemId,
          movementType: 'ADJUSTMENT',
          quantity: Math.abs(qty),
          reference: `ADJ-${Date.now()}`,
          referenceType: 'MANUAL_ADJUSTMENT',
          referenceId: 'manual',
          notes: notes || (qty > 0 ? 'Manual stock addition' : 'Manual stock reduction'),
        },
      });

      await tx.stockBalance.upsert({
        where: { itemId },
        update: { currentStock: { increment: qty } },
        create: { itemId, currentStock: Math.max(0, qty) },
      });

      return movement;
    });

    await logAudit({ action: 'CREATE', module: 'inventory', recordId: result.id });
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    console.error('POST /api/inventory/movements error:', err);
    return NextResponse.json({ error: 'Failed to create adjustment' }, { status: 500 });
  }
}
