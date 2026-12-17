import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { computeLedgerBalances } from '@/lib/ledger-balances';
import { requirePermission } from '@/lib/require-permission';

export async function GET(request: Request) {
  try {
    const auth = await requirePermission('reports', 'VIEW');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const { searchParams } = new URL(request.url);
    const fromDate = searchParams.get('fromDate');
    const toDate = searchParams.get('toDate');

    if (!fromDate || !toDate) {
      return NextResponse.json({ error: 'fromDate and toDate are required' }, { status: 400 });
    }

    const balances = await computeLedgerBalances(db, new Date(fromDate), new Date(toDate));
    const nonZero = balances.filter(b => b.closingDebit > 0.005 || b.closingCredit > 0.005);

    return NextResponse.json(nonZero);
  } catch (err) {
    console.error('GET /api/reports/trial-balance error:', err);
    return NextResponse.json({ error: 'Failed to generate trial balance' }, { status: 500 });
  }
}
