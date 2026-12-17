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

    const invoices = await db.salesDocument.findMany({
      where: {
        docType: 'SALES_INVOICE',
        docDate: { gte: startDate, lte: endDate },
      },
      include: { items: true },
    });

    const rateMap: Record<string, { taxable: number; cgst: number; sgst: number; igst: number }> = {};
    let b2bTotal = 0;
    let b2cTotal = 0;

    for (const inv of invoices) {
      if (inv.billingChannel === 'B2B') b2bTotal += Number(inv.grandTotal);
      else b2cTotal += Number(inv.grandTotal);

      for (const item of inv.items) {
        const rate = String(item.gstRate);
        if (!rateMap[rate]) rateMap[rate] = { taxable: 0, cgst: 0, sgst: 0, igst: 0 };
        rateMap[rate].taxable += Number(item.taxableAmount);
        rateMap[rate].cgst += Number(item.cgstAmount);
        rateMap[rate].sgst += Number(item.sgstAmount);
        rateMap[rate].igst += Number(item.igstAmount);
      }
    }

    const rows = Object.entries(rateMap)
      .sort((a, b) => Number(a[0]) - Number(b[0]))
      .map(([rate, vals]) => ({
        gstRate: Number(rate),
        taxable: Number(vals.taxable.toFixed(2)),
        cgst: Number(vals.cgst.toFixed(2)),
        sgst: Number(vals.sgst.toFixed(2)),
        igst: Number(vals.igst.toFixed(2)),
        totalTax: Number((vals.cgst + vals.sgst + vals.igst).toFixed(2)),
      }));

    return NextResponse.json({
      month, year,
      invoiceCount: invoices.length,
      b2bTotal: Number(b2bTotal.toFixed(2)),
      b2cTotal: Number(b2cTotal.toFixed(2)),
      rows,
    });
  } catch (err) {
    console.error('GET /api/reports/gstr1 error:', err);
    return NextResponse.json({ error: 'Failed to generate GSTR-1 report' }, { status: 500 });
  }
}
