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

    const purchases = await db.purchaseDocument.findMany({
      where: {
        docType: 'PURCHASE_INVOICE',
        docDate: { gte: startDate, lte: endDate },
      },
      include: { items: true },
    });

    const supplierMap: Record<string, {
      supplierName: string;
      supplierGstin: string;
      invoices: Array<{
        docNumber: string;
        docDate: Date;
        taxable: number;
        cgst: number;
        sgst: number;
        igst: number;
        total: number;
        matched: boolean;
      }>;
      totalTaxable: number;
      totalTax: number;
    }> = {};

    for (const inv of purchases) {
      const gstin = inv.supplierGstin || 'UNREGISTERED';
      if (!supplierMap[gstin]) {
        supplierMap[gstin] = {
          supplierName: inv.supplierName,
          supplierGstin: gstin,
          invoices: [],
          totalTaxable: 0,
          totalTax: 0,
        };
      }

      let taxable = 0;
      let cgst = 0;
      let sgst = 0;
      let igst = 0;
      for (const item of inv.items) {
        taxable += Number(item.taxableAmount);
        cgst += Number(item.cgstAmount);
        sgst += Number(item.sgstAmount);
        igst += Number(item.igstAmount);
      }

      const tax = cgst + sgst + igst;
      supplierMap[gstin].invoices.push({
        docNumber: inv.docNumber,
        docDate: inv.docDate,
        taxable: Number(taxable.toFixed(2)),
        cgst: Number(cgst.toFixed(2)),
        sgst: Number(sgst.toFixed(2)),
        igst: Number(igst.toFixed(2)),
        total: Number((taxable + tax).toFixed(2)),
        matched: gstin !== 'UNREGISTERED',
      });

      supplierMap[gstin].totalTaxable += taxable;
      supplierMap[gstin].totalTax += tax;
    }

    const suppliers = Object.values(supplierMap).map((s) => ({
      ...s,
      totalTaxable: Number(s.totalTaxable.toFixed(2)),
      totalTax: Number(s.totalTax.toFixed(2)),
      invoiceCount: s.invoices.length,
    }));

    const totalInvoices = purchases.length;
    const matchedCount = suppliers.filter((s) => s.supplierGstin !== 'UNREGISTERED')
      .reduce((sum, s) => sum + s.invoiceCount, 0);
    const unmatchedCount = totalInvoices - matchedCount;
    const totalItc = suppliers.reduce((sum, s) => sum + s.totalTax, 0);

    return NextResponse.json({
      month,
      year,
      totalInvoices,
      matchedCount,
      unmatchedCount,
      totalItc: Number(totalItc.toFixed(2)),
      suppliers,
    });
  } catch (err) {
    console.error('GET /api/reports/gstr2-recon error:', err);
    return NextResponse.json({ error: 'Failed to generate reconciliation report' }, { status: 500 });
  }
}
