import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { getLedgerTransactions } from '@/lib/ledger-balances';
import { requirePermission } from '@/lib/require-permission';

export async function GET(request: Request) {
  try {
    const auth = await requirePermission('reports', 'VIEW');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const { searchParams } = new URL(request.url);
    const ledgerId = searchParams.get('ledgerId');
    const fromDate = searchParams.get('fromDate');
    const toDate = searchParams.get('toDate');

    if (!ledgerId) return NextResponse.json({ error: 'ledgerId is required' }, { status: 400 });

    const from = fromDate ? new Date(fromDate) : new Date(new Date().getFullYear(), 3, 1); // Apr 1
    const to = toDate ? new Date(toDate) : new Date();

    const result = await getLedgerTransactions(db, ledgerId, from, to);
    return NextResponse.json(result);
  } catch (err) {
    console.error('GET /api/reports/ledger-statement error:', err);
    return NextResponse.json({ error: 'Failed to generate ledger statement' }, { status: 500 });
  }
}
