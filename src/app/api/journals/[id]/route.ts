import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { requirePermission } from '@/lib/require-permission';
import { logAudit } from '@/lib/audit';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requirePermission('sales_invoice', 'EDIT');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const { id } = await params;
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

    const updated = await db.$transaction(async (tx: Parameters<Parameters<typeof db.$transaction>[0]>[0]) => {
      await tx.journalEntry.deleteMany({ where: { journalVoucherId: id } });
      return tx.journalVoucher.update({
        where: { id },
        data: {
          voucherDate: body.voucherDate ? new Date(body.voucherDate) : undefined,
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
    });

    await logAudit({ action: 'UPDATE', module: 'journals', recordId: updated.id, recordRef: updated.voucherNumber });
    return NextResponse.json(updated);
  } catch (err) {
    console.error('PATCH /api/journals/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update journal voucher' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requirePermission('sales_invoice', 'DELETE');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const { id } = await params;
    await db.journalVoucher.delete({ where: { id } });

    await logAudit({ action: 'DELETE', module: 'journals', recordId: id });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/journals/[id] error:', err);
    return NextResponse.json({ error: 'Failed to delete journal voucher' }, { status: 500 });
  }
}
