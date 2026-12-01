import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowDown, ArrowUp, BookOpen, Check, FilePlus2, ImagePlus, Loader2, Pencil, Plus, Printer, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useBatches } from "@/hooks/use-finance";
import { useToast } from "@/hooks/use-toast";
import { type Batch } from "@/lib/schemas";
import { getQuestionMarks, getSelectedPaperMarks, type QuestionBankContent, type QuestionBankKind, type QuestionBankRecord } from "@shared/question-bank";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { QuestionPaperPrint } from "@/components/QuestionPaperPrint";
import { BijoyConversionAction } from "@/components/BijoyConversionAction";
import { extractQuestionFieldsFromOcr } from "@shared/question-bank-ocr";
import { prepareQuestionBankPayload, validateQuestionForm } from "@shared/question-bank-form";

type QuestionDraft = {
  batchId: number | null;
  subject: string;
  title: string;
  duration: string;
  targetMarks: number;
  questionIds: number[];
  includeAnswerKey: boolean;
};

type QuestionForm = {
  id?: number;
  kind: QuestionBankKind;
  chapter: string;
  content: QuestionBankContent;
};

const PART_LABELS = ["ক", "খ", "গ", "ঘ"] as const;
const EMPTY_DRAFT: QuestionDraft = {
  batchId: null,
  subject: "",
  title: "",
  duration: "",
  targetMarks: 100,
  questionIds: [],
  includeAnswerKey: false,
};

function makeEmptyForm(): QuestionForm {
  return {
    kind: "MCQ",
    chapter: "",
    content: {
      prompt: "",
      options: ["", "", "", ""],
      correctAnswer: "",
      defaultMarks: 1,
      modelAnswer: "",
      imageDataUrl: null,
      stemImageDataUrl: null,
      stem: "",
      subQuestions: PART_LABELS.map((label) => ({ label, prompt: "", marks: 1, modelAnswer: "" })),
    },
  };
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { credentials: "include" });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || "Unable to load data.");
  }
  return response.json();
}

async function imageToDataUrl(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Choose a JPEG, PNG, or WebP image.");
  }
  if (file.size > 12 * 1024 * 1024) throw new Error("Choose an image smaller than 12 MB.");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not process that image.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const dataUrl = canvas.toDataURL("image/jpeg", 0.76);
  if (dataUrl.length > 1_500_000) throw new Error("That image is still too large after compression. Try a smaller image.");
  return dataUrl;
}

function formFromQuestion(question: QuestionBankRecord): QuestionForm {
  return {
    id: question.id,
    kind: question.kind,
    chapter: question.chapter,
    content: {
      ...question.content,
      options: question.content.options ? [...question.content.options] : ["", "", "", ""],
      subQuestions: question.content.subQuestions?.map((part) => ({ ...part }))
        ?? PART_LABELS.map((label) => ({ label, prompt: "", marks: 1, modelAnswer: "" })),
    },
  };
}

function QuestionImageField({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: string | null;
  onChange: (value: string | null) => void;
}) {
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {value && <img src={value} alt="Question attachment preview" className="max-h-44 max-w-full rounded-md border object-contain" />}
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-muted">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
          {value ? "Replace image" : "Add image"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={busy}
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.currentTarget.value = "";
              if (!file) return;
              setBusy(true);
              try {
                onChange(await imageToDataUrl(file));
              } catch (error) {
                toast({
                  variant: "destructive",
                  title: "Image could not be added",
                  description: error instanceof Error ? error.message : "Choose another image.",
                });
              } finally {
                setBusy(false);
              }
            }}
          />
        </label>
        {value && <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>Remove image</Button>}
      </div>
      <p className="text-xs text-muted-foreground">Images are resized and compressed before they are saved.</p>
    </div>
  );
}

function QuestionEditor({
  form,
  batchId,
  subject,
  saving,
  onChange,
  onClose,
  onSave,
}: {
  form: QuestionForm;
  batchId: number;
  subject: string;
  saving: boolean;
  onChange: (next: QuestionForm) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  const content = form.content;
  const ocrInputRef = useRef<HTMLInputElement>(null);
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const dialogContentRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const changeContent = (update: Partial<QuestionBankContent>) => onChange({ ...form, content: { ...content, ...update } });
  const clearValidationError = (field: string) => {
    setValidationErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };
  const fieldError = (field: string) => validationErrors[field] && (
    <p id={`question-error-${field}`} role="alert" className="text-sm font-medium text-destructive">
      {validationErrors[field]}
    </p>
  );
  const validateAndSave = () => {
    const issues = validateQuestionForm(form, subject);
    if (issues.length) {
      setValidationErrors(Object.fromEntries(issues.map((issue) => [issue.field, issue.message])));
      requestAnimationFrame(() => {
        const firstInvalid = dialogContentRef.current?.querySelector<HTMLElement>(
          `[data-question-field="${issues[0].field}"]`,
        );
        firstInvalid?.scrollIntoView({ behavior: "smooth", block: "center" });
        firstInvalid?.focus({ preventScroll: true });
      });
      return;
    }
    setValidationErrors({});
    onSave();
  };

  const extractFromImage = async (file: File) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast({ variant: "destructive", title: "Unsupported image", description: "Choose a JPEG, PNG, or WebP question image." });
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      toast({ variant: "destructive", title: "Image is too large", description: "Choose an image smaller than 12 MB." });
      return;
    }

    setOcrBusy(true);
    setOcrProgress(0);
    let worker: Awaited<ReturnType<(typeof import("tesseract.js"))["createWorker"]>> | undefined;
    try {
      const tesseract = await import("tesseract.js");
      worker = await tesseract.createWorker(["ben", "eng"], undefined, {
        logger: (message) => {
          if (message.status === "recognizing text") setOcrProgress(Math.round(message.progress * 100));
        },
      });
      const result = await worker.recognize(file, { rotateAuto: true });
      if (!result.data.text.trim()) {
        throw new Error("No readable text was found. Try a clearer, well-lit image.");
      }
      onChange({
        ...form,
        content: extractQuestionFieldsFromOcr(form.kind, result.data.text, form.content),
      });
      toast({
        title: "Question text extracted",
        description: "Review and edit the fields below. Nothing has been saved yet.",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Could not extract question text",
        description: error instanceof Error ? error.message : "Try another image.",
      });
    } finally {
      if (worker) await worker.terminate().catch(() => undefined);
      setOcrBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent ref={dialogContentRef} className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader data-question-field="subject">
          <DialogTitle>{form.id ? "Edit Question" : "Add Question"} · {subject || "Choose a subject"}</DialogTitle>
          {fieldError("subject")}
        </DialogHeader>
        <div className="question-bank-bengali space-y-4">
          <div className="rounded-lg border border-dashed p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <Label>Extract from Question Image</Label>
                <p className="text-xs text-muted-foreground">
                  Reads Bengali and English text in your browser, then fills the editable fields below. Review before saving.
                </p>
              </div>
              <Button type="button" variant="outline" disabled={ocrBusy} onClick={() => ocrInputRef.current?.click()}>
                {ocrBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ImagePlus className="mr-2 h-4 w-4" />}
                {ocrBusy ? `Reading image${ocrProgress ? ` · ${ocrProgress}%` : "…"}` : "Choose question image"}
              </Button>
              <input
                ref={ocrInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={ocrBusy}
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  if (file) void extractFromImage(file);
                }}
              />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              OCR is best with clear printed pages; handwriting and complex equations may need correction. This image is only used for extraction.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Question type</Label>
              <Select value={form.kind} onValueChange={(kind: QuestionBankKind) => {
                setValidationErrors({});
                onChange({
                  ...form,
                  kind,
                  content: {
                    ...form.content,
                    defaultMarks: form.content.defaultMarks ?? 1,
                    subQuestions: form.content.subQuestions?.length === 4
                      ? form.content.subQuestions
                      : PART_LABELS.map((label) => ({ label, prompt: "", marks: 1, modelAnswer: "" })),
                    options: form.content.options?.length === 4 ? form.content.options : ["", "", "", ""],
                  },
                });
              }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="CQ">CQ · Creative</SelectItem>
                  <SelectItem value="SQ">SQ · Short</SelectItem>
                  <SelectItem value="MCQ">MCQ · Multiple choice</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Chapter</Label>
                <Input
                  data-question-field="chapter"
                  aria-invalid={!!validationErrors.chapter}
                  aria-describedby={validationErrors.chapter ? "question-error-chapter" : undefined}
                  value={form.chapter}
                  onChange={(event) => {
                    clearValidationError("chapter");
                    onChange({ ...form, chapter: event.target.value });
                  }}
                  placeholder="Chapter name or number"
                />
                {fieldError("chapter")}
            </div>
          </div>

          {form.kind === "CQ" ? (
            <>
              <div className="space-y-2">
                <Label>Creative stem / scenario</Label>
                <Textarea
                  className="question-bank-bengali"
                  data-question-field="stem"
                  aria-invalid={!!validationErrors.stem}
                  aria-describedby={validationErrors.stem ? "question-error-stem" : undefined}
                  rows={4}
                  value={content.stem ?? ""}
                  onChange={(event) => {
                    clearValidationError("stem");
                    changeContent({ stem: event.target.value });
                  }}
                />
                {fieldError("stem")}
                <BijoyConversionAction value={content.stem ?? ""} onChange={(stem) => changeContent({ stem })} />
              </div>
              <QuestionImageField label="Stem image (optional)" value={content.stemImageDataUrl} onChange={(stemImageDataUrl) => changeContent({ stemImageDataUrl })} />
              <div className="space-y-3" data-question-field="subQuestions">
                <Label>Sub-questions and marks</Label>
                {fieldError("subQuestions")}
                {(content.subQuestions ?? []).map((part, index) => (
                  <div key={part.label} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-[42px_1fr_85px]">
                    <div className="flex items-center justify-center font-bold">{part.label}</div>
                    <div className="space-y-2">
                      <Textarea
                        className="question-bank-bengali"
                        data-question-field={`subQuestion-${part.label}`}
                        aria-invalid={!!validationErrors[`subQuestion-${part.label}`]}
                        rows={2}
                        value={part.prompt}
                        placeholder={`${part.label} part`}
                        onChange={(event) => {
                        clearValidationError(`subQuestion-${part.label}`);
                        const subQuestions = [...(content.subQuestions ?? [])];
                        subQuestions[index] = { ...part, prompt: event.target.value };
                        changeContent({ subQuestions });
                      }} />
                      {fieldError(`subQuestion-${part.label}`)}
                      <BijoyConversionAction value={part.prompt} onChange={(prompt) => {
                        const subQuestions = [...(content.subQuestions ?? [])];
                        subQuestions[index] = { ...part, prompt };
                        changeContent({ subQuestions });
                      }} />
                      <Input className="question-bank-bengali" value={part.modelAnswer ?? ""} placeholder="Optional model answer" onChange={(event) => {
                        const subQuestions = [...(content.subQuestions ?? [])];
                        subQuestions[index] = { ...part, modelAnswer: event.target.value };
                        changeContent({ subQuestions });
                      }} />
                      <BijoyConversionAction value={part.modelAnswer ?? ""} onChange={(modelAnswer) => {
                        const subQuestions = [...(content.subQuestions ?? [])];
                        subQuestions[index] = { ...part, modelAnswer };
                        changeContent({ subQuestions });
                      }} />
                    </div>
                    <div className="space-y-1">
                      <Input
                        type="number"
                        min={1}
                        aria-label={`${part.label} marks`}
                        data-question-field={`subQuestionMarks-${part.label}`}
                        aria-invalid={!!validationErrors[`subQuestionMarks-${part.label}`]}
                        aria-describedby={validationErrors[`subQuestionMarks-${part.label}`] ? `question-error-subQuestionMarks-${part.label}` : undefined}
                        value={part.marks}
                        onChange={(event) => {
                          clearValidationError(`subQuestionMarks-${part.label}`);
                          const subQuestions = [...(content.subQuestions ?? [])];
                          subQuestions[index] = { ...part, marks: Number(event.target.value) };
                          changeContent({ subQuestions });
                        }}
                      />
                      {fieldError(`subQuestionMarks-${part.label}`)}
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <Label>{form.kind === "MCQ" ? "Question" : "Short question"}</Label>
                <Textarea
                  className="question-bank-bengali"
                  data-question-field="prompt"
                  aria-invalid={!!validationErrors.prompt}
                  aria-describedby={validationErrors.prompt ? "question-error-prompt" : undefined}
                  rows={3}
                  value={content.prompt ?? ""}
                  onChange={(event) => {
                    clearValidationError("prompt");
                    changeContent({ prompt: event.target.value });
                  }}
                />
                {fieldError("prompt")}
                <BijoyConversionAction value={content.prompt ?? ""} onChange={(prompt) => changeContent({ prompt })} />
              </div>
              <QuestionImageField label="Question image (optional)" value={content.imageDataUrl} onChange={(imageDataUrl) => changeContent({ imageDataUrl })} />
              {form.kind === "MCQ" ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {(content.options ?? ["", "", "", ""]).map((option, index) => (
                    <div className="space-y-2" key={index}>
                      <Label>Option {String.fromCharCode(65 + index)}</Label>
                      <Input className="question-bank-bengali" data-question-field={`option-${String.fromCharCode(65 + index)}`} aria-invalid={!!validationErrors[`option-${String.fromCharCode(65 + index)}`]} value={option} onChange={(event) => {
                        clearValidationError(`option-${String.fromCharCode(65 + index)}`);
                        const options = [...(content.options ?? ["", "", "", ""])];
                        options[index] = event.target.value;
                        changeContent({ options, ...(content.correctAnswer === option ? { correctAnswer: event.target.value } : {}) });
                      }} />
                      <BijoyConversionAction value={option} onChange={(convertedOption) => {
                        const options = [...(content.options ?? ["", "", "", ""])];
                        options[index] = convertedOption;
                        changeContent({
                          options,
                          ...(content.correctAnswer === option ? { correctAnswer: convertedOption } : {}),
                        });
                      }} />
                    </div>
                  ))}
                  <div className="space-y-2">
                    <Label>Correct option</Label>
                    <Select value={content.correctAnswer ?? ""} onValueChange={(correctAnswer) => {
                      clearValidationError("correctAnswer");
                      changeContent({ correctAnswer });
                    }}>
                      <SelectTrigger data-question-field="correctAnswer" aria-invalid={!!validationErrors.correctAnswer}><SelectValue placeholder="Choose answer" /></SelectTrigger>
                      <SelectContent>
                        {(content.options ?? []).map((option, index) => (
                          <SelectItem key={index} value={option || `__empty-${index}`} disabled={!option.trim()}>
                            {String.fromCharCode(65 + index)}{option ? ` · ${option}` : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {fieldError("correctAnswer")}
                  </div>
                  <div className="space-y-2">
                    <Label>Marks</Label>
                    <Input type="number" min={1} data-question-field="defaultMarks" aria-invalid={!!validationErrors.defaultMarks} value={content.defaultMarks ?? 1} onChange={(event) => {
                      clearValidationError("defaultMarks");
                      changeContent({ defaultMarks: Number(event.target.value) });
                    }} />
                    {fieldError("defaultMarks")}
                  </div>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Default marks</Label>
                    <Input type="number" min={1} data-question-field="defaultMarks" aria-invalid={!!validationErrors.defaultMarks} value={content.defaultMarks ?? 1} onChange={(event) => {
                      clearValidationError("defaultMarks");
                      changeContent({ defaultMarks: Number(event.target.value) });
                    }} />
                    {fieldError("defaultMarks")}
                  </div>
                  <div className="space-y-2">
                    <Label>Optional model answer / note</Label>
                    <Textarea className="question-bank-bengali" rows={2} value={content.modelAnswer ?? ""} onChange={(event) => changeContent({ modelAnswer: event.target.value })} />
                    <BijoyConversionAction value={content.modelAnswer ?? ""} onChange={(modelAnswer) => changeContent({ modelAnswer })} />
                  </div>
                </div>
              )}
            </>
          )}

          <div className="flex justify-end gap-2 border-t pt-4">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={validateAndSave} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {form.id ? "Save changes" : "Add to bank"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function QuestionBankBuilder() {
  const { data: batches, isLoading: loadingBatches } = useBatches();
  const { data: user } = useQuery<{ id: number }>({ queryKey: ["/api/user"] });
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<QuestionDraft>(EMPTY_DRAFT);
  const [draftReady, setDraftReady] = useState(false);
  const [selectedChapters, setSelectedChapters] = useState<string[]>([]);
  const [kindFilter, setKindFilter] = useState<QuestionBankKind | "all">("all");
  const [innerTab, setInnerTab] = useState<"bank" | "paper">("bank");
  const [questionDialog, setQuestionDialog] = useState<QuestionForm | null>(null);

  const draftStorageKey = user?.id ? `dcc-question-paper-draft-${user.id}` : null;
  useEffect(() => {
    if (!draftStorageKey) return;
    try {
      const saved = localStorage.getItem(draftStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<QuestionDraft>;
        setDraft({ ...EMPTY_DRAFT, ...parsed, questionIds: Array.isArray(parsed.questionIds) ? parsed.questionIds : [] });
      }
    } catch {
      localStorage.removeItem(draftStorageKey);
    }
    setDraftReady(true);
  }, [draftStorageKey]);
  useEffect(() => {
    if (draftStorageKey && draftReady) localStorage.setItem(draftStorageKey, JSON.stringify(draft));
  }, [draftStorageKey, draftReady, draft]);

  const subjectsQuery = useQuery<string[]>({
    queryKey: ["/api/question-bank/subjects", draft.batchId],
    enabled: !!draft.batchId,
    queryFn: () => fetchJson(`/api/question-bank/subjects?batchId=${draft.batchId}`),
  });
  const questionQuery = useQuery<QuestionBankRecord[]>({
    queryKey: ["/api/question-bank", draft.batchId, draft.subject],
    enabled: !!draft.batchId && !!draft.subject,
    queryFn: () => fetchJson(`/api/question-bank?batchId=${draft.batchId}&subject=${encodeURIComponent(draft.subject)}`),
  });
  const allQuestions = questionQuery.data ?? [];
  const chapters = useMemo(() => Array.from(new Set(allQuestions.map((question) => question.chapter))).sort((a, b) => a.localeCompare(b)), [allQuestions]);
  const visibleQuestions = useMemo(() => allQuestions.filter((question) =>
    (selectedChapters.length === 0 || selectedChapters.includes(question.chapter))
    && (kindFilter === "all" || question.kind === kindFilter)
  ), [allQuestions, selectedChapters, kindFilter]);
  const paperQuestions = useMemo(() => draft.questionIds
    .map((id) => allQuestions.find((question) => question.id === id))
    .filter((question): question is QuestionBankRecord => !!question), [allQuestions, draft.questionIds]);
  const paperMarks = getSelectedPaperMarks(paperQuestions);
  const selectedBatch = batches?.find((batch: Batch) => batch.id === draft.batchId);

  const saveMutation = useMutation({
    mutationFn: async (form: QuestionForm) => {
      if (!draft.batchId) throw new Error("Select a class before saving.");
      const data = prepareQuestionBankPayload(form, draft.batchId, draft.subject);
      const response = form.id
        ? await apiRequest("PATCH", `/api/question-bank/${form.id}`, data)
        : await apiRequest("POST", "/api/question-bank", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/question-bank"] });
      queryClient.invalidateQueries({ queryKey: ["/api/question-bank/subjects"] });
      setQuestionDialog(null);
      toast({ title: "Question saved to the bank." });
    },
    onError: (error: Error) => toast({ variant: "destructive", title: "Could not save question", description: error.message }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/question-bank/${id}`);
      return id;
    },
    onSuccess: (id) => {
      queryClient.invalidateQueries({ queryKey: ["/api/question-bank"] });
      setDraft((current) => ({ ...current, questionIds: current.questionIds.filter((questionId) => questionId !== id) }));
      toast({ title: "Question deleted." });
    },
    onError: (error: Error) => toast({ variant: "destructive", title: "Could not delete question", description: error.message }),
  });

  const changeBatch = (batchId: number | null) => {
    setDraft((current) => ({ ...current, batchId, subject: "", questionIds: [] }));
    setSelectedChapters([]);
  };
  const changeSubject = (subject: string) => {
    setDraft((current) => ({ ...current, subject, questionIds: [] }));
    setSelectedChapters([]);
  };
  const toggleQuestion = (id: number) => setDraft((current) => ({
    ...current,
    questionIds: current.questionIds.includes(id)
      ? current.questionIds.filter((questionId) => questionId !== id)
      : [...current.questionIds, id],
  }));
  const movePaperQuestion = (index: number, direction: -1 | 1) => {
    setDraft((current) => {
      const next = [...current.questionIds];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...current, questionIds: next };
    });
  };

  const beginAddQuestion = () => {
    const form = makeEmptyForm();
    if (selectedChapters.length === 1) form.chapter = selectedChapters[0];
    setQuestionDialog(form);
  };
  const printPaper = () => {
    if (!paperQuestions.length) {
      toast({ variant: "destructive", title: "Add questions to your paper first." });
      return;
    }
    window.print();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Question Bank & Paper Builder</h2>
          <p className="text-sm text-muted-foreground">Organize CQ, SQ, and MCQ questions by class, subject, and chapter.</p>
        </div>
        <div className="flex gap-2">
          <Button variant={innerTab === "bank" ? "default" : "outline"} onClick={() => setInnerTab("bank")}><BookOpen className="mr-2 h-4 w-4" />Question Bank</Button>
          <Button variant={innerTab === "paper" ? "default" : "outline"} onClick={() => setInnerTab("paper")}><FilePlus2 className="mr-2 h-4 w-4" />Paper Builder</Button>
        </div>
      </div>

      {draft.batchId === null ? (
        <section className="space-y-3">
          <h3 className="font-semibold">1. Choose a class</h3>
          {loadingBatches ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Loading classes…</div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(batches ?? []).map((batch) => (
                <button key={batch.id} type="button" onClick={() => changeBatch(batch.id)} className="rounded-xl border bg-card p-5 text-left transition hover:border-primary hover:shadow-sm">
                  <span className="text-xs uppercase tracking-wide text-muted-foreground">Class</span>
                  <span className="mt-1 block text-lg font-bold">{batch.name}</span>
                </button>
              ))}
            </div>
          )}
        </section>
      ) : !draft.subject ? (
        <section className="space-y-4">
          <Button variant="ghost" size="sm" onClick={() => changeBatch(null)}><ArrowLeft className="mr-2 h-4 w-4" />All classes</Button>
          <h3 className="font-semibold">2. Choose a subject · {selectedBatch?.name}</h3>
          {subjectsQuery.isLoading ? <p className="text-sm text-muted-foreground">Loading subjects…</p> : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(subjectsQuery.data ?? []).map((subject) => (
                <button key={subject} type="button" onClick={() => changeSubject(subject)} className="rounded-xl border bg-card p-5 text-left transition hover:border-primary hover:shadow-sm">
                  <span className="text-xs uppercase tracking-wide text-muted-foreground">Subject</span>
                  <span className="mt-1 block font-bold">{subject}</span>
                </button>
              ))}
              {!subjectsQuery.data?.length && (
                <Card className="sm:col-span-2">
                  <CardContent className="space-y-3 pt-6">
                    <p className="text-sm text-muted-foreground">No saved subject is listed for this class yet. Enter a subject to start its question bank.</p>
                    <SubjectStarter onStart={changeSubject} />
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </section>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Button variant="ghost" size="sm" onClick={() => changeSubject("")}><ArrowLeft className="mr-2 h-4 w-4" />Subjects</Button>
              <div className="ml-2 mt-1 text-sm text-muted-foreground">{selectedBatch?.name} <span className="mx-1">/</span> <strong className="text-foreground">{draft.subject}</strong></div>
            </div>
            <Button onClick={beginAddQuestion}><Plus className="mr-2 h-4 w-4" />Add question</Button>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-lg border p-3">
            <span className="mr-1 text-sm font-semibold">Chapters:</span>
            {chapters.length ? chapters.map((chapter) => (
              <label key={chapter} className="flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm">
                <Checkbox checked={selectedChapters.includes(chapter)} onCheckedChange={(checked) => setSelectedChapters((current) =>
                  checked ? [...current, chapter] : current.filter((entry) => entry !== chapter)
                )} />
                {chapter}
              </label>
            )) : <span className="text-sm text-muted-foreground">No chapters yet. The first question will create one.</span>}
            {selectedChapters.length > 0 && <Button variant="ghost" size="sm" onClick={() => setSelectedChapters([])}>Show all</Button>}
          </div>

          <div className="flex flex-wrap gap-2 border-b pb-3">
            {(["all", "CQ", "SQ", "MCQ"] as const).map((kind) => (
              <Button key={kind} size="sm" variant={kindFilter === kind ? "default" : "outline"} onClick={() => setKindFilter(kind)}>
                {kind === "all" ? "All types" : kind}
              </Button>
            ))}
          </div>

          {innerTab === "bank" ? (
            questionQuery.isLoading ? <p className="text-sm text-muted-foreground">Loading question bank…</p> : visibleQuestions.length ? (
              <div className="grid gap-3">
                {visibleQuestions.map((question) => (
                  <Card key={question.id}>
                    <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge>{question.kind}</Badge>
                          <Badge variant="outline">{question.chapter}</Badge>
                          <span className="text-xs text-muted-foreground">{getQuestionMarks(question)} marks</span>
                        </div>
                        <div className="question-bank-bengali space-y-2">
                        {question.kind === "CQ" ? (
                          <>
                            <p className="whitespace-pre-wrap font-medium">{question.content.stem}</p>
                            {question.content.stemImageDataUrl && <img src={question.content.stemImageDataUrl} alt="CQ stem" className="max-h-48 rounded border object-contain" />}
                            <ol className="space-y-1 pl-5 text-sm" type="a">
                              {(question.content.subQuestions ?? []).map((part) => <li key={part.label}>{part.prompt} <span className="text-muted-foreground">({part.marks})</span></li>)}
                            </ol>
                          </>
                        ) : (
                          <>
                            <p className="whitespace-pre-wrap font-medium">{question.content.prompt}</p>
                            {question.content.imageDataUrl && <img src={question.content.imageDataUrl} alt="Question" className="max-h-48 rounded border object-contain" />}
                            {question.kind === "MCQ" && <div className="grid gap-1 text-sm sm:grid-cols-2">{(question.content.options ?? []).map((option, index) => <p key={index}>{String.fromCharCode(65 + index)}. {option}</p>)}</div>}
                          </>
                        )}
                        </div>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <Button variant="outline" size="sm" onClick={() => toggleQuestion(question.id)}>
                          {draft.questionIds.includes(question.id) ? <Check className="mr-1 h-4 w-4" /> : <Plus className="mr-1 h-4 w-4" />}
                          {draft.questionIds.includes(question.id) ? "Added" : "Add to paper"}
                        </Button>
                        <Button variant="ghost" size="icon" aria-label="Edit question" onClick={() => setQuestionDialog(formFromQuestion(question))}><Pencil className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" aria-label="Delete question" disabled={deleteMutation.isPending} onClick={() => {
                          if (window.confirm("Delete this question from the bank?")) deleteMutation.mutate(question.id);
                        }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card><CardContent className="py-12 text-center">
                <p className="font-medium">No questions match these filters yet.</p>
                <p className="mt-1 text-sm text-muted-foreground">Add a CQ, SQ, or MCQ to start this chapter’s bank.</p>
                <Button className="mt-4" onClick={beginAddQuestion}><Plus className="mr-2 h-4 w-4" />Add first question</Button>
              </CardContent></Card>
            )
          ) : (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(300px,0.8fr)]">
              <Card>
                <CardHeader><CardTitle className="text-base">1. Select questions</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  {visibleQuestions.map((question) => (
                    <label key={question.id} className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 hover:bg-muted/40">
                      <Checkbox className="mt-1" checked={draft.questionIds.includes(question.id)} onCheckedChange={() => toggleQuestion(question.id)} />
                      <span className="min-w-0 flex-1">
                        <span className="mb-1 flex flex-wrap gap-2"><Badge>{question.kind}</Badge><Badge variant="outline">{question.chapter}</Badge></span>
                        <span className="block line-clamp-3 text-sm">{question.kind === "CQ" ? question.content.stem : question.content.prompt}</span>
                      </span>
                      <span className="whitespace-nowrap text-xs font-semibold">{getQuestionMarks(question)} marks</span>
                    </label>
                  ))}
                  {!visibleQuestions.length && <p className="py-6 text-sm text-muted-foreground">There are no matching questions to select.</p>}
                </CardContent>
              </Card>

              <Card className="no-print">
                <CardHeader><CardTitle className="text-base">2. Exam paper draft</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2"><Label>Exam title</Label><Input value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} placeholder="e.g. Chapter Test" /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Duration</Label><Input value={draft.duration} onChange={(event) => setDraft((current) => ({ ...current, duration: event.target.value }))} placeholder="e.g. 1 hour" /></div>
                    <div className="space-y-2"><Label>Target marks</Label><Input type="number" min={1} value={draft.targetMarks} onChange={(event) => setDraft((current) => ({ ...current, targetMarks: Math.max(1, Number(event.target.value) || 1) }))} /></div>
                  </div>
                  <div className="rounded-lg bg-muted p-3">
                    <div className="flex justify-between text-sm"><span>Selected marks</span><strong className={paperMarks > draft.targetMarks ? "text-destructive" : ""}>{paperMarks} / {draft.targetMarks}</strong></div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-background"><div className={`h-full ${paperMarks > draft.targetMarks ? "bg-destructive" : "bg-primary"}`} style={{ width: `${Math.min(100, draft.targetMarks > 0 ? paperMarks / draft.targetMarks * 100 : 0)}%` }} /></div>
                    {paperMarks > draft.targetMarks && <p className="mt-2 text-xs text-destructive">The selected marks exceed the target.</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <Checkbox id="question-paper-answer-key" checked={draft.includeAnswerKey} onCheckedChange={(checked) => setDraft((current) => ({ ...current, includeAnswerKey: checked === true }))} />
                    <Label htmlFor="question-paper-answer-key">Include answer key in print/PDF</Label>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm font-semibold">Order ({paperQuestions.length})</p>
                    {paperQuestions.map((question, index) => (
                      <div key={question.id} className="flex items-center gap-2 rounded-md border p-2">
                        <span className="w-6 text-xs text-muted-foreground">{index + 1}.</span>
                        <span className="min-w-0 flex-1 truncate text-sm">{question.kind} · {question.chapter} · {question.content.prompt || question.content.stem}</span>
                        <Button variant="ghost" size="icon" aria-label="Move question up" disabled={index === 0} onClick={() => movePaperQuestion(index, -1)}><ArrowUp className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" aria-label="Move question down" disabled={index === paperQuestions.length - 1} onClick={() => movePaperQuestion(index, 1)}><ArrowDown className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" aria-label="Remove from paper" onClick={() => toggleQuestion(question.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                      </div>
                    ))}
                  </div>
                  <Button className="w-full" onClick={printPaper} disabled={!paperQuestions.length}><Printer className="mr-2 h-4 w-4" />Print / Save as PDF</Button>
                  <p className="text-xs text-muted-foreground">Use “Save as PDF” in your browser’s print dialog. Your active draft is saved in this browser.</p>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}

      {questionDialog && draft.batchId && draft.subject && (
        <QuestionEditor
          form={questionDialog}
          batchId={draft.batchId}
          subject={draft.subject}
          saving={saveMutation.isPending}
          onChange={setQuestionDialog}
          onClose={() => setQuestionDialog(null)}
          onSave={() => saveMutation.mutate(questionDialog)}
        />
      )}
      {draft.batchId && draft.subject && (
        <QuestionPaperPrint
          title={draft.title}
          className={selectedBatch?.name ?? ""}
          subject={draft.subject}
          duration={draft.duration}
          targetMarks={draft.targetMarks}
          questions={paperQuestions}
          includeAnswerKey={draft.includeAnswerKey}
        />
      )}
    </div>
  );
}

function SubjectStarter({ onStart }: { onStart: (subject: string) => void }) {
  const [subject, setSubject] = useState("");
  return (
    <div className="flex gap-2">
      <Input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Subject name" />
      <Button disabled={!subject.trim()} onClick={() => onStart(subject.trim())}>Open</Button>
    </div>
  );
}
