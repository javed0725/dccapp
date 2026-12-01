import test from "node:test";
import assert from "node:assert/strict";
import {
  getQuestionMarks,
  getSelectedPaperMarks,
  isQuestionBankKind,
  type QuestionBankRecord,
} from "../shared/question-bank.js";
import { convertLegacyBijoyText, isLegacyBijoyText } from "../shared/bijoy-text.js";
import { extractQuestionFieldsFromOcr } from "../shared/question-bank-ocr.js";
import { prepareQuestionBankPayload, validateQuestionForm } from "../shared/question-bank-form.js";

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

test("question-image OCR separates a CQ stem from Bengali-labeled parts", () => {
  const extracted = extractQuestionFieldsFromOcr("CQ", "একটি উদ্দীপক\n(ক) প্রথম অংশ\nখ. দ্বিতীয় অংশ", {
    stem: "",
    subQuestions: [
      { label: "ক", prompt: "", marks: 1 },
      { label: "খ", prompt: "", marks: 1 },
      { label: "গ", prompt: "", marks: 1 },
      { label: "ঘ", prompt: "", marks: 1 },
    ],
  });
  assert.equal(extracted.stem, "একটি উদ্দীপক");
  assert.equal(extracted.subQuestions?.[0].prompt, "প্রথম অংশ");
  assert.equal(extracted.subQuestions?.[1].prompt, "দ্বিতীয় অংশ");
  assert.equal(extracted.subQuestions?.[2].prompt, "");
});

test("question-image OCR extracts MCQ prompt and labeled options without saving", () => {
  const extracted = extractQuestionFieldsFromOcr("MCQ", "Which one is correct?\nA) First\n(B) Second\nগ. Third\nD. Fourth", {
    prompt: "",
    options: ["", "", "", ""],
    correctAnswer: "",
  });
  assert.equal(extracted.prompt, "Which one is correct?");
  assert.deepEqual(extracted.options, ["First", "Second", "Third", "Fourth"]);
  assert.equal(extracted.correctAnswer, "");
});

test("CQ validation identifies the exact empty part and clean payload omits inactive fields", () => {
  const form = {
    kind: "CQ" as const,
    chapter: "Chapter 7",
    content: {
      stem: "Circuit scenario",
      options: ["", "", "", ""],
      modelAnswer: "",
      imageDataUrl: null,
      stemImageDataUrl: null,
      subQuestions: [
        { label: "ক" as const, prompt: "Part one", marks: 1, modelAnswer: "" },
        { label: "খ" as const, prompt: "", marks: 2, modelAnswer: "" },
        { label: "গ" as const, prompt: "Part three", marks: 3, modelAnswer: "" },
        { label: "ঘ" as const, prompt: "Part four", marks: 4, modelAnswer: "" },
      ],
    },
  };
  assert.deepEqual(validateQuestionForm(form, "Physics"), [
    { field: "subQuestion-খ", message: "Enter text for part খ." },
  ]);
  const payload = prepareQuestionBankPayload(form, 9, "Physics");
  assert.equal(payload.content.options, undefined);
  assert.equal(payload.content.imageDataUrl, undefined);
  assert.equal(payload.content.subQuestions?.[1].modelAnswer, undefined);
  assert.equal(payload.content.subQuestions?.[1].prompt, "");

  const completeForm = {
    ...form,
    content: {
      ...form.content,
      subQuestions: form.content.subQuestions.map((part) => ({
        ...part,
        prompt: part.prompt || "Reviewed part text",
      })),
    },
  };
  assert.deepEqual(validateQuestionForm(completeForm, "Physics"), []);
  assert.equal(prepareQuestionBankPayload(completeForm, 9, "Physics").content.options, undefined);
});

test("MCQ payload excludes blank CQ-only strings and empty optional model answers", () => {
  const payload = prepareQuestionBankPayload({
    kind: "MCQ",
    chapter: "Chapter 1",
    content: {
      prompt: "Choose one",
      options: ["A", "B", "C", "D"],
      correctAnswer: "A",
      defaultMarks: 1,
      stem: "",
      subQuestions: (["ক", "খ", "গ", "ঘ"] as const).map((label) => ({
        label,
        prompt: "",
        marks: 1,
        modelAnswer: "",
      })),
      modelAnswer: "",
      imageDataUrl: null,
    },
  }, 9, " Physics ");
  assert.equal(payload.subject, "Physics");
  assert.equal(payload.content.subQuestions, undefined);
  assert.equal(payload.content.stem, undefined);
  assert.equal(payload.content.modelAnswer, undefined);
  assert.equal(payload.content.imageDataUrl, undefined);
});
