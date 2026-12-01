import type { QuestionBankContent, QuestionBankKind } from "./question-bank.js";

const CQ_LABELS = ["ক", "খ", "গ", "ঘ"] as const;

function normalizeOcrText(text: string): string {
  return text.replace(/\r\n?/g, "\n").replace(/\u00a0/g, " ").trim();
}

function labelIndex(label: string): number {
  const normalized = label.toLowerCase();
  const bengaliIndex = CQ_LABELS.indexOf(normalized as typeof CQ_LABELS[number]);
  if (bengaliIndex >= 0) return bengaliIndex;
  return ["a", "b", "c", "d"].indexOf(normalized);
}

function extractCreativeQuestion(text: string, current: QuestionBankContent): QuestionBankContent {
  const lines = normalizeOcrText(text).split("\n");
  const subQuestions = (current.subQuestions ?? CQ_LABELS.map((label) => ({
    label,
    prompt: "",
    marks: 1,
    modelAnswer: "",
  }))).map((part, index) => ({ ...part, label: CQ_LABELS[index] }));
  const stemLines: string[] = [];
  let activePart = -1;
  let foundLabels = false;
  const marker = /^[ \t]*(?:\(([কখগঘa-d])\)|([কখগঘa-d])[ \t]*[).।:])[ \t]*(.*)$/i;

  for (const line of lines) {
    const match = line.match(marker);
    if (match) {
      const label = match[1] || match[2];
      const index = labelIndex(label);
      if (index >= 0) {
        activePart = index;
        foundLabels = true;
        if (match[3]) subQuestions[index].prompt = match[3].trim();
        continue;
      }
    }

    if (activePart >= 0) {
      subQuestions[activePart].prompt = [subQuestions[activePart].prompt, line.trim()]
        .filter(Boolean)
        .join("\n");
    } else {
      stemLines.push(line);
    }
  }

  return {
    ...current,
    stem: (foundLabels ? stemLines : lines).join("\n").trim(),
    subQuestions,
  };
}

function extractMcq(text: string, current: QuestionBankContent): QuestionBankContent {
  const lines = normalizeOcrText(text).split("\n");
  const options = [...(current.options ?? ["", "", "", ""])];
  while (options.length < 4) options.push("");
  const promptLines: string[] = [];
  let activeOption = -1;
  let foundOptions = false;
  const marker = /^[ \t]*(?:\(([A-Da-dকখগঘ])\)|([A-Da-dকখগঘ])[ \t]*[).ঃ:])[ \t]*(.*)$/;

  for (const line of lines) {
    const match = line.match(marker);
    if (match) {
      const label = match[1] || match[2];
      const index = labelIndex(label);
      if (index >= 0) {
        activeOption = index;
        foundOptions = true;
        options[index] = match[3].trim();
        continue;
      }
    }

    if (activeOption >= 0) {
      options[activeOption] = [options[activeOption], line.trim()].filter(Boolean).join("\n");
    } else {
      promptLines.push(line);
    }
  }

  const correctAnswer = options.includes(current.correctAnswer ?? "")
    ? current.correctAnswer
    : "";
  return {
    ...current,
    prompt: (foundOptions ? promptLines : lines).join("\n").trim(),
    options,
    correctAnswer,
  };
}

export function extractQuestionFieldsFromOcr(
  kind: QuestionBankKind,
  text: string,
  current: QuestionBankContent,
): QuestionBankContent {
  const normalized = normalizeOcrText(text);
  if (kind === "CQ") return extractCreativeQuestion(normalized, current);
  if (kind === "MCQ") return extractMcq(normalized, current);
  return { ...current, prompt: normalized };
}
