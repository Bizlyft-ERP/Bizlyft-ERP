import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { generateDocNumber } from '@/lib/doc-number';
import { requirePermission } from '@/lib/require-permission';
import { logAudit } from '@/lib/audit';

export async function GET(request: Request) {
  try {
    const auth = await requirePermission('sales_invoice', 'VIEW');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const { searchParams } = new URL(request.url);
    const partyLedgerId = searchParams.get('partyLedgerId');

    const vouchers = await db.receiptVoucher.findMany({
      where: partyLedgerId ? { partyLedgerId } : undefined,
      include: { allocations: true },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(vouchers);
  } catch (err) {
    console.error('GET /api/receipts error:', err);
    return NextResponse.json({ error: 'Failed to fetch receipts' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requirePermission('sales_invoice', 'CREATE');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const body = await request.json();
    const { partyLedgerId, partyLedgerName, paymentMode, bankLedgerId, bankLedgerName, chequeNumber, chequeDate, amount, narration, allocations } = body;

    if (!partyLedgerId || !partyLedgerName) {
      return NextResponse.json({ error: 'Party ledger is required.' }, { status: 400 });
    }
    if (!amount || Number(amount) <= 0) {
      return NextResponse.json({ error: 'Amount must be greater than zero.' }, { status: 400 });
    }

    const count = await db.receiptVoucher.count();
    const company = await db.company.findFirst({ where: { isDefault: true } });
    const voucherNumber = generateDocNumber('REC-', count, {
      fyBasedSeries: company?.fyBasedSeries,
      shortcodeBasedSeries: company?.shortcodeBasedSeries,
      seriesShortcode: company?.seriesShortcode,
      financialYearStart: company?.financialYearStart,
      padLength: 5,
    });

    const created = await db.receiptVoucher.create({
      data: {
        voucherNumber,
        voucherDate: body.voucherDate ? new Date(body.voucherDate) : new Date(),
        partyLedgerId,
        partyLedgerName,
        paymentMode: paymentMode || 'CASH',
        bankLedgerId: bankLedgerId || null,
        bankLedgerName: bankLedgerName || null,
        chequeNumber: chequeNumber || null,
        chequeDate: chequeDate ? new Date(chequeDate) : null,
        amount: Number(amount),
        narration: narration || null,
        allocations: {
          create: (allocations || []).map((a: { billId: string; billNumber: string; billAmount: number; allocatedAmount: number }) => ({
            billId: a.billId,
            billNumber: a.billNumber,
            billAmount: Number(a.billAmount),
            allocatedAmount: Number(a.allocatedAmount),
          })),
        },
      },
      include: { allocations: true },
    });

    await logAudit({ action: 'CREATE', module: 'receipts', recordId: created.id, recordRef: created.voucherNumber });
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error('POST /api/receipts error:', err);
    return NextResponse.json({ error: 'Failed to create receipt' }, { status: 500 });
  }
}
