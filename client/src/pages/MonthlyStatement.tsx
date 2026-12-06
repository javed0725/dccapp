import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, LoaderCircle, Printer, Wallet } from "lucide-react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { fetchWithTimeout } from "@/lib/queryClient";
import type { Deposit, Expense } from "@/lib/schemas";
import {
  buildMonthlyStatement,
  formatDhakaStatementDate,
  getDhakaYearMonth,
} from "@shared/financial-balance";

const moneyFormat = new Intl.NumberFormat("en-BD", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatMoney(value: number) {
  return `৳${moneyFormat.format(value)}`;
}

function parseMonth(value: string) {
  const [year, month] = value.split("-").map(Number);
  return { year, month };
}

function monthLabel(value: string) {
  const { year, month } = parseMonth(value);
  if (!year || !month) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

async function fetchStatementRows<T>(path: string): Promise<T[]> {
  const response = await fetchWithTimeout(path, { credentials: "include" });
  if (!response.ok) throw new Error(`Could not load ${path.includes("expenses") ? "expenses" : "deposits"}.`);
  return response.json();
}

export default function MonthlyStatement() {
  const [selectedMonth, setSelectedMonth] = useState(() => getDhakaYearMonth());
  const { data: expenses, isLoading: loadingExpenses, isError: expensesError } = useQuery<Expense[]>({
    queryKey: ["/api/expenses", "monthly-statement-all"],
    queryFn: () => fetchStatementRows<Expense>("/api/expenses?all=true"),
  });
  const { data: deposits, isLoading: loadingDeposits, isError: depositsError } = useQuery<Deposit[]>({
    queryKey: ["/api/deposits", "monthly-statement-all"],
    queryFn: () => fetchStatementRows<Deposit>("/api/deposits?all=true"),
  });

  const { year, month } = parseMonth(selectedMonth);
  const statement = useMemo(
    () => buildMonthlyStatement(deposits ?? [], expenses ?? [], year, month),
    [deposits, expenses, year, month],
  );
  const label = monthLabel(selectedMonth);
  const isLoading = loadingExpenses || loadingDeposits;
  const hasError = expensesError || depositsError;

  function openPrintDialog() {
    const originalTitle = document.title;
    document.title = `Dynamic_Coaching_Center_Statement_${selectedMonth}`;
    window.print();
    document.title = originalTitle;
  }

  return (
    <Layout title="Monthly Statement" subtitle="A date-based cash ledger for coaching deposits and expenses">
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 13mm; }
          html, body, #root { height: auto !important; min-height: 0 !important; }
          body, body * { visibility: hidden !important; }
          #monthly-statement-print, #monthly-statement-print * { visibility: visible !important; }
          #root, #root > *, #root main, #root main * { overflow: visible !important; max-height: none !important; }
          #monthly-statement-print {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            border: 0 !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            background: #fff !important;
            color: #111827 !important;
          }
          #monthly-statement-print .print-hidden { display: none !important; }
          #monthly-statement-print .print-only { display: block !important; }
          #monthly-statement-print table { width: 100%; border-collapse: collapse; }
          #monthly-statement-print thead { display: table-header-group; }
          #monthly-statement-print tr { break-inside: avoid; page-break-inside: avoid; }
          #monthly-statement-print th { background: #e8eef6 !important; color: #182b45 !important; }
          #monthly-statement-print td, #monthly-statement-print th { border-color: #cbd5e1 !important; }
          #monthly-statement-print .statement-row:nth-child(even) { background: #f8fafc !important; }
          #monthly-statement-print .summary-row { background: #eef2f7 !important; font-weight: 700 !important; }
        }
      `}</style>

      <section
        id="monthly-statement-print"
        className="mx-auto max-w-6xl overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
      >
        <div className="print-hidden flex flex-col gap-4 border-b border-border bg-muted/20 p-4 sm:flex-row sm:items-end sm:justify-between sm:p-6">
          <div>
            <p className="text-sm font-semibold text-muted-foreground">Statement period</p>
            <label htmlFor="statement-month" className="sr-only">Select month and year</label>
            <input
              id="statement-month"
              type="month"
              value={selectedMonth}
              onChange={(event) => setSelectedMonth(event.target.value)}
              className="mt-2 h-11 rounded-lg border border-input bg-background px-3 text-base font-semibold text-foreground shadow-sm"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={openPrintDialog} disabled={isLoading || hasError}>
              <Printer className="mr-2 h-4 w-4" />
              Print Statement
            </Button>
            <Button onClick={openPrintDialog} disabled={isLoading || hasError}>
              <Download className="mr-2 h-4 w-4" />
              Download PDF
            </Button>
          </div>
        </div>

        <div className="p-4 sm:p-7">
          <header className="mb-6 border-b-2 border-slate-800 pb-4 text-center text-slate-900">
            <div className="mx-auto mb-2 hidden h-1 w-full bg-slate-800 print:block" />
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Dynamic Coaching Center</p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">Monthly Statement</h2>
            <p className="mt-1 text-sm font-semibold text-slate-600">{label}</p>
            <p className="mt-2 text-xs text-slate-500 print:hidden">
              Credits include teacher hand-overs and other deposits. Fee receipts are not counted again.
            </p>
            <p className="print-only mt-2 hidden text-xs text-slate-600">
              Generated {formatDhakaStatementDate(new Date())} · Values in Bangladeshi Taka (BDT)
            </p>
          </header>

          {isLoading ? (
            <div className="flex min-h-48 items-center justify-center gap-3 text-muted-foreground print:hidden">
              <LoaderCircle className="h-5 w-5 animate-spin" />
              Loading statement entries…
            </div>
          ) : hasError ? (
            <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-5 text-sm font-medium text-destructive print:hidden">
              Could not load the full finance history. Refresh the page and try again before exporting.
            </div>
          ) : (
            <>
              <div className="mb-5 grid gap-3 sm:grid-cols-3">
                <SummaryCard label="Opening Balance" amount={statement.openingBalance} />
                <SummaryCard label="Total Credits" amount={statement.totalCredits} tone="credit" />
                <SummaryCard label="Total Debits" amount={statement.totalDebits} tone="debit" />
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-300">
                <table className="w-full min-w-[720px] border-collapse text-left text-sm text-slate-900">
                  <thead>
                    <tr className="bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-700">
                      <th scope="col" className="w-[15%] border-b border-slate-300 px-3 py-3">Date</th>
                      <th scope="col" className="w-[41%] border-b border-slate-300 px-3 py-3">Description</th>
                      <th scope="col" className="w-[14%] border-b border-slate-300 px-3 py-3 text-right">Debits</th>
                      <th scope="col" className="w-[14%] border-b border-slate-300 px-3 py-3 text-right">Credits</th>
                      <th scope="col" className="w-[16%] border-b border-slate-300 px-3 py-3 text-right">Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="summary-row bg-slate-50 font-bold">
                      <td className="border-b border-slate-200 px-3 py-3">{formatDhakaStatementDate(new Date(Date.UTC(year, month - 1, 1)))}</td>
                      <td className="border-b border-slate-200 px-3 py-3">Opening balance</td>
                      <td className="border-b border-slate-200 px-3 py-3 text-right">—</td>
                      <td className="border-b border-slate-200 px-3 py-3 text-right">—</td>
                      <td className="border-b border-slate-200 px-3 py-3 text-right tabular-nums">{formatMoney(statement.openingBalance)}</td>
                    </tr>
                    {statement.rows.map((row) => (
                      <tr key={row.id} className="statement-row even:bg-slate-50">
                        <td className="whitespace-nowrap border-b border-slate-200 px-3 py-3 font-medium">{formatDhakaStatementDate(row.date)}</td>
                        <td className="whitespace-pre-wrap break-words border-b border-slate-200 px-3 py-3">{row.description}</td>
                        <td className="whitespace-nowrap border-b border-slate-200 px-3 py-3 text-right tabular-nums">
                          {row.debit ? formatMoney(row.debit) : "—"}
                        </td>
                        <td className="whitespace-nowrap border-b border-slate-200 px-3 py-3 text-right tabular-nums">
                          {row.credit ? formatMoney(row.credit) : "—"}
                        </td>
                        <td className="whitespace-nowrap border-b border-slate-200 px-3 py-3 text-right font-semibold tabular-nums">{formatMoney(row.balance)}</td>
                      </tr>
                    ))}
                    {statement.rows.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-3 py-12 text-center text-muted-foreground print:text-slate-500">
                          No deposits or expenses were recorded for {label}.
                        </td>
                      </tr>
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="summary-row bg-slate-100 font-bold">
                      <td colSpan={2} className="border-t-2 border-slate-400 px-3 py-3">Monthly totals</td>
                      <td className="border-t-2 border-slate-400 px-3 py-3 text-right tabular-nums">{formatMoney(statement.totalDebits)}</td>
                      <td className="border-t-2 border-slate-400 px-3 py-3 text-right tabular-nums">{formatMoney(statement.totalCredits)}</td>
                      <td className="border-t-2 border-slate-400 px-3 py-3 text-right">—</td>
                    </tr>
                    <tr className="summary-row bg-slate-100 font-extrabold">
                      <td colSpan={4} className="border-t border-slate-300 px-3 py-3">Closing balance</td>
                      <td className="border-t border-slate-300 px-3 py-3 text-right tabular-nums">{formatMoney(statement.closingBalance)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <footer className="mt-4 flex flex-col gap-1 border-t border-slate-200 pt-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
                <span>Dynamic Coaching Center · Monthly cash account statement</span>
                <span>{statement.rows.length} transaction{statement.rows.length === 1 ? "" : "s"} · Closing balance {formatMoney(statement.closingBalance)}</span>
              </footer>
            </>
          )}
        </div>
      </section>
    </Layout>
  );
}

function SummaryCard({ label, amount, tone }: { label: string; amount: number; tone?: "credit" | "debit" }) {
  const accent = tone === "credit"
    ? "text-emerald-700 dark:text-emerald-400"
    : tone === "debit"
      ? "text-rose-700 dark:text-rose-400"
      : "text-slate-900 dark:text-slate-100";

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-background p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Wallet className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className={`mt-1 truncate text-lg font-extrabold tabular-nums ${accent}`}>{formatMoney(amount)}</p>
      </div>
    </div>
  );
}
