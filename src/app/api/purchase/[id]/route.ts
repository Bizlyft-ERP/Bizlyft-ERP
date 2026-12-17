import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { createStockMovements, reverseStockMovements } from '@/lib/stock-movements';
import { requirePermission } from '@/lib/require-permission';
import { logAudit } from '@/lib/audit';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requirePermission('purchase_invoice', 'EDIT');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const { id } = await params;
    const body = await request.json();
    const supplierName = (body.supplierName || '').trim();
    const isInterState = Boolean(body.isInterState);
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!supplierName) {
      return NextResponse.json({ error: 'Supplier name is required.' }, { status: 400 });
    }
    if (rawItems.length === 0) {
      return NextResponse.json({ error: 'At least one line item is required.' }, { status: 400 });
    }

    let subtotal = 0;
    let cgstTotal = 0;
    let sgstTotal = 0;
    let igstTotal = 0;

    const computedItems = rawItems.map(
      (line: {
        itemId?: string;
        sourceItemId?: string;
        itemName: string;
        hsnCode: string;
        quantity: number;
        unit?: string;
        rate: number;
        discountPercent?: number;
        gstRate: number;
      }) => {
        const qty = Number(line.quantity) || 0;
        const rate = Number(line.rate) || 0;
        const disc = Number(line.discountPercent) || 0;
        const gstRate = Number(line.gstRate) || 0;

        const gross = qty * rate;
        const taxableAmount = Number((gross * (1 - disc / 100)).toFixed(2));
        const totalGst = Number(((taxableAmount * gstRate) / 100).toFixed(2));
        const cgstAmount = isInterState ? 0 : Number((totalGst / 2).toFixed(2));
        const sgstAmount = isInterState ? 0 : Number((totalGst - cgstAmount).toFixed(2));
        const igstAmount = isInterState ? totalGst : 0;
        const lineTotal = Number((taxableAmount + cgstAmount + sgstAmount + igstAmount).toFixed(2));

        subtotal += taxableAmount;
        cgstTotal += cgstAmount;
        sgstTotal += sgstAmount;
        igstTotal += igstAmount;

        return {
          itemId: line.itemId || null,
          sourceItemId: line.sourceItemId || null,
          itemName: line.itemName,
          hsnCode: line.hsnCode || '8467',
          quantity: qty,
          unit: line.unit || 'PCS',
          rate,
          discountPercent: disc,
          taxableAmount,
          gstRate,
          cgstAmount,
          sgstAmount,
          igstAmount,
          lineTotal,
        };
      }
    );

    const grandTotal = Number((subtotal + cgstTotal + sgstTotal + igstTotal).toFixed(2));

    const updated = await db.$transaction(async (tx) => {
      await tx.purchaseDocumentItem.deleteMany({ where: { purchaseDocumentId: id } });
      const doc = await tx.purchaseDocument.update({
        where: { id },
        data: {
          supplierId: body.supplierId || null,
          supplierName,
          supplierPhone: body.supplierPhone || null,
          supplierGstin: body.supplierGstin || null,
          isInterState,
          subtotal: Number(subtotal.toFixed(2)),
          cgstTotal: Number(cgstTotal.toFixed(2)),
          sgstTotal: Number(sgstTotal.toFixed(2)),
          igstTotal: Number(igstTotal.toFixed(2)),
          grandTotal,
          notes: body.notes || null,
          items: { create: computedItems },
        },
        include: { items: true },
      });

      if (body.supplierId) {
        for (const item of computedItems) {
          if (item.itemId) {
            await tx.ledgerItemRate.upsert({
              where: { ledgerId_itemId: { ledgerId: body.supplierId, itemId: item.itemId } },
              update: { rate: item.rate, discountPercent: item.discountPercent, voucherType: doc.docType, voucherId: doc.id },
              create: { ledgerId: body.supplierId, itemId: item.itemId, rate: item.rate, discountPercent: item.discountPercent, voucherType: doc.docType, voucherId: doc.id },
            });
          }
        }
      }

      // Reverse old stock movements then re-create if GRN/invoice/return
      await reverseStockMovements(tx as unknown as Parameters<typeof reverseStockMovements>[0], id);
      if (doc.docType === 'GOODS_RECEIPT_NOTE' || doc.docType === 'PURCHASE_INVOICE' || doc.docType === 'PURCHASE_RETURN') {
        const moveType = doc.docType === 'PURCHASE_RETURN' ? 'STOCK_OUT' : 'STOCK_IN';
        await createStockMovements(
          tx as unknown as Parameters<typeof createStockMovements>[0],
          computedItems.map((i: { itemId: string | null; quantity: number; itemName: string }) => ({ itemId: i.itemId, quantity: i.quantity, itemName: i.itemName })),
          moveType, doc.docType, doc.id, doc.docNumber,
        );
      }

      return doc;
    });

    await logAudit({ action: 'UPDATE', module: 'purchase', recordId: updated.id, recordRef: updated.docNumber });
    return NextResponse.json(updated);
  } catch (err) {
    console.error('PATCH /api/purchase/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update purchase document' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requirePermission('purchase_invoice', 'DELETE');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const { id } = await params;

    await db.$transaction(async (tx) => {
      const existing = await tx.purchaseDocument.findUnique({
        where: { id },
        include: { items: true },
      });
      if (!existing) return;

      for (const item of existing.items) {
        if (item.sourceItemId && Number(item.quantity) > 0) {
          await tx.purchaseDocumentItem.update({
            where: { id: item.sourceItemId },
            data: { convertedQty: { decrement: Number(item.quantity) } },
          });
        }
      }

      await reverseStockMovements(tx as unknown as Parameters<typeof reverseStockMovements>[0], id);

      await tx.purchaseDocument.delete({ where: { id } });
    });

    await logAudit({ action: 'DELETE', module: 'purchase', recordId: id });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/purchase/[id] error:', err);
    return NextResponse.json({ error: 'Failed to delete purchase document' }, { status: 500 });
  }
}
