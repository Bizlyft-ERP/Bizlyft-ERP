import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { requirePermission } from '@/lib/require-permission';
import { logAudit } from '@/lib/audit';

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  try {
    const auth = await requirePermission('company', 'EDIT');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const { id } = await params;
    const body = await request.json();

    if (body.isDefault) {
      await db.company.updateMany({ data: { isDefault: false } });
    }

    const updated = await db.company.update({
      where: { id },
      data: {
        ...(body.name != null && { name: body.name }),
        ...(body.legalName !== undefined && { legalName: body.legalName || null }),
        ...(body.gstin != null && { gstin: body.gstin.toUpperCase() }),
        ...(body.pan !== undefined && { pan: body.pan ? body.pan.toUpperCase() : null }),
        ...(body.stateCode != null && { stateCode: body.stateCode }),
        ...(body.stateName != null && { stateName: body.stateName }),
        ...(body.address != null && { address: body.address }),
        ...(body.city != null && { city: body.city }),
        ...(body.pincode != null && { pincode: body.pincode }),
        ...(body.phone !== undefined && { phone: body.phone || null }),
        ...(body.email !== undefined && { email: body.email || null }),
        ...(body.bankName !== undefined && { bankName: body.bankName || null }),
        ...(body.bankAccountNo !== undefined && { bankAccountNo: body.bankAccountNo || null }),
        ...(body.bankIfsc !== undefined && { bankIfsc: body.bankIfsc ? body.bankIfsc.toUpperCase() : null }),
        ...(body.invoicePrefix !== undefined && { invoicePrefix: body.invoicePrefix || 'INV-' }),
        ...(body.financialYearStart !== undefined && { financialYearStart: Number(body.financialYearStart) || 4 }),
        ...(body.costingMethod !== undefined && { costingMethod: body.costingMethod || 'LAST_PURCHASE' }),
        ...(body.fyBasedSeries !== undefined && { fyBasedSeries: Boolean(body.fyBasedSeries) }),
        ...(body.shortcodeBasedSeries !== undefined && { shortcodeBasedSeries: Boolean(body.shortcodeBasedSeries) }),
        ...(body.seriesShortcode !== undefined && { seriesShortcode: body.seriesShortcode || null }),
        ...(body.isDefault !== undefined && { isDefault: Boolean(body.isDefault) }),
      },
    });

    await logAudit({ action: 'UPDATE', module: 'company', recordId: updated.id, recordRef: updated.name });
    return NextResponse.json(updated);
  } catch (err) {
    console.error('PATCH /api/companies/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update company' }, { status: 500 });
  }
}
