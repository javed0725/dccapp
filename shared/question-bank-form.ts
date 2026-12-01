import type { QuestionBankContent, QuestionBankKind } from "./question-bank.js";

export type QuestionFormValues = {
  id?: number;
  kind: QuestionBankKind;
  chapter: string;
  content: QuestionBankContent;
};

export type QuestionFormIssue = {
  field: string;
  message: string;
};

function isPositiveInteger(value: number | undefined): boolean {
  return Number.isInteger(value) && (value ?? 0) > 0 && (value ?? 0) <= 1000;
}

export function validateQuestionForm(form: QuestionFormValues, subject: string): QuestionFormIssue[] {
  const issues: QuestionFormIssue[] = [];
  if (!subject.trim()) issues.push({ field: "subject", message: "Choose a subject before saving." });
  if (!form.chapter.trim()) issues.push({ field: "chapter", message: "Enter a chapter name." });

  const content = form.content;
  if (form.kind === "CQ") {
    if (!content.stem?.trim()) issues.push({ field: "stem", message: "Enter the creative stem or scenario." });
    for (const part of content.subQuestions ?? []) {
      if (!part.prompt.trim()) {
        issues.push({ field: `subQuestion-${part.label}`, message: `Enter text for part ${part.label}.` });
      }
      if (!isPositiveInteger(part.marks)) {
        issues.push({ field: `subQuestionMarks-${part.label}`, message: `Enter a whole-number mark for part ${part.label}.` });
      }
    }
    if ((content.subQuestions ?? []).length !== 4) {
      issues.push({ field: "subQuestions", message: "Add all four CQ parts." });
    }
  } else {
    if (!content.prompt?.trim()) {
      issues.push({ field: "prompt", message: form.kind === "MCQ" ? "Enter the MCQ question." : "Enter the short question." });
    }
    if (!isPositiveInteger(content.defaultMarks)) {
      issues.push({ field: "defaultMarks", message: "Enter a whole-number mark greater than zero." });
    }
    if (form.kind === "MCQ") {
      for (let index = 0; index < 4; index += 1) {
        if (!content.options?.[index]?.trim()) {
          issues.push({
            field: `option-${String.fromCharCode(65 + index)}`,
            message: `Enter option ${String.fromCharCode(65 + index)}.`,
          });
        }
      }
      const options = content.options ?? [];
      if (!content.correctAnswer?.trim() || !options.includes(content.correctAnswer)) {
        issues.push({ field: "correctAnswer", message: "Choose one of the four options as the answer." });
      }
    }
  }

  return issues;
}

function optionalText(value?: string): string | undefined {
  const cleaned = value?.trim();
  return cleaned || undefined;
}

function optionalImage(value?: string | null): string | undefined {
  return value?.trim() || undefined;
}

export function prepareQuestionBankPayload(
  form: QuestionFormValues,
  batchId: number,
  subject: string,
) {
  const source = form.content;
  let content: QuestionBankContent;

  if (form.kind === "CQ") {
    content = {
      stem: source.stem?.trim() ?? "",
      stemImageDataUrl: optionalImage(source.stemImageDataUrl),
      subQuestions: (source.subQuestions ?? []).map((part) => ({
        label: part.label,
        prompt: part.prompt.trim(),
        marks: part.marks,
        ...(optionalText(part.modelAnswer) ? { modelAnswer: optionalText(part.modelAnswer) } : {}),
      })),
    };
  } else if (form.kind === "MCQ") {
    content = {
      prompt: source.prompt?.trim() ?? "",
      imageDataUrl: optionalImage(source.imageDataUrl),
      options: (source.options ?? []).map((option) => option.trim()),
      correctAnswer: source.correctAnswer?.trim() ?? "",
      defaultMarks: source.defaultMarks,
    };
  } else {
    content = {
      prompt: source.prompt?.trim() ?? "",
      imageDataUrl: optionalImage(source.imageDataUrl),
      defaultMarks: source.defaultMarks,
      ...(optionalText(source.modelAnswer) ? { modelAnswer: optionalText(source.modelAnswer) } : {}),
    };
  }

  return {
    batchId,
    subject: subject.trim(),
    chapter: form.chapter.trim(),
    kind: form.kind,
    content,
  };
}
