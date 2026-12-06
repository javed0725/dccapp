import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, LoaderCircle, Printer, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fetchWithTimeout } from "@/lib/queryClient";
import type { Deposit, Expense } from "@/lib/schemas";
import { useToast } from "@/hooks/use-toast";
import { downloadMonthlyStatementPdf } from "@/lib/monthly-statement-pdf";
import {
  buildDateRangeStatement,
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

function monthLabel(value: string) {
  const [year, month] = value.split("-").map(Number);
  if (!year || !month) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

function getMonthRange(value: string) {
  const [year, month] = value.split("-").map(Number);
  if (!year || !month || month < 1 || month > 12) return { from: "", to: "" };
  const monthText = String(month).padStart(2, "0");
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    from: `${year}-${monthText}-01`,
    to: `${year}-${monthText}-${String(lastDay).padStart(2, "0")}`,
  };
}

function formatInputDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  const [, year, month, day] = match;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(Number(year), Number(month) - 1, Number(day))));
}

async function fetchStatementRows<T>(path: string): Promise<T[]> {
  const response = await fetchWithTimeout(path, { credentials: "include" });
  if (!response.ok) throw new Error(`Could not load ${path.includes("expenses") ? "expenses" : "deposits"}.`);
  return response.json();
}

export default function MonthlyStatement() {
  const initialMonth = getDhakaYearMonth();
  const initialRange = getMonthRange(initialMonth);
  const [selectedMonth, setSelectedMonth] = useState(() => getDhakaYearMonth());
  const [periodMode, setPeriodMode] = useState<"month" | "range">("month");
  const [rangeFrom, setRangeFrom] = useState(initialRange.from);
  const [rangeTo, setRangeTo] = useState(initialRange.to);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const { toast } = useToast();
  const { data: expenses, isLoading: loadingExpenses, isError: expensesError } = useQuery<Expense[]>({
    queryKey: ["/api/expenses", "monthly-statement-all"],
    queryFn: () => fetchStatementRows<Expense>("/api/expenses?all=true"),
  });
  const { data: deposits, isLoading: loadingDeposits, isError: depositsError } = useQuery<Deposit[]>({
    queryKey: ["/api/deposits", "monthly-statement-all"],
    queryFn: () => fetchStatementRows<Deposit>("/api/deposits?all=true"),
  });

  const selectedRange = periodMode === "month"
    ? getMonthRange(selectedMonth)
    : { from: rangeFrom, to: rangeTo };
  const invalidRange = !selectedRange.from || !selectedRange.to || selectedRange.from > selectedRange.to;
  const statement = useMemo(
    () => buildDateRangeStatement(
      deposits ?? [],
      expenses ?? [],
      invalidRange ? "" : selectedRange.from,
      invalidRange ? "" : selectedRange.to,
    ),
    [deposits, expenses, invalidRange, selectedRange.from, selectedRange.to],
  );
  const periodLabel = periodMode === "month"
    ? monthLabel(selectedMonth)
    : `${formatInputDate(selectedRange.from)} – ${formatInputDate(selectedRange.to)}`;
  const statementTitle = periodMode === "month"
    ? `Monthly Statement · ${periodLabel}`
    : `Statement · ${periodLabel}`;
  const isLoading = loadingExpenses || loadingDeposits;
  const hasError = expensesError || depositsError;

  function openPrintDialog() {
    const originalTitle = document.title;
    document.title = `Dynamic_Coaching_Center_${statementTitle.replace(/[^a-z0-9]+/gi, "_")}`;
    window.print();
    document.title = originalTitle;
  }

  async function downloadPdf() {
    setIsDownloadingPdf(true);
    try {
      await downloadMonthlyStatementPdf(statement, statementTitle, selectedRange.from);
      toast({ title: "PDF downloaded", description: "The A4 statement was saved to your device." });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "PDF download failed",
        description: error instanceof Error ? error.message : "Could not create the statement PDF.",
      });
    } finally {
      setIsDownloadingPdf(false);
    }
  }

  return (
    <>
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 12mm; }
          html, body, #root { height: auto !important; min-height: 0 !important; overflow: visible !important; }
          body, body * { visibility: hidden !important; }
          #finance-monthly-statement, #finance-monthly-statement * { visibility: visible !important; }
          #root :has(#finance-monthly-statement) > :not(:has(#finance-monthly-statement)) { display: none !important; }
          #root > div, #root main { display: block !important; height: auto !important; min-height: 0 !important; }
          #root * { overflow: visible !important; max-height: none !important; }
          #root [class*="h-svh"], #root [class*="h-screen"] { height: auto !important; }
          #finance-monthly-statement {
            position: static !important;
            width: 100% !important;
            max-width: none !important;
            height: auto !important;
            max-height: none !important;
            margin: 0 !important;
            padding: 0 !important;
            border: 0 !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            overflow: visible !important;
            background: #fff !important;
            color: #111827 !important;
          }
          #finance-monthly-statement .print-hidden { display: none !important; }
          #finance-monthly-statement .print-only { display: block !important; }
          #finance-monthly-statement table { width: 100%; border-collapse: collapse; }
          #finance-monthly-statement thead { display: table-header-group; }
          #finance-monthly-statement tr { break-inside: avoid; page-break-inside: avoid; }
          #finance-monthly-statement tbody { break-inside: auto; page-break-inside: auto; }
          #finance-monthly-statement th { background: #e8eef6 !important; color: #182b45 !important; }
          #finance-monthly-statement td, #finance-monthly-statement th { border-color: #cbd5e1 !important; }
          #finance-monthly-statement .statement-row:nth-child(even) { background: #f8fafc !important; }
          #finance-monthly-statement .summary-row { background: #eef2f7 !important; font-weight: 700 !important; }
        }
      `}</style>

      <section
        id="finance-monthly-statement"
        className="rounded-2xl border border-border bg-card shadow-sm"
      >
        <div className="print-hidden flex flex-col gap-4 border-b border-border bg-muted/20 p-4 sm:flex-row sm:items-end sm:justify-between sm:p-6">
          <div>
            <p className="text-sm font-semibold text-muted-foreground">Statement period</p>
            <div className="mt-2 flex w-fit rounded-lg border border-border bg-background p-1">
              <button
                type="button"
                aria-pressed={periodMode === "month"}
                onClick={() => setPeriodMode("month")}
                className={`rounded-md px-3 py-2 text-sm font-semibold transition-colors ${periodMode === "month" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                Single month
              </button>
              <button
                type="button"
                aria-pressed={periodMode === "range"}
                onClick={() => {
                  const monthRange = getMonthRange(selectedMonth);
                  setRangeFrom(monthRange.from);
                  setRangeTo(monthRange.to);
                  setPeriodMode("range");
                }}
                className={`rounded-md px-3 py-2 text-sm font-semibold transition-colors ${periodMode === "range" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                Date range
              </button>
            </div>
            {periodMode === "month" ? (
              <div className="mt-3">
                <label htmlFor="statement-month" className="mb-1 block text-xs font-medium text-muted-foreground">Month and year</label>
                <input
                  id="statement-month"
                  type="month"
                  value={selectedMonth}
                  onChange={(event) => setSelectedMonth(event.target.value)}
                  className="h-11 rounded-lg border border-input bg-background px-3 text-base font-semibold text-foreground shadow-sm"
                />
              </div>
            ) : (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="statement-from-date" className="mb-1 block text-xs font-medium text-muted-foreground">From date</label>
                  <input
                    id="statement-from-date"
                    type="date"
                    value={rangeFrom}
                    max={rangeTo || undefined}
                    onChange={(event) => setRangeFrom(event.target.value)}
                    className="h-11 rounded-lg border border-input bg-background px-3 text-base font-semibold text-foreground shadow-sm"
                  />
                </div>
                <div>
                  <label htmlFor="statement-to-date" className="mb-1 block text-xs font-medium text-muted-foreground">To date</label>
                  <input
                    id="statement-to-date"
                    type="date"
                    value={rangeTo}
                    min={rangeFrom || undefined}
                    onChange={(event) => setRangeTo(event.target.value)}
                    className="h-11 rounded-lg border border-input bg-background px-3 text-base font-semibold text-foreground shadow-sm"
                  />
                </div>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={openPrintDialog} disabled={isLoading || hasError || invalidRange}>
              <Printer className="mr-2 h-4 w-4" />
              Print Statement
            </Button>
            <Button onClick={downloadPdf} disabled={isLoading || hasError || invalidRange || isDownloadingPdf}>
              <Download className="mr-2 h-4 w-4" />
              {isDownloadingPdf ? "Creating PDF…" : "Download PDF"}
            </Button>
          </div>
        </div>
        {invalidRange && (
          <p role="alert" className="print-hidden border-b border-destructive/20 bg-destructive/5 px-5 py-3 text-sm font-medium text-destructive">
            {periodMode === "month"
              ? "Choose a valid month and year for this statement."
              : "Choose a valid date range. The To Date must be on or after the From Date."}
          </p>
        )}

        <div className="p-4 sm:p-7">
          <header className="mb-6 border-b-2 border-slate-800 pb-4 text-center text-slate-900">
            <div className="mx-auto mb-2 hidden h-1 w-full bg-slate-800 print:block" />
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Dynamic Coaching Center</p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">{statementTitle}</h2>
            <p className="mt-2 text-xs text-slate-500 print:hidden">
              Credits include teacher hand-overs and other deposits. Fee receipts are not counted again.
            </p>
            <p className="print-only mt-2 hidden text-xs text-slate-600">
              Generated {formatDhakaStatementDate(new Date())} · Values in Bangladeshi Taka (BDT)
            </p>
          </header>

          {invalidRange ? (
            <div className="min-h-32 print:hidden" />
          ) : isLoading ? (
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
                      <td className="border-b border-slate-200 px-3 py-3">{formatDhakaStatementDate(new Date(`${selectedRange.from}T06:00:00.000Z`))}</td>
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
                          No deposits or expenses were recorded for {periodLabel}.
                        </td>
                      </tr>
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="summary-row bg-slate-100 font-bold">
                      <td colSpan={2} className="border-t-2 border-slate-400 px-3 py-3">Period totals</td>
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
                <span>Dynamic Coaching Center · Cash account statement</span>
                <span>{statement.rows.length} transaction{statement.rows.length === 1 ? "" : "s"} · Closing balance {formatMoney(statement.closingBalance)}</span>
              </footer>
            </>
          )}
        </div>
      </section>
    </>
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
