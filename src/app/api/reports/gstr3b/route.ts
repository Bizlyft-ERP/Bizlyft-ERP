import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { requirePermission } from '@/lib/require-permission';

export async function GET(request: Request) {
  try {
    const auth = await requirePermission('reports', 'VIEW');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const { searchParams } = new URL(request.url);
    const month = Number(searchParams.get('month')) || new Date().getMonth() + 1;
    const year = Number(searchParams.get('year')) || new Date().getFullYear();

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    // Output tax from Sales Invoices
    const salesInvoices = await db.salesDocument.findMany({
      where: {
        docType: 'SALES_INVOICE',
        docDate: { gte: startDate, lte: endDate },
      },
      include: { items: true },
    });

    const outputMap: Record<string, { taxable: number; tax: number }> = {};
    for (const inv of salesInvoices) {
      for (const item of inv.items) {
        const rate = String(item.gstRate);
        if (!outputMap[rate]) outputMap[rate] = { taxable: 0, tax: 0 };
        outputMap[rate].taxable += Number(item.taxableAmount);
        outputMap[rate].tax += Number(item.cgstAmount) + Number(item.sgstAmount) + Number(item.igstAmount);
      }
    }

    // Input tax from Purchase Invoices
    const inputMap: Record<string, { taxable: number; tax: number }> = {};
    try {
      const purchaseInvoices = await db.purchaseDocument.findMany({
        where: {
          docType: 'PURCHASE_INVOICE',
          docDate: { gte: startDate, lte: endDate },
        },
        include: { items: true },
      });

      for (const inv of purchaseInvoices) {
        for (const item of inv.items) {
          const rate = String(item.gstRate);
          if (!inputMap[rate]) inputMap[rate] = { taxable: 0, tax: 0 };
          inputMap[rate].taxable += Number(item.taxableAmount);
          inputMap[rate].tax += Number(item.cgstAmount) + Number(item.sgstAmount) + Number(item.igstAmount);
        }
      }
    } catch {
      // PurchaseDocument table may not have data yet
    }

    const allRates = new Set([...Object.keys(outputMap), ...Object.keys(inputMap)]);
    const rows = Array.from(allRates)
      .sort((a, b) => Number(a) - Number(b))
      .map((rate) => {
        const output = outputMap[rate] || { taxable: 0, tax: 0 };
        const input = inputMap[rate] || { taxable: 0, tax: 0 };
        return {
          gstRate: Number(rate),
          outputTaxable: Number(output.taxable.toFixed(2)),
          outputTax: Number(output.tax.toFixed(2)),
          inputTaxable: Number(input.taxable.toFixed(2)),
          inputTax: Number(input.tax.toFixed(2)),
          netPayable: Number((output.tax - input.tax).toFixed(2)),
        };
      });

    const totalOutput = rows.reduce((s, r) => s + r.outputTax, 0);
    const totalInput = rows.reduce((s, r) => s + r.inputTax, 0);

    return NextResponse.json({
      month, year,
      rows,
      totalOutputTax: Number(totalOutput.toFixed(2)),
      totalInputTax: Number(totalInput.toFixed(2)),
      netPayable: Number((totalOutput - totalInput).toFixed(2)),
    });
  } catch (err) {
    console.error('GET /api/reports/gstr3b error:', err);
    return NextResponse.json({ error: 'Failed to generate GSTR-3B report' }, { status: 500 });
  }
}
