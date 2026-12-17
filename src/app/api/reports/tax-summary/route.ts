import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { requirePermission } from '@/lib/require-permission';

const MONTH_LABELS = [
  '', 'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const FY_MONTHS = [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3];

export async function GET(request: Request) {
  try {
    const auth = await requirePermission('reports', 'VIEW');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const { searchParams } = new URL(request.url);
    const now = new Date();
    const defaultFY = now.getMonth() + 1 >= 4 ? now.getFullYear() : now.getFullYear() - 1;
    const fyStart = Number(searchParams.get('year')) || defaultFY;

    const months: { month: number; year: number; label: string; outputTax: number; inputTax: number; netPayable: number }[] = [];

    for (const m of FY_MONTHS) {
      const y = m >= 4 ? fyStart : fyStart + 1;
      const startDate = new Date(y, m - 1, 1);
      const endDate = new Date(y, m, 0, 23, 59, 59, 999);

      let outputTax = 0;
      let inputTax = 0;

      const salesInvoices = await db.salesDocument.findMany({
        where: { docType: 'SALES_INVOICE', docDate: { gte: startDate, lte: endDate } },
        include: { items: true },
      });
      for (const inv of salesInvoices) {
        for (const item of inv.items) {
          outputTax += Number(item.cgstAmount) + Number(item.sgstAmount) + Number(item.igstAmount);
        }
      }

      try {
        const purchaseInvoices = await db.purchaseDocument.findMany({
          where: { docType: 'PURCHASE_INVOICE', docDate: { gte: startDate, lte: endDate } },
          include: { items: true },
        });
        for (const inv of purchaseInvoices) {
          for (const item of inv.items) {
            inputTax += Number(item.cgstAmount) + Number(item.sgstAmount) + Number(item.igstAmount);
          }
        }
      } catch { /* PurchaseDocument may not have data yet */ }

      months.push({
        month: m,
        year: y,
        label: MONTH_LABELS[m],
        outputTax: Number(outputTax.toFixed(2)),
        inputTax: Number(inputTax.toFixed(2)),
        netPayable: Number((outputTax - inputTax).toFixed(2)),
      });
    }

    const quarters = [
      { quarter: 'Q1', indices: [0, 1, 2] },
      { quarter: 'Q2', indices: [3, 4, 5] },
      { quarter: 'Q3', indices: [6, 7, 8] },
      { quarter: 'Q4', indices: [9, 10, 11] },
    ].map(({ quarter, indices }) => {
      const o = indices.reduce((s, i) => s + months[i].outputTax, 0);
      const inp = indices.reduce((s, i) => s + months[i].inputTax, 0);
      return { quarter, outputTax: Number(o.toFixed(2)), inputTax: Number(inp.toFixed(2)), netPayable: Number((o - inp).toFixed(2)) };
    });

    const annualOutput = months.reduce((s, m) => s + m.outputTax, 0);
    const annualInput = months.reduce((s, m) => s + m.inputTax, 0);

    return NextResponse.json({
      financialYear: `${fyStart}-${String(fyStart + 1).slice(2)}`,
      months,
      quarters,
      annualTotal: {
        outputTax: Number(annualOutput.toFixed(2)),
        inputTax: Number(annualInput.toFixed(2)),
        netPayable: Number((annualOutput - annualInput).toFixed(2)),
      },
    });
  } catch (err) {
    console.error('GET /api/reports/tax-summary error:', err);
    return NextResponse.json({ error: 'Failed to generate tax summary' }, { status: 500 });
  }
}
