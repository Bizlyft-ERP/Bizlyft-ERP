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
    const auth = await requirePermission('sales_invoice', 'EDIT');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const { id } = await params;
    const body = await request.json();
    const billingChannel = body.billingChannel === 'B2C' ? 'B2C' : 'B2B';
    const customerName =
      (body.customerName || '').trim() || (billingChannel === 'B2C' ? 'Walk-in Customer' : '');
    const isInterState = Boolean(body.isInterState);
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!customerName) {
      return NextResponse.json({ error: 'Customer name is required.' }, { status: 400 });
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
        costPrice?: number;
        costingMethod?: string;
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
          costPrice: line.costPrice != null ? Number(Number(line.costPrice).toFixed(2)) : null,
          costingMethod: line.costingMethod || null,
          lineProfit: line.costPrice != null ? Number((taxableAmount - Number(line.costPrice) * qty).toFixed(2)) : null,
        };
      }
    );

    const grandTotal = Number((subtotal + cgstTotal + sgstTotal + igstTotal).toFixed(2));

    const updated = await db.$transaction(async (tx) => {
      await tx.salesDocumentItem.deleteMany({ where: { salesDocumentId: id } });
      const doc = await tx.salesDocument.update({
        where: { id },
        data: {
          billingChannel,
          customerId: body.customerId || null,
          customerName,
          customerPhone: body.customerPhone || null,
          customerGstin: body.customerGstin || null,
          isInterState,
          subtotal: Number(subtotal.toFixed(2)),
          cgstTotal: Number(cgstTotal.toFixed(2)),
          sgstTotal: Number(sgstTotal.toFixed(2)),
          igstTotal: Number(igstTotal.toFixed(2)),
          grandTotal,
          totalProfit: computedItems.some((i: { lineProfit: number | null }) => i.lineProfit != null)
            ? Number(computedItems.reduce((s: number, i: { lineProfit: number | null }) => s + (i.lineProfit || 0), 0).toFixed(2))
            : null,
          notes: body.notes || null,
          items: { create: computedItems },
        },
        include: { items: true },
      });

      if (body.customerId) {
        for (const item of computedItems) {
          if (item.itemId) {
            await tx.ledgerItemRate.upsert({
              where: { ledgerId_itemId: { ledgerId: body.customerId, itemId: item.itemId } },
              update: { rate: item.rate, discountPercent: item.discountPercent, voucherType: doc.docType, voucherId: doc.id },
              create: { ledgerId: body.customerId, itemId: item.itemId, rate: item.rate, discountPercent: item.discountPercent, voucherType: doc.docType, voucherId: doc.id },
            });
          }
        }
      }

      // Reverse old stock movements then re-create if invoice/return
      await reverseStockMovements(tx as unknown as Parameters<typeof reverseStockMovements>[0], id);
      if (doc.docType === 'SALES_INVOICE' || doc.docType === 'SALES_RETURN') {
        const moveType = doc.docType === 'SALES_INVOICE' ? 'STOCK_OUT' : 'STOCK_IN';
        await createStockMovements(
          tx as unknown as Parameters<typeof createStockMovements>[0],
          computedItems.map((i: { itemId: string | null; quantity: number; itemName: string }) => ({ itemId: i.itemId, quantity: i.quantity, itemName: i.itemName })),
          moveType, doc.docType, doc.id, doc.docNumber,
        );
      }

      return doc;
    });

    await logAudit({ action: 'UPDATE', module: 'sales', recordId: updated.id, recordRef: updated.docNumber });
    return NextResponse.json(updated);
  } catch (err) {
    console.error('PATCH /api/sales/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update sales document' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requirePermission('sales_invoice', 'DELETE');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const { id } = await params;

    await db.$transaction(async (tx) => {
      const existing = await tx.salesDocument.findUnique({
        where: { id },
        include: { items: true },
      });
      if (!existing) return;

      // Restore convertedQty on any source items
      for (const item of existing.items) {
        if (item.sourceItemId && Number(item.quantity) > 0) {
          await tx.salesDocumentItem.update({
            where: { id: item.sourceItemId },
            data: { convertedQty: { decrement: Number(item.quantity) } },
          });
        }
      }

      // Reverse stock movements before deleting
      await reverseStockMovements(tx as unknown as Parameters<typeof reverseStockMovements>[0], id);

      await tx.salesDocument.delete({ where: { id } });
    });

    await logAudit({ action: 'DELETE', module: 'sales', recordId: id });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/sales/[id] error:', err);
    return NextResponse.json({ error: 'Failed to delete sales document' }, { status: 500 });
  }
}
