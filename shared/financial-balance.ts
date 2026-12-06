type MoneyRow = { amount: number | string | null | undefined };

export function calculateGlobalCurrentBalance(
  deposits: MoneyRow[],
  expenses: MoneyRow[],
): number {
  const totalDeposits = deposits.reduce((sum, deposit) => sum + (Number(deposit.amount) || 0), 0);
  const totalExpenses = expenses.reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
  return totalDeposits - totalExpenses;
}

export function getDhakaCalendarMonth(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    timeZone: "Asia/Dhaka",
  }).format(date);
}

export function getDhakaYearMonth(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "2-digit",
    timeZone: "Asia/Dhaka",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  return year && month ? `${year}-${month}` : "";
}

export type StatementSourceRow = {
  id: number;
  description: string;
  amount: number | string | null | undefined;
  date: string | Date;
};

export type MonthlyStatementRow = {
  id: string;
  date: Date;
  description: string;
  debit: number;
  credit: number;
  balance: number;
  kind: "credit" | "debit";
};

export type MonthlyStatement = {
  openingBalance: number;
  rows: MonthlyStatementRow[];
  totalDebits: number;
  totalCredits: number;
  closingBalance: number;
};

type DatedMoneyEvent = {
  id: string;
  date: Date;
  description: string;
  amount: number;
  kind: "credit" | "debit";
};

function getDhakaMonthIndex(date: Date): number | null {
  if (!Number.isFinite(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "2-digit",
    timeZone: "Asia/Dhaka",
  }).formatToParts(date);
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  return Number.isFinite(year) && month >= 1 && month <= 12 ? year * 12 + month - 1 : null;
}

function asMoney(value: number | string | null | undefined): number {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : 0;
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Builds a cash statement from deposits and expenses, using actual transaction
 * dates in the Dhaka calendar. Fee receipts are intentionally not accepted here:
 * handed-over collections already appear as deposits, so adding receipts would
 * count the same cash twice.
 */
export function buildMonthlyStatement(
  deposits: StatementSourceRow[],
  expenses: StatementSourceRow[],
  year: number,
  month: number,
): MonthlyStatement {
  const targetMonthIndex = year * 12 + month - 1;
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return { openingBalance: 0, rows: [], totalDebits: 0, totalCredits: 0, closingBalance: 0 };
  }

  const events: DatedMoneyEvent[] = [
    ...deposits.map((row): DatedMoneyEvent => ({
      id: `deposit-${row.id}`,
      date: row.date instanceof Date ? row.date : new Date(row.date),
      description: row.description,
      amount: asMoney(row.amount),
      kind: "credit",
    })),
    ...expenses.map((row): DatedMoneyEvent => ({
      id: `expense-${row.id}`,
      date: row.date instanceof Date ? row.date : new Date(row.date),
      description: row.description,
      amount: asMoney(row.amount),
      kind: "debit",
    })),
  ].filter((event) => Number.isFinite(event.date.getTime()));

  const openingEvents = events.filter((event) => {
    const eventMonthIndex = getDhakaMonthIndex(event.date);
    return eventMonthIndex !== null && eventMonthIndex < targetMonthIndex;
  });
  let balance = roundMoney(openingEvents.reduce(
    (total, event) => total + (event.kind === "credit" ? event.amount : -event.amount),
    0,
  ));
  const openingBalance = balance;

  const monthEvents = events
    .filter((event) => getDhakaMonthIndex(event.date) === targetMonthIndex)
    .sort((a, b) => a.date.getTime() - b.date.getTime() || a.id.localeCompare(b.id));

  let totalDebits = 0;
  let totalCredits = 0;
  const rows = monthEvents.map((event): MonthlyStatementRow => {
    const debit = event.kind === "debit" ? event.amount : 0;
    const credit = event.kind === "credit" ? event.amount : 0;
    totalDebits = roundMoney(totalDebits + debit);
    totalCredits = roundMoney(totalCredits + credit);
    balance = roundMoney(balance + credit - debit);
    return {
      id: event.id,
      date: event.date,
      description: event.description,
      debit,
      credit,
      balance,
      kind: event.kind,
    };
  });

  return {
    openingBalance,
    rows,
    totalDebits,
    totalCredits,
    closingBalance: balance,
  };
}

export function formatDhakaStatementDate(date: Date): string {
  const formatted = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
    timeZone: "Asia/Dhaka",
  }).format(date);
  return formatted.replace(/\s+/g, "-").toUpperCase();
}
