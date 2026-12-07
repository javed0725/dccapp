import { pgTable, text, serial, integer, timestamp, boolean, json, decimal, index, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { sql } from "drizzle-orm";
import { z } from "zod";
import type { QuestionBankContent, QuestionBankKind } from "./question-bank.js";
import { batchDetailsSchema } from "./admission.js";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("teacher"),
  teacherId: text("teacher_id").unique(),
  mobileNumber: text("mobile_number"),
  name: text("name"),
  subject: text("subject"),
  imageUrl: text("image_url"),
  isAuthority: boolean("is_authority").notNull().default(false),
});

export const batches = pgTable("batches", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  classCode: text("class_code").unique(),
});

export const admissionOptions = pgTable("admission_options", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  typeNameUnique: uniqueIndex("admission_options_type_name_unique").on(
    table.type,
    sql`lower(${table.name})`,
  ),
}));

export const subjectMasterList = pgTable("subject_master_list", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  batchId: integer("batch_id").references(() => batches.id),
  totalMarks: integer("total_marks").notNull().default(100),
  mcqEnabled: boolean("mcq_enabled").notNull().default(false),
  cqEnabled: boolean("cq_enabled").notNull().default(false),
  practicalEnabled: boolean("practical_enabled").notNull().default(false),
  mcqMax: integer("mcq_max").notNull().default(0),
  cqMax: integer("cq_max").notNull().default(0),
  practicalMax: integer("practical_max").notNull().default(0),
  allGroups: boolean("all_groups").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  nameScopeUnique: uniqueIndex("subject_master_list_name_scope_unique").on(
    sql`lower(${table.name})`,
    sql`coalesce(${table.batchId}, 0)`,
  ),
}));

export const students = pgTable("students", {
  id: serial("id").primaryKey(),
  studentCustomId: text("student_custom_id").unique(),
  name: text("name").notNull(),
  batchId: integer("batch_id").references(() => batches.id).notNull(),
  mobileNumber: text("mobile_number"),
  school: text("school"),
  shift: text("shift"),
  academicGroup: text("academic_group"),
  userId: integer("user_id").references(() => users.id),
  addedByUserId: integer("added_by_user_id").references(() => users.id),
  admissionDate: timestamp("admission_date").defaultNow(),
  isActive: boolean("is_active").notNull().default(true),
});

// Event history starts when this table is installed; never backfill from students.
export const admissionEvents = pgTable("dcc_admission_events", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").references(() => students.id, { onDelete: "set null" }),
  studentName: text("student_name").notNull(),
  studentCustomId: text("student_custom_id"),
  batchName: text("batch_name").notNull(),
  kind: text("kind").notNull(),
  admittedAt: timestamp("admitted_at", { withTimezone: true }).defaultNow().notNull(),
  admittedByName: text("admitted_by_name").notNull(),
  recordedByUserId: integer("recorded_by_user_id").references(() => users.id, { onDelete: "set null" }),
}, (table) => ({
  recentIndex: index("dcc_admission_events_recent_idx").on(table.admittedAt, table.id),
}));

export type AdmissionEvent = typeof admissionEvents.$inferSelect;

export const incomes = pgTable("incomes", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").references(() => students.id).notNull(),
  batchId: integer("batch_id").references(() => batches.id).notNull(),
  month: text("month").notNull(),
  amount: integer("amount").notNull(),
  date: timestamp("date").defaultNow().notNull(),
  recordedBy: integer("recorded_by").references(() => users.id),
  receivedByUserId: integer("received_by_user_id").references(() => users.id),
  status: text("status").notNull().default("Pending"),
  addedBy: text("added_by"),
});

export const expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  description: text("description").notNull(),
  amount: integer("amount").notNull(),
  month: text("month").notNull().default(""),
  date: timestamp("date").defaultNow().notNull(),
});

export const deposits = pgTable("deposits", {
  id: serial("id").primaryKey(),
  description: text("description").notNull(),
  amount: integer("amount").notNull(),
  month: text("month").notNull().default(""),
  date: timestamp("date").defaultNow().notNull(),
});

export const results = pgTable("results", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").references(() => students.id).notNull(),
  batchId: integer("batch_id").references(() => batches.id).notNull(),
  subject: text("subject").notNull(),
  examName: text("exam_name").notNull(),
  totalMarks: integer("total_marks").notNull(),
  obtainedMarks: integer("obtained_marks").notNull(),
  mcqMarks: integer("mcq_marks"),
  cqMarks: integer("cq_marks"),
  practicalMarks: integer("practical_marks"),
  isModelTest: boolean("is_model_test").notNull().default(false),
  modelTestGroupId: text("model_test_group_id"),
  date: timestamp("date").defaultNow().notNull(),
});

export const questionBankItems = pgTable("question_bank_items", {
  id: serial("id").primaryKey(),
  batchId: integer("batch_id").references(() => batches.id).notNull(),
  subject: text("subject").notNull(),
  chapter: text("chapter").notNull(),
  kind: text("kind").$type<QuestionBankKind>().notNull(),
  content: json("content").$type<QuestionBankContent>().notNull(),
  createdByUserId: integer("created_by_user_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  classSubjectChapterIndex: index("question_bank_class_subject_chapter_idx").on(
    table.batchId,
    table.subject,
    table.chapter,
  ),
}));

export const questionBankSubjects = pgTable("question_bank_subjects", {
  id: serial("id").primaryKey(),
  batchId: integer("batch_id").references(() => batches.id).notNull(),
  name: text("name").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  isVisible: boolean("is_visible").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  batchNameUnique: uniqueIndex("question_bank_subjects_batch_name_unique").on(
    table.batchId,
    sql`lower(${table.name})`,
  ),
  batchOrderIndex: index("question_bank_subjects_batch_order_idx").on(
    table.batchId,
    table.sortOrder,
  ),
}));

export const insertQuestionBankItemSchema = createInsertSchema(questionBankItems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export const insertQuestionBankSubjectSchema = createInsertSchema(questionBankSubjects).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type OmrSetCode = "ক" | "খ" | "গ" | "ঘ";
export type OmrAnswer = "A" | "B" | "C" | "D";
export type OmrAnswerKeys = Record<OmrSetCode, OmrAnswer[]>;
export type OmrResponseStatus = "valid" | "blank" | "multiple" | "ambiguous";
export type OmrResponse = {
  question: number;
  selected: OmrAnswer | null;
  status: OmrResponseStatus;
};

export const omrConfigs = pgTable("omr_configs", {
  id: serial("id").primaryKey(),
  batchId: integer("batch_id").references(() => batches.id).notNull(),
  examName: text("exam_name").notNull(),
  subject: text("subject").notNull(),
  questionCount: integer("question_count").notNull(),
  answerKeys: json("answer_keys").notNull().$type<OmrAnswerKeys>(),
  createdByUserId: integer("created_by_user_id").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  ownerExamUnique: uniqueIndex("omr_configs_owner_exam_unique").on(
    table.createdByUserId,
    table.batchId,
    table.examName,
    table.subject,
  ),
}));

export const omrScanResults = pgTable("omr_scan_results", {
  id: serial("id").primaryKey(),
  resultId: integer("result_id").references(() => results.id).notNull(),
  configId: integer("config_id").references(() => omrConfigs.id).notNull(),
  studentId: integer("student_id").references(() => students.id).notNull(),
  rollNumber: text("roll_number").notNull().default(""),
  setCode: text("set_code").notNull(),
  correctAnswers: integer("correct_answers").notNull(),
  wrongAnswers: integer("wrong_answers").notNull(),
  unattempted: integer("unattempted").notNull(),
  responses: json("responses").notNull().$type<OmrResponse[]>(),
  scannedByUserId: integer("scanned_by_user_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  configStudentUnique: uniqueIndex("omr_scan_config_student_unique").on(
    table.configId,
    table.studentId,
  ),
}));

export type ModelTestSubject = {
  name: string;
  totalMarks: number;
  subjectId?: number;
  mcqEnabled?: boolean;
  cqEnabled?: boolean;
  practicalEnabled?: boolean;
  mcqMax?: number;
  cqMax?: number;
  practicalMax?: number;
  academicGroup?: string | null;
  allGroups?: boolean;
  /** Selected class group for the draft, including drafts with only common subjects. */
  draftAcademicGroup?: string | null;
};

export const modelTestDrafts = pgTable("model_test_drafts", {
  id: serial("id").primaryKey(),
  groupId: text("group_id").notNull().unique(),
  examName: text("exam_name").notNull(),
  batchId: integer("batch_id").references(() => batches.id).notNull(),
  subjects: json("subjects").notNull().$type<ModelTestSubject[]>(),
  status: text("status").notNull().default("draft"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  message: text("message").notNull(),
  type: text("type").notNull(), // "admission" | "payment" | "result"
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const attendance = pgTable("attendance", {
  id: serial("id").primaryKey(),
  date: text("date").notNull(), // YYYY-MM-DD
  batchId: integer("batch_id").references(() => batches.id).notNull(),
  teacherId: integer("teacher_id").references(() => users.id),
  subject: text("subject").notNull().default(""),
  academicGroup: text("academic_group").notNull().default(""),
  shift: text("shift").notNull().default(""),
  absentStudentIds: integer("absent_student_ids").array().notNull().default([]),
  totalStudents: integer("total_students").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const collectionTracking = pgTable("collection_tracking", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull().unique(),
  runningCollection: integer("running_collection").notNull().default(0),
  lastResetAt: timestamp("last_reset_at").defaultNow(),
});

export const collectionClearEvents = pgTable("collection_clear_events", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  amount: integer("amount").notNull(),
  depositId: integer("deposit_id").notNull(),
  previousLastResetAt: timestamp("previous_last_reset_at"),
  clearedAt: timestamp("cleared_at").defaultNow().notNull(),
  undoneAt: timestamp("undone_at"),
});

// ZKTeco device punch log — one row per raw punch event received from the device.
// (deviceUserId, punchTime) forms the natural deduplication key.
export const zktecoLogs = pgTable("zkteco_logs", {
  id: serial("id").primaryKey(),
  deviceUserId: text("device_user_id").notNull(),   // user ID enrolled on the ZKTeco device
  deviceId: text("device_id").notNull().default(""), // device serial / identifier
  punchTime: timestamp("punch_time", { withTimezone: true }).notNull(), // normalised punch timestamp
  rawLog: json("raw_log").notNull(),                 // full original payload for auditing
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type ModelTestDraft = typeof modelTestDrafts.$inferSelect;
export type InsertModelTestDraft = typeof modelTestDrafts.$inferInsert;
export type Notification = typeof notifications.$inferSelect;
export type CollectionTracking = typeof collectionTracking.$inferSelect;
export type CollectionClearEvent = typeof collectionClearEvents.$inferSelect;
export type ZktecoLog = typeof zktecoLogs.$inferSelect;
export type InsertZktecoLog = typeof zktecoLogs.$inferInsert;

export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export const insertBatchSchema = batchDetailsSchema;
export const admissionOptionTypes = ["school", "group", "shift"] as const;
export const insertAdmissionOptionSchema = createInsertSchema(admissionOptions)
  .omit({ id: true, createdAt: true })
  .extend({
    type: z.enum(admissionOptionTypes),
    name: z.string().trim().min(1).max(100),
  });
export const insertStudentSchema = createInsertSchema(students).omit({ id: true, userId: true, addedByUserId: true, admissionDate: true }).extend({
  mobileNumber: z.string().optional().nullable(),
  school: z.string().optional().nullable(),
  studentCustomId: z.string().optional().nullable(),
});
export const insertIncomeSchema = createInsertSchema(incomes).omit({ 
  id: true, 
  date: true,
  recordedBy: true,
  status: true
});

export const insertExpenseSchema = createInsertSchema(expenses).omit({ 
  id: true, 
  date: true 
});

export const insertDepositSchema = createInsertSchema(deposits).omit({ 
  id: true, 
  date: true 
});

export const insertResultSchema = createInsertSchema(results).omit({ 
  id: true, 
  date: true 
});

export type User = typeof users.$inferSelect;
export type Batch = typeof batches.$inferSelect;
export type AdmissionOption = typeof admissionOptions.$inferSelect;
export type AdmissionOptionType = (typeof admissionOptionTypes)[number];
export type InsertAdmissionOption = z.infer<typeof insertAdmissionOptionSchema>;
export type SubjectMaster = typeof subjectMasterList.$inferSelect;
export type Student = typeof students.$inferSelect;
export type Income = typeof incomes.$inferSelect;
export type Expense = typeof expenses.$inferSelect;
export type Deposit = typeof deposits.$inferSelect;
export type Result = typeof results.$inferSelect;
export type QuestionBankItem = typeof questionBankItems.$inferSelect;
export type QuestionBankSubject = typeof questionBankSubjects.$inferSelect;
export type InsertQuestionBankItem = {
  batchId: number;
  subject: string;
  chapter: string;
  kind: QuestionBankKind;
  content: QuestionBankContent;
  createdByUserId?: number | null;
};
export type InsertQuestionBankSubject = typeof questionBankSubjects.$inferInsert;
export type Attendance = typeof attendance.$inferSelect;
export type InsertAttendance = typeof attendance.$inferInsert;

export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertBatch = z.infer<typeof insertBatchSchema>;
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type InsertIncome = z.infer<typeof insertIncomeSchema>;
export type InsertExpense = z.infer<typeof insertExpenseSchema>;
export type InsertDeposit = z.infer<typeof insertDepositSchema>;
export type InsertResult = z.infer<typeof insertResultSchema>;

// ── Class Routine ──────────────────────────────────────────────────────────────
export const classRoutines = pgTable("class_routines", {
  id: serial("id").primaryKey(),
  batchId: integer("batch_id").references(() => batches.id).notNull(),
  dayOfWeek: text("day_of_week").notNull(), // "Saturday" | "Sunday" | ... | "Friday"
  startTime: text("start_time").notNull().default(""), // "07:00 AM"
  endTime: text("end_time").notNull().default(""),     // "08:00 AM"
  subjectName: text("subject_name").notNull().default(""),
  isOffDay: boolean("is_off_day").notNull().default(false),
  // Optional: narrow this slot to a specific student shift / academic group
  shift: text("shift"),         // "Morning" | "Evening" | null (null = all shifts)
  academicGroup: text("academic_group"), // "Science" | "Commerce" | "Arts" | null (null = all groups)
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertClassRoutineSchema = createInsertSchema(classRoutines).omit({
  id: true,
  createdAt: true,
}).extend({
  batchId: z.coerce.number().min(1, "Select a class"),
  dayOfWeek: z.enum(["Saturday","Sunday","Monday","Tuesday","Wednesday","Thursday","Friday"]),
  startTime: z.string().default(""),
  endTime: z.string().default(""),
  subjectName: z.string().default(""),
  isOffDay: z.boolean().default(false),
  shift: z.string().nullable().optional(),
  academicGroup: z.string().nullable().optional(),
});

export type ClassRoutine = typeof classRoutines.$inferSelect;
export type InsertClassRoutine = z.infer<typeof insertClassRoutineSchema>;
