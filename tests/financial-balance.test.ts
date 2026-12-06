import assert from "node:assert/strict";
import test from "node:test";
import {
  buildMonthlyStatement,
  calculateGlobalCurrentBalance,
  formatDhakaStatementDate,
  getDhakaCalendarMonth,
} from "../shared/financial-balance";

test("current balance accumulates deposits and expenses across all months", () => {
  assert.equal(
    calculateGlobalCurrentBalance(
      [{ amount: 1900 }, { amount: 2300 }, { amount: "600" }],
      [{ amount: 500 }, { amount: 400 }],
    ),
    3900,
  );
});

test("current balance does not discard an existing balance when a month has no deposits", () => {
  assert.equal(
    calculateGlobalCurrentBalance([{ amount: 4000 }, { amount: 1200 }], [{ amount: 750 }]),
    4450,
  );
});

test("handover month uses the Dhaka calendar even at a UTC month boundary", () => {
  assert.equal(getDhakaCalendarMonth(new Date("2026-11-30T20:00:00.000Z")), "December");
});

test("monthly statement carries prior cash forward and runs deposits and expenses in date order", () => {
  const statement = buildMonthlyStatement(
    [
      { id: 1, description: "October hand-over", amount: 9000, date: "2026-10-31T10:00:00.000Z" },
      { id: 2, description: "December hand-over", amount: 1200, date: "2026-12-03T05:00:00.000Z" },
    ],
    [
      { id: 1, description: "November teacher payment", amount: 1500, date: "2026-11-30T12:00:00.000Z" },
      { id: 2, description: "December supplies", amount: 200, date: "2026-12-02T04:00:00.000Z" },
    ],
    2026,
    12,
  );

  assert.equal(statement.openingBalance, 7500);
  assert.deepEqual(statement.rows.map((row) => row.description), ["December supplies", "December hand-over"]);
  assert.deepEqual(statement.rows.map((row) => row.balance), [7300, 8500]);
  assert.equal(statement.totalDebits, 200);
  assert.equal(statement.totalCredits, 1200);
  assert.equal(statement.closingBalance, 8500);
});

test("Dhaka statement dates use the expected ledger format", () => {
  assert.equal(formatDhakaStatementDate(new Date("2026-11-30T18:00:00.000Z")), "01-DEC-26");
});
