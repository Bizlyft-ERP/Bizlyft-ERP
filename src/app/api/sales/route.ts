import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { createStockMovements } from '@/lib/stock-movements';
import { generateDocNumber } from '@/lib/doc-number';
import { requirePermission } from '@/lib/require-permission';
import { logAudit } from '@/lib/audit';

const PREFIX_MAP: Record<string, string> = {
  SALES_ENQUIRY: 'ENQ-',
  SALES_QUOTATION: 'QTN-',
  PROFORMA_INVOICE: 'PI-',
  SALES_CHALLAN: 'DC-',
  SALES_INVOICE: 'INV-',
  SALES_RETURN: 'SR-',
};

export async function GET(request: Request) {
  try {
    const auth = await requirePermission('sales_invoice', 'VIEW');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const { searchParams } = new URL(request.url);
    const docType = searchParams.get('docType') as string | null;

    const docs = await db.salesDocument.findMany({
      where: docType ? { docType } : undefined,
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(docs);
  } catch (err) {
    console.error('GET /api/sales error:', err);
    return NextResponse.json({ error: 'Failed to fetch sales documents' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requirePermission('sales_invoice', 'CREATE');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const body = await request.json();
    const docType = (body.docType || 'SALES_INVOICE') as string;
    const billingChannel = body.billingChannel === 'B2C' ? 'B2C' : 'B2B';
    const customerName = (body.customerName || '').trim() || (billingChannel === 'B2C' ? 'Walk-in Customer' : '');
    const isInterState = Boolean(body.isInterState);
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!customerName) {
      return NextResponse.json({ error: 'Customer name is required.' }, { status: 400 });
    }
    if (rawItems.length === 0) {
      return NextResponse.json({ error: 'At least one line item is required.' }, { status: 400 });
    }

    const count = await db.salesDocument.count({ where: { docType } });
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

    const created = await db.$transaction(async (tx) => {
      const doc = await tx.salesDocument.create({
        data: {
          docNumber,
          docType,
          billingChannel,
          customerId: body.customerId || null,
          customerName,
          customerPhone: body.customerPhone || null,
          customerGstin: body.customerGstin || null,
          placeOfSupplyStateCode: body.placeOfSupplyStateCode || null,
          placeOfSupplyStateName: body.placeOfSupplyStateName || null,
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
          sourceDocId: body.sourceDocId || null,
          items: { create: computedItems },
        },
        include: { items: true },
      });

      for (const item of computedItems) {
        if (item.sourceItemId && item.quantity > 0) {
          await tx.salesDocumentItem.update({
            where: { id: item.sourceItemId },
            data: { convertedQty: { increment: item.quantity } },
          });
        }
      }

      // Upsert ledger-wise last rates for future pickup
      if (body.customerId) {
        for (const item of computedItems) {
          if (item.itemId) {
            await tx.ledgerItemRate.upsert({
              where: { ledgerId_itemId: { ledgerId: body.customerId, itemId: item.itemId } },
              update: { rate: item.rate, discountPercent: item.discountPercent, voucherType: docType, voucherId: doc.id },
              create: { ledgerId: body.customerId, itemId: item.itemId, rate: item.rate, discountPercent: item.discountPercent, voucherType: docType, voucherId: doc.id },
            });
          }
        }
      }

      // Auto stock movements: Invoice → STOCK_OUT, Return → STOCK_IN
      if (docType === 'SALES_INVOICE' || docType === 'SALES_RETURN') {
        const moveType = docType === 'SALES_INVOICE' ? 'STOCK_OUT' : 'STOCK_IN';
        await createStockMovements(
          tx as unknown as Parameters<typeof createStockMovements>[0],
          computedItems.map((i: { itemId: string | null; quantity: number; itemName: string }) => ({ itemId: i.itemId, quantity: i.quantity, itemName: i.itemName })),
          moveType, docType, doc.id, docNumber,
        );
      }

      return doc;
    });

    await logAudit({ action: 'CREATE', module: 'sales', recordId: created.id, recordRef: created.docNumber, details: created.docType });
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error('POST /api/sales error:', err);
    return NextResponse.json({ error: 'Failed to create sales document' }, { status: 500 });
  }
}
