import { NextResponse } from 'next/server';
import { getActiveDb } from '@/lib/tenant-prisma';
import { computeLedgerBalances, type LedgerBalance } from '@/lib/ledger-balances';
import { requirePermission } from '@/lib/require-permission';

interface GroupedLedger { name: string; code: string; amount: number; }
interface LedgerGroup { groupName: string; ledgers: GroupedLedger[]; total: number; }

function groupByGroupName(balances: LedgerBalance[], amountFn: (b: LedgerBalance) => number): LedgerGroup[] {
  const map = new Map<string, GroupedLedger[]>();
  for (const b of balances) {
    const amt = amountFn(b);
    if (Math.abs(amt) < 0.01) continue;
    if (!map.has(b.groupName)) map.set(b.groupName, []);
    map.get(b.groupName)!.push({ name: b.ledgerName, code: b.ledgerCode, amount: amt });
  }
  return Array.from(map.entries()).map(([groupName, ledgers]) => ({
    groupName,
    ledgers,
    total: ledgers.reduce((s, l) => s + l.amount, 0),
  }));
}

export async function GET(request: Request) {
  try {
    const auth = await requirePermission('reports', 'VIEW');
    if (!auth.allowed) return auth.response!;
    const { db, error, status } = await getActiveDb();
    if (error) return NextResponse.json({ error }, { status: status || 403 });

    const { searchParams } = new URL(request.url);
    const asOfStr = searchParams.get('asOfDate');
    const asOfDate = asOfStr ? new Date(asOfStr) : new Date();
    asOfDate.setHours(23, 59, 59, 999);

    // FY start: April 1 of current FY
    const fyYear = asOfDate.getMonth() < 3 ? asOfDate.getFullYear() - 1 : asOfDate.getFullYear();
    const fromDate = new Date(fyYear, 3, 1, 0, 0, 0, 0);

    const balances = await computeLedgerBalances(db, fromDate, asOfDate);

    const assets = balances.filter(b => b.category === 'ASSET');
    const liabilities = balances.filter(b => b.category === 'LIABILITY');
    const capital = balances.filter(b => b.category === 'CAPITAL');
    const income = balances.filter(b => b.category === 'INCOME');
    const expenses = balances.filter(b => b.category === 'EXPENSE');

    const totalIncome = income.reduce((s, b) => s + b.closingCredit - b.closingDebit, 0);
    const totalExpenses = expenses.reduce((s, b) => s + b.closingDebit - b.closingCredit, 0);
    const retainedProfit = totalIncome - totalExpenses;

    const assetGroups = groupByGroupName(assets, b => b.closingDebit - b.closingCredit);
    const liabilityGroups = groupByGroupName(liabilities, b => b.closingCredit - b.closingDebit);
    const capitalGroups = groupByGroupName(capital, b => b.closingCredit - b.closingDebit);

    const totalAssets = assetGroups.reduce((s, g) => s + g.total, 0);
    const totalLiabilities = liabilityGroups.reduce((s, g) => s + g.total, 0);
    const totalCapital = capitalGroups.reduce((s, g) => s + g.total, 0) + retainedProfit;

    return NextResponse.json({
      asOfDate: asOfDate.toISOString(),
      assets: { groups: assetGroups, total: totalAssets },
      liabilities: { groups: liabilityGroups, total: totalLiabilities },
      capital: { groups: capitalGroups, total: totalCapital, retainedProfit },
      totalAssets,
      totalLiabilitiesAndCapital: totalLiabilities + totalCapital,
    });
  } catch (err) {
    console.error('GET /api/reports/balance-sheet error:', err);
    return NextResponse.json({ error: 'Failed to generate balance sheet' }, { status: 500 });
  }
}
