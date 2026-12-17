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

    const updated = await db.$transaction(async (tx) => {
      await tx.receiptAllocation.deleteMany({ where: { receiptVoucherId: id } });
      return tx.receiptVoucher.update({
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
    });

    await logAudit({ action: 'UPDATE', module: 'receipts', recordId: updated.id, recordRef: updated.voucherNumber });
    return NextResponse.json(updated);
  } catch (err) {
    console.error('PATCH /api/receipts/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update receipt' }, { status: 500 });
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
    await db.receiptVoucher.delete({ where: { id } });

    await logAudit({ action: 'DELETE', module: 'receipts', recordId: id });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/receipts/[id] error:', err);
    return NextResponse.json({ error: 'Failed to delete receipt' }, { status: 500 });
  }
}
