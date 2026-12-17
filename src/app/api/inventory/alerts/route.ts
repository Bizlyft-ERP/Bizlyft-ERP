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
      select: { id: true, sku: true, name: true, category: true, baseUnit: true, minStockLevel: true, maxStockLevel: true },
    });

    const balances = await db.stockBalance.findMany();
    const balanceMap = new Map(
      balances.map((b: { itemId: string; currentStock: unknown }) => [b.itemId, Number(b.currentStock)]),
    );

    const alerts: Array<{
      id: string; sku: string; name: string; category: string; unit: string;
      currentStock: number; minStockLevel: number; maxStockLevel: number;
      alertType: 'LOW' | 'OUT_OF_STOCK' | 'OVERSTOCK';
    }> = [];

    for (const item of items) {
      const currentStock = balanceMap.get(item.id) ?? 0;

      if (currentStock === 0 && item.minStockLevel > 0) {
        alerts.push({
          id: item.id, sku: item.sku, name: item.name, category: item.category,
          unit: item.baseUnit, currentStock, minStockLevel: item.minStockLevel,
          maxStockLevel: item.maxStockLevel, alertType: 'OUT_OF_STOCK',
        });
      } else if (currentStock > 0 && currentStock <= item.minStockLevel) {
        alerts.push({
          id: item.id, sku: item.sku, name: item.name, category: item.category,
          unit: item.baseUnit, currentStock, minStockLevel: item.minStockLevel,
          maxStockLevel: item.maxStockLevel, alertType: 'LOW',
        });
      } else if (item.maxStockLevel > 0 && currentStock >= item.maxStockLevel) {
        alerts.push({
          id: item.id, sku: item.sku, name: item.name, category: item.category,
          unit: item.baseUnit, currentStock, minStockLevel: item.minStockLevel,
          maxStockLevel: item.maxStockLevel, alertType: 'OVERSTOCK',
        });
      }
    }

    alerts.sort((a, b) => {
      const priority = { OUT_OF_STOCK: 0, LOW: 1, OVERSTOCK: 2 };
      return priority[a.alertType] - priority[b.alertType];
    });

    return NextResponse.json({
      totalAlerts: alerts.length,
      outOfStock: alerts.filter((a) => a.alertType === 'OUT_OF_STOCK').length,
      lowStock: alerts.filter((a) => a.alertType === 'LOW').length,
      overstock: alerts.filter((a) => a.alertType === 'OVERSTOCK').length,
      alerts,
    });
  } catch (err) {
    console.error('GET /api/inventory/alerts error:', err);
    return NextResponse.json({ error: 'Failed to fetch stock alerts' }, { status: 500 });
  }
}
