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

function getDhakaDateKey(date: Date): string | null {
  if (!Number.isFinite(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Dhaka",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  return year && month && day ? `${year}-${month}-${day}` : null;
}

function asMoney(value: number | string | null | undefined): number {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : 0;
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function validDateKey(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) return null;
  return value;
}

/**
 * Builds a cash statement for an inclusive Dhaka-calendar date range. Fee
 * receipts are excluded because handed-over collections already appear as
 * deposits and counting both would duplicate the same cash.
 */
export function buildDateRangeStatement(
  deposits: StatementSourceRow[],
  expenses: StatementSourceRow[],
  fromDate: string,
  toDate: string,
): MonthlyStatement {
  const startKey = validDateKey(fromDate);
  const endKey = validDateKey(toDate);
  if (!startKey || !endKey || startKey > endKey) {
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
    const eventDateKey = getDhakaDateKey(event.date);
    return eventDateKey !== null && eventDateKey < startKey;
  });
  let balance = roundMoney(openingEvents.reduce(
    (total, event) => total + (event.kind === "credit" ? event.amount : -event.amount),
    0,
  ));
  const openingBalance = balance;

  const monthEvents = events
    .filter((event) => {
      const eventDateKey = getDhakaDateKey(event.date);
      return eventDateKey !== null && eventDateKey >= startKey && eventDateKey <= endKey;
    })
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

export function buildMonthlyStatement(
  deposits: StatementSourceRow[],
  expenses: StatementSourceRow[],
  year: number,
  month: number,
): MonthlyStatement {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return { openingBalance: 0, rows: [], totalDebits: 0, totalCredits: 0, closingBalance: 0 };
  }
  const monthText = String(month).padStart(2, "0");
  const fromDate = `${year}-${monthText}-01`;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const toDate = `${year}-${monthText}-${String(lastDay).padStart(2, "0")}`;
  return buildDateRangeStatement(deposits, expenses, fromDate, toDate);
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
