import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { requirePermission } from '@/lib/require-permission';
import { logAudit } from '@/lib/audit';

export async function GET() {
  try {
    const auth = await requirePermission('company', 'VIEW');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });
    const companies = await db.company.findMany({
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
    return NextResponse.json(companies);
  } catch (error) {
    console.error('GET /api/companies error:', error);
    return NextResponse.json({ error: 'Failed to fetch companies' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requirePermission('company', 'CREATE');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });
    const body = await request.json();
    const {
      name,
      legalName,
      gstin,
      pan,
      stateCode,
      stateName,
      address,
      city,
      pincode,
      phone,
      email,
      website,
      bankName,
      bankAccountNo,
      bankIfsc,
      invoicePrefix,
      financialYearStart,
      costingMethod,
      fyBasedSeries,
      shortcodeBasedSeries,
      seriesShortcode,
      isDefault,
    } = body;

    if (!name || !gstin || !stateCode || !stateName || !address || !city || !pincode) {
      return NextResponse.json(
        { error: 'Name, GSTIN, State, Address, City, and Pincode are required.' },
        { status: 400 }
      );
    }

    if (isDefault) {
      await db.company.updateMany({ data: { isDefault: false } });
    }

    const company = await db.company.create({
      data: {
        name,
        legalName: legalName || null,
        gstin: gstin.toUpperCase(),
        pan: pan ? pan.toUpperCase() : null,
        stateCode,
        stateName,
        address,
        city,
        pincode,
        phone: phone || null,
        email: email || null,
        website: website || null,
        bankName: bankName || null,
        bankAccountNo: bankAccountNo || null,
        bankIfsc: bankIfsc ? bankIfsc.toUpperCase() : null,
        invoicePrefix: invoicePrefix || 'INV-',
        financialYearStart: Number(financialYearStart) || 4,
        costingMethod: costingMethod || 'LAST_PURCHASE',
        fyBasedSeries: Boolean(fyBasedSeries),
        shortcodeBasedSeries: Boolean(shortcodeBasedSeries),
        seriesShortcode: seriesShortcode || null,
        isDefault: Boolean(isDefault),
      },
    });

    await logAudit({ action: 'CREATE', module: 'company', recordId: company.id, recordRef: company.name });
    return NextResponse.json(company, { status: 201 });
  } catch (error) {
    console.error('POST /api/companies error:', error);
    return NextResponse.json({ error: 'Failed to create company' }, { status: 500 });
  }
}
