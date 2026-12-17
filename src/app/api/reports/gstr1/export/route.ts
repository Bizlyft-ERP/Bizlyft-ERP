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

    const b2b: Array<Record<string, unknown>> = [];
    const b2cs: Array<Record<string, unknown>> = [];
    const hsnMap: Record<string, { hsn_sc: string; desc: string; qty: number; txval: number; iamt: number; camt: number; samt: number; rt: number }> = {};

    for (const inv of invoices) {
      if (inv.billingChannel === 'B2B' && inv.customerGstin) {
        const invItems = inv.items.map((item) => ({
          num: 1,
          itm_det: {
            rt: Number(item.gstRate),
            txval: Number(Number(item.taxableAmount).toFixed(2)),
            iamt: Number(Number(item.igstAmount).toFixed(2)),
            camt: Number(Number(item.cgstAmount).toFixed(2)),
            samt: Number(Number(item.sgstAmount).toFixed(2)),
            csamt: 0,
          },
        }));

        b2b.push({
          ctin: inv.customerGstin,
          inv: [{
            inum: inv.docNumber,
            idt: formatDate(inv.docDate),
            val: Number(Number(inv.grandTotal).toFixed(2)),
            pos: inv.placeOfSupplyStateCode || '',
            rchrg: 'N',
            inv_typ: 'R',
            itms: invItems,
          }],
        });
      } else {
        for (const item of inv.items) {
          const key = `${item.gstRate}_${inv.placeOfSupplyStateCode || ''}`;
          const existing = b2cs.find(
            (r) => r.rt === Number(item.gstRate) && r.pos === (inv.placeOfSupplyStateCode || ''),
          );
          if (existing) {
            (existing.txval as number) += Number(item.taxableAmount);
            (existing.iamt as number) += Number(item.igstAmount);
            (existing.camt as number) += Number(item.cgstAmount);
            (existing.samt as number) += Number(item.sgstAmount);
          } else {
            b2cs.push({
              rt: Number(item.gstRate),
              sply_ty: inv.isInterState ? 'INTER' : 'INTRA',
              pos: inv.placeOfSupplyStateCode || '',
              typ: 'OE',
              txval: Number(item.taxableAmount),
              iamt: Number(item.igstAmount),
              camt: Number(item.cgstAmount),
              samt: Number(item.sgstAmount),
              csamt: 0,
            });
          }
        }
      }

      for (const item of inv.items) {
        const key = `${item.hsnCode}_${item.gstRate}`;
        if (!hsnMap[key]) {
          hsnMap[key] = {
            hsn_sc: item.hsnCode,
            desc: item.itemName,
            qty: 0,
            txval: 0,
            iamt: 0,
            camt: 0,
            samt: 0,
            rt: Number(item.gstRate),
          };
        }
        hsnMap[key].qty += Number(item.quantity);
        hsnMap[key].txval += Number(item.taxableAmount);
        hsnMap[key].iamt += Number(item.igstAmount);
        hsnMap[key].camt += Number(item.cgstAmount);
        hsnMap[key].samt += Number(item.sgstAmount);
      }
    }

    const hsn = {
      data: Object.values(hsnMap).map((h) => ({
        hsn_sc: h.hsn_sc,
        desc: h.desc,
        qty: Number(h.qty.toFixed(2)),
        rt: h.rt,
        txval: Number(h.txval.toFixed(2)),
        iamt: Number(h.iamt.toFixed(2)),
        camt: Number(h.camt.toFixed(2)),
        samt: Number(h.samt.toFixed(2)),
        csamt: 0,
      })),
    };

    b2cs.forEach((r) => {
      r.txval = Number((r.txval as number).toFixed(2));
      r.iamt = Number((r.iamt as number).toFixed(2));
      r.camt = Number((r.camt as number).toFixed(2));
      r.samt = Number((r.samt as number).toFixed(2));
    });

    const gstr1Json = {
      gstin: '',
      fp: `${String(month).padStart(2, '0')}${year}`,
      b2b: b2b.length > 0 ? b2b : undefined,
      b2cs: b2cs.length > 0 ? b2cs : undefined,
      hsn,
    };

    return new NextResponse(JSON.stringify(gstr1Json, null, 2), {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="GSTR1_${gstr1Json.fp}.json"`,
      },
    });
  } catch (err) {
    console.error('GET /api/reports/gstr1/export error:', err);
    return NextResponse.json({ error: 'Failed to export GSTR-1' }, { status: 500 });
  }
}

function formatDate(d: Date): string {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}
