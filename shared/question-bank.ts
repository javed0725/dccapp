export type QuestionBankKind = "CQ" | "SQ" | "MCQ";

export type CreativeSubQuestion = {
  label: "ক" | "খ" | "গ" | "ঘ";
  prompt: string;
  marks: number;
  modelAnswer?: string;
};

export type QuestionBankContent = {
  prompt?: string;
  stem?: string;
  imageDataUrl?: string | null;
  stemImageDataUrl?: string | null;
  options?: string[];
  correctAnswer?: string;
  modelAnswer?: string;
  defaultMarks?: number;
  subQuestions?: CreativeSubQuestion[];
};

export type QuestionBankRecord = {
  id: number;
  batchId: number;
  subject: string;
  chapter: string;
  kind: QuestionBankKind;
  content: QuestionBankContent;
  createdByUserId: number | null;
  createdAt: Date;
  updatedAt: Date;
};

export function getQuestionMarks(question: Pick<QuestionBankRecord, "kind" | "content">): number {
  if (question.kind === "CQ") {
    return (question.content.subQuestions ?? []).reduce(
      (sum, part) => sum + (Number.isFinite(part.marks) ? part.marks : 0),
      0,
    );
  }
  return Number.isFinite(question.content.defaultMarks)
    ? Math.max(0, question.content.defaultMarks ?? 0)
    : 0;
}

export function getSelectedPaperMarks(questions: Array<Pick<QuestionBankRecord, "kind" | "content">>): number {
  return questions.reduce((sum, question) => sum + getQuestionMarks(question), 0);
}

export function isQuestionBankKind(value: unknown): value is QuestionBankKind {
  return value === "CQ" || value === "SQ" || value === "MCQ";
}
