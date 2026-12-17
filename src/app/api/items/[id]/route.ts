import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { requirePermission } from '@/lib/require-permission';
import { logAudit } from '@/lib/audit';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requirePermission('items', 'EDIT');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const { id } = await params;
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
      costingMethod,
    } = body;

    if (!sku || !name || !category || !hsnCode || !gstSlabId) {
      return NextResponse.json(
        { error: 'SKU, Name, Category, HSN Code, and GST Slab are required.' },
        { status: 400 }
      );
    }

    const updated = await db.item.update({
      where: { id },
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
        costingMethod: costingMethod || null,
      },
      include: { gstSlab: true },
    });

    await logAudit({ action: 'UPDATE', module: 'items', recordId: updated.id, recordRef: updated.name });
    return NextResponse.json(updated);
  } catch (err) {
    console.error('PATCH /api/items/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update item' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requirePermission('items', 'DELETE');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const { id } = await params;
    await db.item.delete({ where: { id } });
    await logAudit({ action: 'DELETE', module: 'items', recordId: id });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/items/[id] error:', err);
    return NextResponse.json({ error: 'Failed to delete item' }, { status: 500 });
  }
}
