import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { requirePermission } from '@/lib/require-permission';
import { logAudit } from '@/lib/audit';

export async function GET() {
  try {
    const auth = await requirePermission('items', 'VIEW');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });
    const items = await db.item.findMany({
      include: { gstSlab: true },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(items);
  } catch (error) {
    console.error('GET /api/items error:', error);
    return NextResponse.json({ error: 'Failed to fetch items' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requirePermission('items', 'CREATE');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });
    const body = await request.json();
    const {
      sku,
      barcode,
      name,
      description,
      category,
      brand,
      hsnCode,
      gstSlabId,
      baseUnit,
      purchaseUnit,
      conversionFactor,
      purchasePrice,
      sellingPrice,
      mrp,
      minStockLevel,
    } = body;

    if (!sku || !name || !category || !hsnCode || !gstSlabId) {
      return NextResponse.json(
        { error: 'SKU, Name, Category, HSN Code, and GST Slab are required.' },
        { status: 400 }
      );
    }

    const item = await db.item.create({
      data: {
        sku: sku.toUpperCase(),
        barcode: barcode || null,
        name,
        description: description || null,
        category,
        brand: brand || null,
        hsnCode,
        gstSlabId,
        baseUnit: baseUnit || 'PCS',
        purchaseUnit: purchaseUnit || null,
        conversionFactor: Number(conversionFactor) || 1,
        purchasePrice: Number(purchasePrice) || 0,
        sellingPrice: Number(sellingPrice) || 0,
        mrp: mrp ? Number(mrp) : null,
        minStockLevel: Number(minStockLevel) || 0,
      },
      include: { gstSlab: true },
    });

    await logAudit({ action: 'CREATE', module: 'items', recordId: item.id, recordRef: item.name });
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error('POST /api/items error:', error);
    return NextResponse.json({ error: 'Failed to create item' }, { status: 500 });
  }
}
