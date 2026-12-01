import test from "node:test";
import assert from "node:assert/strict";
import {
  getQuestionMarks,
  getSelectedPaperMarks,
  isQuestionBankKind,
  type QuestionBankRecord,
} from "../shared/question-bank.js";
import { convertLegacyBijoyText, isLegacyBijoyText } from "../shared/bijoy-text.js";

function question(
  id: number,
  kind: QuestionBankRecord["kind"],
  content: QuestionBankRecord["content"],
): QuestionBankRecord {
  return {
    id,
    batchId: 1,
    subject: "Physics",
    chapter: "Electricity",
    kind,
    content,
    createdByUserId: 1,
    createdAt: new Date("2026-12-01T00:00:00Z"),
    updatedAt: new Date("2026-12-01T00:00:00Z"),
  };
}

test("question marks use CQ part totals and configured MCQ/SQ marks", () => {
  const cq = question(1, "CQ", {
    stem: "Circuit scenario",
    subQuestions: [
      { label: "ক", prompt: "Part one", marks: 1 },
      { label: "খ", prompt: "Part two", marks: 2 },
      { label: "গ", prompt: "Part three", marks: 3 },
      { label: "ঘ", prompt: "Part four", marks: 4 },
    ],
  });
  const sq = question(2, "SQ", { prompt: "Short question", defaultMarks: 3 });
  const mcq = question(3, "MCQ", { prompt: "Choose one", defaultMarks: 1 });

  assert.equal(getQuestionMarks(cq), 10);
  assert.equal(getQuestionMarks(sq), 3);
  assert.equal(getQuestionMarks(mcq), 1);
  assert.equal(getSelectedPaperMarks([cq, sq, mcq]), 14);
});

test("missing question marks safely count as zero", () => {
  assert.equal(getQuestionMarks(question(1, "SQ", { prompt: "No marks yet" })), 0);
});

test("question kind guard accepts only CQ, SQ, and MCQ", () => {
  assert.equal(isQuestionBankKind("CQ"), true);
  assert.equal(isQuestionBankKind("SQ"), true);
  assert.equal(isQuestionBankKind("MCQ"), true);
  assert.equal(isQuestionBankKind("Essay"), false);
  assert.equal(isQuestionBankKind(null), false);
});

test("legacy Bijoy text is detected and converted to Bengali Unicode", () => {
  const legacy = "Avgvi †mvbvi evsjv";
  assert.equal(isLegacyBijoyText(legacy), true);
  assert.equal(convertLegacyBijoyText(legacy), "আমার সোনার বাংলা");
});

test("Unicode Bengali and ordinary English are not offered as Bijoy", () => {
  assert.equal(isLegacyBijoyText("বাংলা প্রশ্ন"), false);
  assert.equal(isLegacyBijoyText("Please answer question 3"), false);
});

test("Bijoy conversion preserves scientific values, units, equations, and English terms", () => {
  const mixed = "Avgvi 200 m; 0.542 s; 20°C / 30°C; v = u + at; equation F=ma";
  assert.equal(
    convertLegacyBijoyText(mixed),
    "আমার 200 m; 0.542 s; 20°C / 30°C; v = u + at; equation F=ma",
  );
});
