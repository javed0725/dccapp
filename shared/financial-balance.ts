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
