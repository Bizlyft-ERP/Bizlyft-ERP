import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { LedgerType } from '@prisma/client';

export async function GET(request: Request) {
  try {
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });
    const { searchParams } = new URL(request.url);
    const typeParam = searchParams.get('type') as LedgerType | null;

    const ledgers = await db.ledger.findMany({
      where: typeParam ? { type: typeParam } : undefined,
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(ledgers);
  } catch (error) {
    console.error('GET /api/ledgers error:', error);
    return NextResponse.json({ error: 'Failed to fetch ledgers' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });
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

    const ledger = await db.ledger.create({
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

    return NextResponse.json(ledger, { status: 201 });
  } catch (error) {
    console.error('POST /api/ledgers error:', error);
    return NextResponse.json({ error: 'Failed to create ledger' }, { status: 500 });
  }
}
