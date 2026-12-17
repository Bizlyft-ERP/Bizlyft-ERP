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

    const hsnMap: Record<string, { description: string; quantity: number; taxable: number; cgst: number; sgst: number; igst: number }> = {};

    for (const inv of invoices) {
      for (const item of inv.items) {
        const hsn = item.hsnCode || 'N/A';
        if (!hsnMap[hsn]) {
          hsnMap[hsn] = { description: item.itemName, quantity: 0, taxable: 0, cgst: 0, sgst: 0, igst: 0 };
        }
        hsnMap[hsn].quantity += Number(item.quantity);
        hsnMap[hsn].taxable += Number(item.taxableAmount);
        hsnMap[hsn].cgst += Number(item.cgstAmount);
        hsnMap[hsn].sgst += Number(item.sgstAmount);
        hsnMap[hsn].igst += Number(item.igstAmount);
      }
    }

    const rows = Object.entries(hsnMap)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([hsnCode, vals]) => ({
        hsnCode,
        description: vals.description,
        quantity: Number(vals.quantity.toFixed(2)),
        taxable: Number(vals.taxable.toFixed(2)),
        cgst: Number(vals.cgst.toFixed(2)),
        sgst: Number(vals.sgst.toFixed(2)),
        igst: Number(vals.igst.toFixed(2)),
        totalTax: Number((vals.cgst + vals.sgst + vals.igst).toFixed(2)),
      }));

    const totalTaxable = rows.reduce((s, r) => s + r.taxable, 0);
    const totalTax = rows.reduce((s, r) => s + r.totalTax, 0);
    const totalQty = rows.reduce((s, r) => s + r.quantity, 0);

    return NextResponse.json({
      month,
      year,
      rows,
      totalTaxable: Number(totalTaxable.toFixed(2)),
      totalTax: Number(totalTax.toFixed(2)),
      totalQty: Number(totalQty.toFixed(2)),
    });
  } catch (err) {
    console.error('GET /api/reports/hsn-summary error:', err);
    return NextResponse.json({ error: 'Failed to generate HSN summary report' }, { status: 500 });
  }
}
