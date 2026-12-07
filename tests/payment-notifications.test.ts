import assert from "node:assert/strict";
import test from "node:test";
import { enrichPaymentNotifications, paymentNotificationMessage } from "../shared/payment-notifications";

test("payment notifications identify collector separately from recorder", () => {
  const message = paymentNotificationMessage({
    studentName: "Student", amount: 1000, month: "January 2027",
    collectorName: "Teacher One", recorderName: "Admin",
  });
  assert.match(message, /Student for January 2027/);
  assert.match(message, /Collected by: Teacher One/);
  assert.match(message, /Recorded by: Admin/);
});

test("payment notifications use recorder fallback and do not repeat the same name", () => {
  assert.equal(paymentNotificationMessage({ studentName: "A", amount: 20, month: "May", recorderName: "Office" }),
    "Payment of ৳20 received from A for May. Collected by: Office.");
});

test("legacy notifications only infer attribution from exact and nearby payment records", () => {
  const date = "2026-12-07T08:00:00Z";
  const notification = { type: "payment", message: "Payment of ৳100 received from A for December.", createdAt: date };
  const payment = { studentName: "A", amount: 100, month: "December", date, collectorName: "Teacher", recorderName: "Admin" };
  assert.match(enrichPaymentNotifications([notification], [payment])[0].message, /Collected by: Teacher/);
  assert.match(enrichPaymentNotifications([notification], [{ ...payment, date: "2025-12-07T08:00:00Z" }])[0].message, /Collected by: Not recorded/);
  assert.match(enrichPaymentNotifications([notification], [payment, { ...payment, collectorName: "Other" }])[0].message, /Collected by: Not recorded/);
  assert.equal(enrichPaymentNotifications([{ ...notification, type: "admission" }], [payment])[0].message, notification.message);
});

test("new payment attribution snapshots are not overwritten by later staff changes", () => {
  const notification = { type: "payment", message: "Payment. Collected by: Original.", createdAt: new Date() };
  assert.equal(enrichPaymentNotifications([notification], [])[0].message, notification.message);
});
