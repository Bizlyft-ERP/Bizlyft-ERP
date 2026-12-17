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
    const fromDate = new Date(searchParams.get('fromDate') || `${new Date().getFullYear()}-04-01`);
    const toDate = new Date(searchParams.get('toDate') || new Date().toISOString().slice(0, 10));

    const balances = await computeLedgerBalances(db, fromDate, toDate);

    const income = balances.filter(b => b.category === 'INCOME').map(b => ({ ...b, amount: b.closingCredit }));
    const expense = balances.filter(b => b.category === 'EXPENSE').map(b => ({ ...b, amount: b.closingDebit }));

    const totalIncome = income.reduce((s, b) => s + b.amount, 0);
    const totalExpense = expense.reduce((s, b) => s + b.amount, 0);

    return NextResponse.json({ income, expense, totalIncome, totalExpense, netProfit: totalIncome - totalExpense });
  } catch (err) {
    console.error('GET /api/reports/profit-loss error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
