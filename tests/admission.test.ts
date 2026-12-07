import test from "node:test";
import assert from "node:assert/strict";
import { admissionFeeSchema, batchDetailsSchema, nextAdmissionId } from "../shared/admission";

test("class codes require exactly four digits and preserve leading zeroes", () => {
  assert.equal(batchDetailsSchema.parse({ name: " Class 6 ", classCode: "0031" }).classCode, "0031");
  assert.equal(batchDetailsSchema.parse({ name: "Class 6", classCode: "" }).classCode, null);
  for (const classCode of ["203", "20310", "2a31", "-031"]) {
    assert.equal(batchDetailsSchema.safeParse({ name: "Class 6", classCode }).success, false);
  }
  assert.equal(batchDetailsSchema.safeParse({ name: "  ", classCode: "2031" }).success, false);
});

test("new registrations append the next two-digit serial to the class code", () => {
  assert.equal(nextAdmissionId("2031", []), "203101");
  assert.equal(nextAdmissionId("2031", ["203101", "203102"]), "203103");
  assert.equal(nextAdmissionId("0031", ["003109"]), "003110");
});

test("allocation skips historical gaps and IDs reserved in other classes or logins", () => {
  assert.equal(nextAdmissionId("2031", ["203101", "203110", "2031999", "203201", null, "legacy"]), "203111");
  assert.equal(nextAdmissionId("2031", ["203198"]), "203199");
  assert.equal(nextAdmissionId("2031", ["203199"]), null);
  assert.equal(nextAdmissionId(null, ["203101"]), null);
});

test("admission fees allow a waiver and overrides but reject invalid amounts", () => {
  for (const value of [0, 100, 250]) assert.equal(admissionFeeSchema.parse(value), value);
  for (const value of [-1, 1.5, NaN, Infinity, 1000001, "100"]) {
    assert.equal(admissionFeeSchema.safeParse(value).success, false);
  }
});
