import assert from "node:assert/strict";
import test from "node:test";
import { calculateGlobalCurrentBalance, getDhakaCalendarMonth } from "../shared/financial-balance";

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
