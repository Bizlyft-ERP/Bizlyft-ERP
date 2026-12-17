import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { requirePermission } from '@/lib/require-permission';
import { logAudit } from '@/lib/audit';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requirePermission('ledgers', 'EDIT');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const { id } = await params;
    const body = await request.json();
    const {
      code,
      name,
      type,
      groupName,
      gstin,
      pan,
      stateCode,
      stateName,
      address,
      city,
      pincode,
      phone,
      email,
      creditLimit,
      creditDays,
      openingBalance,
      openingBalanceType,
    } = body;

    if (!code || !name || !type || !groupName) {
      return NextResponse.json(
        { error: 'Code, Name, Type, and Group Name are required.' },
        { status: 400 }
      );
    }

    const updated = await db.ledger.update({
      where: { id },
      data: {
        code: code.toUpperCase(),
        name,
        type,
        groupName,
        gstin: gstin ? gstin.toUpperCase() : null,
        pan: pan ? pan.toUpperCase() : null,
        stateCode: stateCode || null,
        stateName: stateName || null,
        address: address || null,
        city: city || null,
        pincode: pincode || null,
        phone: phone || null,
        email: email || null,
        creditLimit: Number(creditLimit) || 0,
        creditDays: Number(creditDays) || 0,
        openingBalance: Number(openingBalance) || 0,
        openingBalanceType: openingBalanceType === 'CR' ? 'CR' : 'DR',
        isInterState: Boolean(body.isInterState),
      },
    });

    await logAudit({ action: 'UPDATE', module: 'ledgers', recordId: updated.id, recordRef: updated.name });
    return NextResponse.json(updated);
  } catch (err) {
    console.error('PATCH /api/ledgers/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update ledger' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requirePermission('ledgers', 'DELETE');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const { id } = await params;
    await db.ledger.delete({ where: { id } });
    await logAudit({ action: 'DELETE', module: 'ledgers', recordId: id });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/ledgers/[id] error:', err);
    return NextResponse.json({ error: 'Failed to delete ledger' }, { status: 500 });
  }
}
