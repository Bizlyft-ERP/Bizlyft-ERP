import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { createStockMovements } from '@/lib/stock-movements';
import { generateDocNumber } from '@/lib/doc-number';
import { requirePermission } from '@/lib/require-permission';
import { logAudit } from '@/lib/audit';

const PREFIX_MAP: Record<string, string> = {
  PURCHASE_ORDER: 'PO-',
  GOODS_RECEIPT_NOTE: 'GRN-',
  PURCHASE_INVOICE: 'PINV-',
  PURCHASE_RETURN: 'PR-',
};

export async function GET(request: Request) {
  try {
    const auth = await requirePermission('purchase_invoice', 'VIEW');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const { searchParams } = new URL(request.url);
    const docType = searchParams.get('docType') as string | null;

    const docs = await db.purchaseDocument.findMany({
      where: docType ? { docType } : undefined,
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(docs);
  } catch (err) {
    console.error('GET /api/purchase error:', err);
    return NextResponse.json({ error: 'Failed to fetch purchase documents' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requirePermission('purchase_invoice', 'CREATE');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const body = await request.json();
    const docType = (body.docType || 'PURCHASE_ORDER') as string;
    const supplierName = (body.supplierName || '').trim();
    const isInterState = Boolean(body.isInterState);
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!supplierName) {
      return NextResponse.json({ error: 'Supplier name is required.' }, { status: 400 });
    }
    if (rawItems.length === 0) {
      return NextResponse.json({ error: 'At least one line item is required.' }, { status: 400 });
    }

    const count = await db.purchaseDocument.count({ where: { docType } });
    const company = await db.company.findFirst({ where: { isDefault: true } });
    const docNumber = generateDocNumber(PREFIX_MAP[docType], count, {
      fyBasedSeries: company?.fyBasedSeries,
      shortcodeBasedSeries: company?.shortcodeBasedSeries,
      seriesShortcode: company?.seriesShortcode,
      financialYearStart: company?.financialYearStart,
    });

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

    const created = await db.$transaction(async (tx) => {
      const doc = await tx.purchaseDocument.create({
        data: {
          docNumber,
          docType,
          supplierId: body.supplierId || null,
          supplierName,
          supplierPhone: body.supplierPhone || null,
          supplierGstin: body.supplierGstin || null,
          placeOfSupplyStateCode: body.placeOfSupplyStateCode || null,
          placeOfSupplyStateName: body.placeOfSupplyStateName || null,
          isInterState,
          subtotal: Number(subtotal.toFixed(2)),
          cgstTotal: Number(cgstTotal.toFixed(2)),
          sgstTotal: Number(sgstTotal.toFixed(2)),
          igstTotal: Number(igstTotal.toFixed(2)),
          grandTotal,
          notes: body.notes || null,
          sourceDocId: body.sourceDocId || null,
          items: { create: computedItems },
        },
        include: { items: true },
      });

      for (const item of computedItems) {
        if (item.sourceItemId && item.quantity > 0) {
          await tx.purchaseDocumentItem.update({
            where: { id: item.sourceItemId },
            data: { convertedQty: { increment: item.quantity } },
          });
        }
      }

      if (body.supplierId) {
        for (const item of computedItems) {
          if (item.itemId) {
            await tx.ledgerItemRate.upsert({
              where: { ledgerId_itemId: { ledgerId: body.supplierId, itemId: item.itemId } },
              update: { rate: item.rate, discountPercent: item.discountPercent, voucherType: docType, voucherId: doc.id },
              create: { ledgerId: body.supplierId, itemId: item.itemId, rate: item.rate, discountPercent: item.discountPercent, voucherType: docType, voucherId: doc.id },
            });
          }
        }
      }

      // Auto stock movements: GRN/Invoice → STOCK_IN, Return → STOCK_OUT
      if (docType === 'GOODS_RECEIPT_NOTE' || docType === 'PURCHASE_INVOICE' || docType === 'PURCHASE_RETURN') {
        const moveType = docType === 'PURCHASE_RETURN' ? 'STOCK_OUT' : 'STOCK_IN';
        await createStockMovements(
          tx as unknown as Parameters<typeof createStockMovements>[0],
          computedItems.map((i: { itemId: string | null; quantity: number; itemName: string }) => ({ itemId: i.itemId, quantity: i.quantity, itemName: i.itemName })),
          moveType, docType, doc.id, docNumber,
        );
      }

      return doc;
    });

    await logAudit({ action: 'CREATE', module: 'purchase', recordId: created.id, recordRef: created.docNumber, details: created.docType });
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error('POST /api/purchase error:', err);
    return NextResponse.json({ error: 'Failed to create purchase document' }, { status: 500 });
  }
}
