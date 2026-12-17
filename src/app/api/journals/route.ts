import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { generateDocNumber } from '@/lib/doc-number';
import { requirePermission } from '@/lib/require-permission';
import { logAudit } from '@/lib/audit';

export async function GET() {
  try {
    const auth = await requirePermission('sales_invoice', 'VIEW');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const vouchers = await db.journalVoucher.findMany({
      include: { entries: true },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(vouchers);
  } catch (err) {
    console.error('GET /api/journals error:', err);
    return NextResponse.json({ error: 'Failed to fetch journal vouchers' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requirePermission('sales_invoice', 'CREATE');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const body = await request.json();
    const entries = Array.isArray(body.entries) ? body.entries : [];

    if (entries.length < 2) {
      return NextResponse.json({ error: 'At least two entries are required.' }, { status: 400 });
    }

    const totalDebit = entries.reduce((s: number, e: { debitAmount?: number }) => s + (Number(e.debitAmount) || 0), 0);
    const totalCredit = entries.reduce((s: number, e: { creditAmount?: number }) => s + (Number(e.creditAmount) || 0), 0);

    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      return NextResponse.json({ error: 'Total debits must equal total credits.' }, { status: 400 });
    }

    const count = await db.journalVoucher.count();
    const company = await db.company.findFirst({ where: { isDefault: true } });
    const voucherNumber = generateDocNumber('JV-', count, {
      fyBasedSeries: company?.fyBasedSeries,
      shortcodeBasedSeries: company?.shortcodeBasedSeries,
      seriesShortcode: company?.seriesShortcode,
      financialYearStart: company?.financialYearStart,
      padLength: 5,
    });

    const created = await db.journalVoucher.create({
      data: {
        voucherNumber,
        voucherDate: body.voucherDate ? new Date(body.voucherDate) : new Date(),
        narration: body.narration || null,
        totalAmount: Number(totalDebit.toFixed(2)),
        entries: {
          create: entries.map((e: { ledgerId: string; ledgerName: string; debitAmount?: number; creditAmount?: number }) => ({
            ledgerId: e.ledgerId,
            ledgerName: e.ledgerName,
            debitAmount: Number(e.debitAmount) || 0,
            creditAmount: Number(e.creditAmount) || 0,
          })),
        },
      },
      include: { entries: true },
    });

    await logAudit({ action: 'CREATE', module: 'journals', recordId: created.id, recordRef: created.voucherNumber });
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error('POST /api/journals error:', err);
    return NextResponse.json({ error: 'Failed to create journal voucher' }, { status: 500 });
  }
}
