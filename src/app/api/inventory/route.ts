import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { requirePermission } from '@/lib/require-permission';

export async function GET() {
  try {
    const auth = await requirePermission('inventory', 'VIEW');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const items = await db.item.findMany({
      where: { isActive: true },
      include: { gstSlab: true },
      orderBy: { name: 'asc' },
    });

    const balances = await db.stockBalance.findMany();
    const balanceMap = new Map(balances.map((b: { itemId: string; currentStock: unknown }) => [b.itemId, Number(b.currentStock)]));

    const result = items.map((item: { id: string; sku: string; name: string; category: string; baseUnit: string; minStockLevel: number }) => {
      const currentStock = balanceMap.get(item.id) ?? 0;
      return {
        id: item.id,
        sku: item.sku,
        name: item.name,
        category: item.category,
        unit: item.baseUnit,
        currentStock,
        minStockLevel: item.minStockLevel,
        isLowStock: currentStock <= item.minStockLevel,
      };
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error('GET /api/inventory error:', err);
    return NextResponse.json({ error: 'Failed to fetch inventory' }, { status: 500 });
  }
}
