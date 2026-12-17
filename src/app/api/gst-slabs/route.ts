import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { requirePermission } from '@/lib/require-permission';
import { logAudit } from '@/lib/audit';

export async function GET() {
  try {
    const auth = await requirePermission('items', 'VIEW');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });
    const slabs = await db.gstTaxSlab.findMany({
      orderBy: { rate: 'asc' },
    });
    return NextResponse.json(slabs);
  } catch (error) {
    console.error('GET /api/gst-slabs error:', error);
    return NextResponse.json({ error: 'Failed to fetch GST slabs' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requirePermission('items', 'CREATE');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });
    const body = await request.json();
    const rate = Number(body.rate);
    const name = body.name || `GST ${rate}%`;

    if (Number.isNaN(rate) || rate < 0 || rate > 100) {
      return NextResponse.json({ error: 'Valid GST rate (0-100) is required.' }, { status: 400 });
    }

    const half = Number((rate / 2).toFixed(2));
    const slab = await db.gstTaxSlab.create({
      data: {
        name,
        rate,
        cgstRate: half,
        sgstRate: half,
        igstRate: rate,
      },
    });

    await logAudit({ action: 'CREATE', module: 'items', recordId: slab.id, recordRef: `GST ${slab.rate}%` });
    return NextResponse.json(slab, { status: 201 });
  } catch (error) {
    console.error('POST /api/gst-slabs error:', error);
    return NextResponse.json({ error: 'Failed to create GST slab' }, { status: 500 });
  }
}
