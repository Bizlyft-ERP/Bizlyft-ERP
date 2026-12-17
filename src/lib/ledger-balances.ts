import { PrismaClient } from '@prisma/client';

// Tally-style group classification for financial statements
const ASSET_GROUPS = ['Bank Accounts', 'Cash-in-Hand', 'Sundry Debtors', 'Stock-in-Hand', 'Fixed Assets', 'Deposits', 'Loans & Advances (Asset)', 'Investments'];
const LIABILITY_GROUPS = ['Sundry Creditors', 'Duties & Taxes', 'Provisions', 'Loans (Liability)', 'Current Liabilities', 'Secured Loans', 'Unsecured Loans'];
const INCOME_GROUPS = ['Sales Account', 'Direct Income', 'Indirect Income', 'Other Income'];
const EXPENSE_GROUPS = ['Purchase Account', 'Direct Expenses', 'Indirect Expenses', 'Manufacturing Expenses', 'Administrative Expenses', 'Selling Expenses'];
const CAPITAL_GROUPS = ['Capital Account', 'Reserves & Surplus', 'Retained Earnings'];

export type BalanceCategory = 'ASSET' | 'LIABILITY' | 'INCOME' | 'EXPENSE' | 'CAPITAL' | 'UNCATEGORIZED';

export function classifyGroup(groupName: string): BalanceCategory {
  const g = groupName.trim();
  if (ASSET_GROUPS.some(a => g.toLowerCase().includes(a.toLowerCase()))) return 'ASSET';
  if (LIABILITY_GROUPS.some(a => g.toLowerCase().includes(a.toLowerCase()))) return 'LIABILITY';
  if (INCOME_GROUPS.some(a => g.toLowerCase().includes(a.toLowerCase()))) return 'INCOME';
  if (EXPENSE_GROUPS.some(a => g.toLowerCase().includes(a.toLowerCase()))) return 'EXPENSE';
  if (CAPITAL_GROUPS.some(a => g.toLowerCase().includes(a.toLowerCase()))) return 'CAPITAL';
  // Fallback by ledger type convention
  if (g === 'Sundry Debtors') return 'ASSET';
  if (g === 'Sundry Creditors') return 'LIABILITY';
  return 'UNCATEGORIZED';
}

export interface LedgerBalance {
  ledgerId: string;
  ledgerName: string;
  ledgerCode: string;
  groupName: string;
  category: BalanceCategory;
  openingDebit: number;
  openingCredit: number;
  periodDebit: number;
  periodCredit: number;
  closingDebit: number;
  closingCredit: number;
}

export interface LedgerTransaction {
  date: Date;
  voucherType: string;
  voucherNumber: string;
  particulars: string;
  debit: number;
  credit: number;
  runningBalance: number;
  balanceType: 'DR' | 'CR';
}

/**
 * Compute closing balances for all ledgers as of a given date range.
 * Opening = ledger master opening balance + transactions before fromDate.
 * Period = transactions between fromDate and toDate.
 * Closing = opening + period.
 */
export async function computeLedgerBalances(
  db: PrismaClient,
  fromDate: Date,
  toDate: Date,
): Promise<LedgerBalance[]> {
  const ledgers = await db.ledger.findMany({ where: { isActive: true } });

  // Build a map of all transaction effects per ledger
  const effects: Record<string, { beforeDebit: number; beforeCredit: number; periodDebit: number; periodCredit: number }> = {};

  for (const l of ledgers) {
    effects[l.id] = { beforeDebit: 0, beforeCredit: 0, periodDebit: 0, periodCredit: 0 };
  }

  function addEffect(ledgerId: string, date: Date, debit: number, credit: number) {
    if (!effects[ledgerId]) effects[ledgerId] = { beforeDebit: 0, beforeCredit: 0, periodDebit: 0, periodCredit: 0 };
    if (date < fromDate) {
      effects[ledgerId].beforeDebit += debit;
      effects[ledgerId].beforeCredit += credit;
    } else if (date <= toDate) {
      effects[ledgerId].periodDebit += debit;
      effects[ledgerId].periodCredit += credit;
    }
  }

  // 1. Sales documents — DR Customer, CR implicit Sales (tracked via grandTotal on party)
  const sales = await db.salesDocument.findMany({
    where: { status: { not: 'CANCELLED' }, docType: 'SALES_INVOICE', docDate: { lte: toDate } },
    select: { customerId: true, grandTotal: true, docDate: true },
  });
  for (const s of sales) {
    if (s.customerId) addEffect(s.customerId, s.docDate, Number(s.grandTotal), 0);
  }

  // 2. Purchase documents — CR Supplier
  const purchases = await db.purchaseDocument.findMany({
    where: { status: { not: 'CANCELLED' }, docType: 'PURCHASE_INVOICE', docDate: { lte: toDate } },
    select: { supplierId: true, grandTotal: true, docDate: true },
  });
  for (const p of purchases) {
    if (p.supplierId) addEffect(p.supplierId, p.docDate, 0, Number(p.grandTotal));
  }

  // 3. Payment vouchers — CR Cash/Bank, DR Supplier (party)
  const payments = await db.paymentVoucher.findMany({
    where: { status: { not: 'CANCELLED' }, voucherDate: { lte: toDate } },
    select: { partyLedgerId: true, bankLedgerId: true, paymentMode: true, amount: true, voucherDate: true },
  });
  for (const p of payments) {
    const amt = Number(p.amount);
    addEffect(p.partyLedgerId, p.voucherDate, 0, amt); // reduce supplier balance
    if (p.bankLedgerId) addEffect(p.bankLedgerId, p.voucherDate, 0, amt); // reduce bank
  }

  // 4. Receipt vouchers — DR Cash/Bank, CR Customer (party)
  const receipts = await db.receiptVoucher.findMany({
    where: { status: { not: 'CANCELLED' }, voucherDate: { lte: toDate } },
    select: { partyLedgerId: true, bankLedgerId: true, paymentMode: true, amount: true, voucherDate: true },
  });
  for (const r of receipts) {
    const amt = Number(r.amount);
    addEffect(r.partyLedgerId, r.voucherDate, 0, amt); // reduce customer balance
    if (r.bankLedgerId) addEffect(r.bankLedgerId, r.voucherDate, amt, 0); // increase bank
  }

  // 5. Journal entries
  const journals = await db.journalVoucher.findMany({
    where: { status: { not: 'CANCELLED' }, voucherDate: { lte: toDate } },
    include: { entries: true },
  });
  for (const j of journals) {
    for (const e of j.entries) {
      addEffect(e.ledgerId, j.voucherDate, Number(e.debitAmount), Number(e.creditAmount));
    }
  }

  // Build results
  return ledgers.map((l) => {
    const eff = effects[l.id] || { beforeDebit: 0, beforeCredit: 0, periodDebit: 0, periodCredit: 0 };
    const obType = l.openingBalanceType;
    const ob = Number(l.openingBalance);
    const openingDebit = (obType === 'DR' ? ob : 0) + eff.beforeDebit;
    const openingCredit = (obType === 'CR' ? ob : 0) + eff.beforeCredit;
    const periodDebit = eff.periodDebit;
    const periodCredit = eff.periodCredit;
    const totalDebit = openingDebit + periodDebit;
    const totalCredit = openingCredit + periodCredit;

    return {
      ledgerId: l.id,
      ledgerName: l.name,
      ledgerCode: l.code,
      groupName: l.groupName,
      category: classifyGroup(l.groupName),
      openingDebit,
      openingCredit,
      periodDebit,
      periodCredit,
      closingDebit: totalDebit >= totalCredit ? totalDebit - totalCredit : 0,
      closingCredit: totalCredit > totalDebit ? totalCredit - totalDebit : 0,
    };
  });
}

/**
 * Get all transactions for a specific ledger, with running balance.
 */
export async function getLedgerTransactions(
  db: PrismaClient,
  ledgerId: string,
  fromDate: Date,
  toDate: Date,
): Promise<{ ledger: { name: string; code: string; groupName: string; openingBalance: number; openingBalanceType: string }; transactions: LedgerTransaction[] }> {
  const ledger = await db.ledger.findUnique({ where: { id: ledgerId } });
  if (!ledger) throw new Error('Ledger not found');

  const txns: { date: Date; voucherType: string; voucherNumber: string; particulars: string; debit: number; credit: number }[] = [];

  // Sales invoices affecting this ledger (customer)
  const sales = await db.salesDocument.findMany({
    where: { customerId: ledgerId, status: { not: 'CANCELLED' }, docType: 'SALES_INVOICE', docDate: { gte: fromDate, lte: toDate } },
    select: { docNumber: true, docDate: true, grandTotal: true },
  });
  for (const s of sales) {
    txns.push({ date: s.docDate, voucherType: 'Sales', voucherNumber: s.docNumber, particulars: 'Sales Invoice', debit: Number(s.grandTotal), credit: 0 });
  }

  // Purchase invoices affecting this ledger (supplier)
  const purchases = await db.purchaseDocument.findMany({
    where: { supplierId: ledgerId, status: { not: 'CANCELLED' }, docType: 'PURCHASE_INVOICE', docDate: { gte: fromDate, lte: toDate } },
    select: { docNumber: true, docDate: true, grandTotal: true },
  });
  for (const p of purchases) {
    txns.push({ date: p.docDate, voucherType: 'Purchase', voucherNumber: p.docNumber, particulars: 'Purchase Invoice', debit: 0, credit: Number(p.grandTotal) });
  }

  // Payments where this ledger is the party
  const paymentsAsParty = await db.paymentVoucher.findMany({
    where: { partyLedgerId: ledgerId, status: { not: 'CANCELLED' }, voucherDate: { gte: fromDate, lte: toDate } },
    select: { voucherNumber: true, voucherDate: true, amount: true, bankLedgerName: true, paymentMode: true },
  });
  for (const p of paymentsAsParty) {
    txns.push({ date: p.voucherDate, voucherType: 'Payment', voucherNumber: p.voucherNumber, particulars: `By ${p.bankLedgerName || p.paymentMode}`, debit: 0, credit: Number(p.amount) });
  }

  // Payments where this ledger is the bank
  const paymentsAsBank = await db.paymentVoucher.findMany({
    where: { bankLedgerId: ledgerId, status: { not: 'CANCELLED' }, voucherDate: { gte: fromDate, lte: toDate } },
    select: { voucherNumber: true, voucherDate: true, amount: true, partyLedgerName: true },
  });
  for (const p of paymentsAsBank) {
    txns.push({ date: p.voucherDate, voucherType: 'Payment', voucherNumber: p.voucherNumber, particulars: `To ${p.partyLedgerName}`, debit: 0, credit: Number(p.amount) });
  }

  // Receipts where this ledger is the party
  const receiptsAsParty = await db.receiptVoucher.findMany({
    where: { partyLedgerId: ledgerId, status: { not: 'CANCELLED' }, voucherDate: { gte: fromDate, lte: toDate } },
    select: { voucherNumber: true, voucherDate: true, amount: true, bankLedgerName: true, paymentMode: true },
  });
  for (const r of receiptsAsParty) {
    txns.push({ date: r.voucherDate, voucherType: 'Receipt', voucherNumber: r.voucherNumber, particulars: `By ${r.bankLedgerName || r.paymentMode}`, debit: 0, credit: Number(r.amount) });
  }

  // Receipts where this ledger is the bank
  const receiptsAsBank = await db.receiptVoucher.findMany({
    where: { bankLedgerId: ledgerId, status: { not: 'CANCELLED' }, voucherDate: { gte: fromDate, lte: toDate } },
    select: { voucherNumber: true, voucherDate: true, amount: true, partyLedgerName: true },
  });
  for (const r of receiptsAsBank) {
    txns.push({ date: r.voucherDate, voucherType: 'Receipt', voucherNumber: r.voucherNumber, particulars: `From ${r.partyLedgerName}`, debit: Number(r.amount), credit: 0 });
  }

  // Journal entries
  const journalEntries = await db.journalEntry.findMany({
    where: { ledgerId, journalVoucher: { status: { not: 'CANCELLED' }, voucherDate: { gte: fromDate, lte: toDate } } },
    include: { journalVoucher: { select: { voucherNumber: true, voucherDate: true, narration: true } } },
  });
  for (const e of journalEntries) {
    txns.push({
      date: e.journalVoucher.voucherDate, voucherType: 'Journal', voucherNumber: e.journalVoucher.voucherNumber,
      particulars: e.journalVoucher.narration || 'Journal Entry', debit: Number(e.debitAmount), credit: Number(e.creditAmount),
    });
  }

  // Sort by date
  txns.sort((a, b) => a.date.getTime() - b.date.getTime());

  // Compute running balance
  let balance = ledger.openingBalanceType === 'DR' ? Number(ledger.openingBalance) : -Number(ledger.openingBalance);
  const transactions: LedgerTransaction[] = txns.map(t => {
    balance += t.debit - t.credit;
    return {
      ...t,
      runningBalance: Math.abs(balance),
      balanceType: balance >= 0 ? 'DR' as const : 'CR' as const,
    };
  });

  return {
    ledger: { name: ledger.name, code: ledger.code, groupName: ledger.groupName, openingBalance: Number(ledger.openingBalance), openingBalanceType: ledger.openingBalanceType },
    transactions,
  };
}
