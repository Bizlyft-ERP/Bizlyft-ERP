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
    const { partyLedgerId, partyLedgerName, paymentMode, bankLedgerId, bankLedgerName, chequeNumber, chequeDate, amount, narration, allocations } = body;

    if (!partyLedgerId || !partyLedgerName) {
      return NextResponse.json({ error: 'Party ledger is required.' }, { status: 400 });
    }
    if (!amount || Number(amount) <= 0) {
      return NextResponse.json({ error: 'Amount must be greater than zero.' }, { status: 400 });
    }

    const updated = await db.$transaction(async (tx: Parameters<Parameters<typeof db.$transaction>[0]>[0]) => {
      await tx.paymentAllocation.deleteMany({ where: { paymentVoucherId: id } });
      return tx.paymentVoucher.update({
        where: { id },
        data: {
          voucherDate: body.voucherDate ? new Date(body.voucherDate) : undefined,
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
            create: (Array.isArray(allocations) ? allocations : [])
              .filter((a: { allocatedAmount: number }) => Number(a.allocatedAmount) > 0)
              .map((a: { billId: string; billNumber: string; billAmount: number; allocatedAmount: number }) => ({
                billId: a.billId,
                billNumber: a.billNumber,
                billAmount: Number(a.billAmount),
                allocatedAmount: Number(a.allocatedAmount),
              })),
          },
        },
        include: { allocations: true },
      });
    });

    await logAudit({ action: 'UPDATE', module: 'payments', recordId: updated.id, recordRef: updated.voucherNumber });
    return NextResponse.json(updated);
  } catch (err) {
    console.error('PATCH /api/payments/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update payment' }, { status: 500 });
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
    await db.paymentVoucher.delete({ where: { id } });
    await logAudit({ action: 'DELETE', module: 'payments', recordId: id });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/payments/[id] error:', err);
    return NextResponse.json({ error: 'Failed to delete payment' }, { status: 500 });
  }
}
