import { db } from "./db.js";
import { 
  incomes, expenses, deposits, batches, admissionOptions, admissionEvents, subjectMasterList, students, users, results, questionBankItems, questionBankSubjects, modelTestDrafts, notifications, siteSettings,
  collectionTracking, collectionClearEvents, attendance, zktecoLogs, classRoutines,
  type Income, type InsertIncome, 
  type Expense, type InsertExpense,
  type Deposit, type InsertDeposit,
  type Batch, type InsertBatch,
  type AdmissionOption, type InsertAdmissionOption,
  type SubjectMaster,
  type Student, type InsertStudent,
  type User, type InsertUser,
  type Result, type InsertResult,
  type QuestionBankItem, type InsertQuestionBankItem,
  type QuestionBankSubject, type InsertQuestionBankSubject,
  type ModelTestDraft,
  type ModelTestSubject,
  type Notification,
  type AdmissionEvent,
  type CollectionTracking,
  type CollectionClearEvent,
  type Attendance, type InsertAttendance,
  type ZktecoLog, type InsertZktecoLog,
  type ClassRoutine, type InsertClassRoutine,
} from "../shared/schema.js";
import { eq, desc, asc, inArray, sql, and, gte, lte } from "drizzle-orm";
import { enrichPaymentNotifications } from "../shared/payment-notifications.js";
import { ADMISSION_FEE_MONTH, AdmissionInputError, nextAdmissionId } from "../shared/admission.js";

function removePassword<T extends User | null | undefined>(user: T) {
  if (!user) return user;
  const { password: _password, ...safeUser } = user;
  return safeUser;
}

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUsers(): Promise<User[]>;
  getAdmissionReceiptContactNumbers(): Promise<string[]>;
  createUser(user: InsertUser): Promise<User>;
  
  getBatches(): Promise<Batch[]>;
  createBatch(batch: InsertBatch): Promise<Batch>;
  updateBatch(id: number, batch: InsertBatch): Promise<Batch | undefined>;
  getNextAdmissionId(batchId: number): Promise<{ studentCustomId: string | null; classCode: string | null } | undefined>;
  deleteBatch(id: number): Promise<void>;
  getAdmissionOptions(): Promise<AdmissionOption[]>;
  createAdmissionOption(data: InsertAdmissionOption): Promise<AdmissionOption>;
  updateAdmissionOption(id: number, data: InsertAdmissionOption): Promise<AdmissionOption | undefined>;
  deleteAdmissionOption(id: number): Promise<void>;
  getSubjectMasterList(): Promise<SubjectMaster[]>;
  getSubjectMaster(id: number): Promise<SubjectMaster | undefined>;
  createSubjectMaster(data: Omit<SubjectMaster, "id" | "createdAt">): Promise<SubjectMaster>;
  updateSubjectMaster(id: number, data: Omit<SubjectMaster, "id" | "createdAt">): Promise<SubjectMaster | undefined>;
  deleteSubjectMaster(id: number): Promise<void>;
  getStudent(id: number): Promise<Student | undefined>;
  getStudents(): Promise<any[]>;
  createStudent(student: InsertStudent): Promise<Student>;
  admitStudent(data: InsertStudent, recordedByUserId: number, admittedByName: string, existingStudentId?: number, passwordHash?: string, options?: { autoGenerateId: boolean; admissionFee: number; admittedByUserId: number }): Promise<{ student: Student; event: AdmissionEvent }>;
  getAdmissionEvents(): Promise<AdmissionEvent[]>;
  deleteAdmissionEvent(id: number): Promise<boolean>;
  updateStudent(id: number, data: Partial<Student>): Promise<Student>;
  deleteStudent(id: number): Promise<void>;
  
  // Teacher Management
  getTeachers(): Promise<User[]>;
  updateUser(id: number, data: Partial<User>): Promise<User>;
  deleteUser(id: number): Promise<void>;
  
  getIncomes(): Promise<any[]>;
  getIncomesByStudentId(studentId: number): Promise<any[]>;
  getStudentByUserId(userId: number): Promise<Student | undefined>;
  createIncome(income: InsertIncome & { recordedBy?: number }): Promise<Income>;
  updateIncomeStatus(id: number, status: string): Promise<Income>;
  deleteIncome(id: number): Promise<void>;
  
  getExpenses(): Promise<Expense[]>;
  createExpense(expense: InsertExpense): Promise<Expense>;
  deleteExpense(id: number): Promise<void>;

  getDeposits(): Promise<Deposit[]>;
  createDeposit(deposit: InsertDeposit): Promise<Deposit>;
  deleteDeposit(id: number): Promise<void>;

  // Results Management
  getResults(): Promise<any[]>;
  getResultsByStudentId(studentId: number): Promise<any[]>;
  getModelTestResults(groupId: string, studentId: number | null): Promise<any[]>;
  createResult(result: InsertResult): Promise<Result>;
  updateResult(id: number, data: Partial<{ examName: string; subject: string; obtainedMarks: number; totalMarks: number }>): Promise<Result>;
  deleteResult(id: number): Promise<void>;
  deleteResultsByGroupIdAndSubject(groupId: string, subject: string): Promise<void>;
  deleteResultsByExam(batchId: number, examName: string, subject?: string): Promise<number>;

  // Question Bank
  getQuestionBankSubjects(batchId: number): Promise<QuestionBankSubject[]>;
  getQuestionBankSubject(id: number): Promise<QuestionBankSubject | undefined>;
  createQuestionBankSubject(data: Pick<InsertQuestionBankSubject, "batchId" | "name" | "sortOrder" | "isVisible">): Promise<QuestionBankSubject>;
  updateQuestionBankSubject(id: number, data: Partial<Pick<InsertQuestionBankSubject, "name" | "isVisible">>): Promise<QuestionBankSubject | undefined>;
  deleteQuestionBankSubject(id: number): Promise<void>;
  countQuestionBankItemsForSubject(batchId: number, subject: string): Promise<number>;
  reorderQuestionBankSubjects(batchId: number, orderedIds: number[]): Promise<boolean>;
  getQuestionBankItems(filter?: { batchId?: number; subject?: string }): Promise<QuestionBankItem[]>;
  createQuestionBankItem(data: InsertQuestionBankItem): Promise<QuestionBankItem>;
  updateQuestionBankItem(id: number, data: Omit<InsertQuestionBankItem, "createdByUserId">): Promise<QuestionBankItem | undefined>;
  deleteQuestionBankItem(id: number): Promise<void>;

  // Attendance
  upsertAttendance(data: { date: string; batchId: number; teacherId: number | null; subject?: string; academicGroup?: string; shift?: string; absentStudentIds: number[]; totalStudents: number; }): Promise<Attendance>;
  getAttendanceByKey(filter: { batchId: number; date: string; subject?: string; academicGroup?: string; shift?: string; }): Promise<Attendance | undefined>;
  getAttendanceHistory(filter?: { batchId?: number; subject?: string; academicGroup?: string; shift?: string; teacherId?: number }): Promise<Attendance[]>;
  getAttendanceById(id: number): Promise<Attendance | undefined>;
  deleteAttendance(id: number): Promise<void>;
  getAttendanceSummary(filter?: { subject?: string; academicGroup?: string; shift?: string }): Promise<Array<{ batchId: number; batchName: string; totalSessions: number; averageAttendance: number; lastDate: string | null }>>;

  // Model Test Drafts
  getModelTestDrafts(): Promise<any[]>;
  getModelTestDraftByGroupId(groupId: string): Promise<ModelTestDraft | undefined>;
  createModelTestDraft(data: { groupId: string; examName: string; batchId: number; subjects: ModelTestSubject[] }): Promise<ModelTestDraft>;
  updateModelTestDraft(groupId: string, data: { examName: string; subjects: ModelTestSubject[]; status?: string }): Promise<ModelTestDraft | undefined>;
  publishModelTestDraft(groupId: string): Promise<ModelTestDraft>;
  deleteModelTestDraft(groupId: string): Promise<void>;
  getPublishedModelTestGroupIds(): Promise<string[]>;

  // Notifications
  getNotifications(): Promise<Notification[]>;
  deleteNotification(id: number): Promise<boolean>;
  createNotification(message: string, type: string): Promise<Notification>;
  markAllNotificationsRead(): Promise<void>;
  getUnreadNotificationCount(): Promise<number>;

  // Site Settings
  getAllSettings(): Promise<Record<string, string>>;
  getSetting(key: string): Promise<string | undefined>;
  setSetting(key: string, value: string): Promise<void>;

  // Collection Tracking
  getCollectionByUserId(userId: number): Promise<CollectionTracking | undefined>;
  getAllCollections(): Promise<(CollectionTracking & { user: Omit<User, "password">; undoAvailable: boolean })[]>;
  addToCollection(userId: number, amount: number): Promise<CollectionTracking>;
  clearCollection(userId: number, month: string): Promise<{
    collection: CollectionTracking;
    deposit: Deposit;
    event: CollectionClearEvent;
  }>;
  undoCollectionClear(userId: number): Promise<{
    collection: CollectionTracking;
    restoredAmount: number;
  }>;

  // ZKTeco Logs
  syncZktecoLogs(logs: InsertZktecoLog[]): Promise<{ inserted: number; duplicates: number }>;
  getZktecoLogs(filter?: { fromDate?: Date; toDate?: Date; limit?: number }): Promise<ZktecoLog[]>;

  // Class Routines
  getClassRoutines(batchId?: number, shift?: string, academicGroup?: string): Promise<ClassRoutine[]>;
  createClassRoutine(data: InsertClassRoutine): Promise<ClassRoutine>;
  updateClassRoutine(id: number, data: Partial<InsertClassRoutine>): Promise<ClassRoutine>;
  deleteClassRoutine(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getBatches(): Promise<Batch[]> {
    return await db.select().from(batches).orderBy(asc(batches.id));
  }

  async createBatch(insertBatch: InsertBatch): Promise<Batch> {
    const [batch] = await db.insert(batches).values(insertBatch).returning();
    return batch;
  }

  async updateBatch(id: number, data: InsertBatch): Promise<Batch | undefined> {
    const [batch] = await db.update(batches).set(data).where(eq(batches.id, id)).returning();
    return batch;
  }

  async getNextAdmissionId(batchId: number) {
    const [batch] = await db.select().from(batches).where(eq(batches.id, batchId));
    if (!batch) return undefined;
    const ids = await db.select({ value: students.studentCustomId }).from(students);
    const accounts = await db.select({ value: users.username }).from(users);
    return { classCode: batch.classCode, studentCustomId: nextAdmissionId(batch.classCode, [...ids, ...accounts].map((row) => row.value)) };
  }

  async getAdmissionOptions(): Promise<AdmissionOption[]> {
    return db.select().from(admissionOptions).orderBy(asc(admissionOptions.type), asc(admissionOptions.name));
  }

  async createAdmissionOption(data: InsertAdmissionOption): Promise<AdmissionOption> {
    const [option] = await db.insert(admissionOptions).values(data).returning();
    return option;
  }

  async updateAdmissionOption(id: number, data: InsertAdmissionOption): Promise<AdmissionOption | undefined> {
    const [option] = await db.update(admissionOptions).set(data)
      .where(eq(admissionOptions.id, id))
      .returning();
    return option;
  }

  async deleteAdmissionOption(id: number): Promise<void> {
    await db.delete(admissionOptions).where(eq(admissionOptions.id, id));
  }

  async getStudent(id: number): Promise<Student | undefined> {
    const [student] = await db.select().from(students).where(eq(students.id, id));
    return student;
  }

  async getStudents(): Promise<any[]> {
    const allStudents = await db.select().from(students).orderBy(asc(students.id));
    const allBatches = await db.select().from(batches).orderBy(asc(batches.id));
    const allUsers = await db.select().from(users);
    console.log(`[STORAGE LOG] Students in DB: ${allStudents.length}`);
    return allStudents.map(student => ({
      ...student,
      batch: allBatches.find(b => b.id === student.batchId),
      addedByUser: student.addedByUserId ? removePassword(allUsers.find(u => u.id === student.addedByUserId)) : null,
    }));
  }

  async createStudent(insertStudent: InsertStudent): Promise<Student> {
    const [student] = await db.insert(students).values(insertStudent).returning();
    return student;
  }

  async admitStudent(data: InsertStudent, recordedByUserId: number, admittedByName: string, existingStudentId?: number, passwordHash?: string, options?: { autoGenerateId: boolean; admissionFee: number; admittedByUserId: number }) {
    return db.transaction(async (tx) => {
      // Serialize automatic allocations and batch edits for this batch.
      const [batch] = await tx.select().from(batches).where(eq(batches.id, data.batchId)).for("update");
      if (!batch) throw new AdmissionInputError("Class / batch not found");
      let registration = data.studentCustomId;
      if (!existingStudentId && options?.autoGenerateId) {
        if (!batch.classCode) throw new AdmissionInputError("Set this batch's 4-digit class code in Manage Data, or enter a registration ID manually.");
        const ids = await tx.select({ value: students.studentCustomId }).from(students);
        const accounts = await tx.select({ value: users.username }).from(users);
        registration = nextAdmissionId(batch.classCode, [...ids, ...accounts].map((row) => row.value));
        if (!registration) throw new AdmissionInputError("All 99 registration serials for this class code have been used. Choose a new class code or enter a unique ID manually.");
      }
      let student: Student;
      if (existingStudentId) {
        const [existing] = await tx.select().from(students).where(eq(students.id, existingStudentId)).for("update");
        if (!existing) throw new Error("Student not found");
        // Re-admission changes the class/profile but never the original identity.
        const { studentCustomId: _ignoredId, ...profile } = data;
        [student] = await tx.update(students).set({ ...profile, isActive: true })
          .where(eq(students.id, existingStudentId)).returning();
      } else {
        [student] = await tx.insert(students).values({ ...data, studentCustomId: registration, addedByUserId: recordedByUserId }).returning();
        if (student.studentCustomId) {
          if (!passwordHash) throw new Error("Student account password was not prepared");
          const [account] = await tx.insert(users).values({
            username: student.studentCustomId, password: passwordHash, role: "student",
          }).returning();
          [student] = await tx.update(students).set({ userId: account.id }).where(eq(students.id, student.id)).returning();
        }
      }
      const [event] = await tx.insert(admissionEvents).values({
        studentId: student.id, studentName: student.name, studentCustomId: student.studentCustomId,
        batchName: batch.name, kind: existingStudentId ? "readmission" : "admission",
        admittedByName, recordedByUserId,
      }).returning();
      const fee = options?.admissionFee ?? 0;
      if (fee > 0 && options) {
        // Same transaction as the student, login and event: never partially charge.
        await tx.insert(incomes).values({
          studentId: student.id, batchId: student.batchId, month: ADMISSION_FEE_MONTH,
          amount: fee, recordedBy: recordedByUserId, receivedByUserId: options.admittedByUserId,
          addedBy: admittedByName, status: "Pending",
        });
        await tx.insert(collectionTracking).values({ userId: options.admittedByUserId, runningCollection: fee })
          .onConflictDoUpdate({ target: collectionTracking.userId,
            set: { runningCollection: sql`${collectionTracking.runningCollection} + ${fee}` } });
      }
      await tx.insert(notifications).values({
        type: "admission",
        message: `${existingStudentId ? "Student" : "New student"} ${student.name} ${existingStudentId ? "re-admitted" : "admitted"} to ${batch.name}. Admitted by: ${admittedByName}.${fee > 0 ? ` Admission fee: ৳${fee}. Collected by: ${admittedByName}.` : ""}`,
      });
      return { student, event };
    });
  }

  async getAdmissionEvents(): Promise<AdmissionEvent[]> {
    return db.select().from(admissionEvents).orderBy(desc(admissionEvents.admittedAt), desc(admissionEvents.id));
  }

  async deleteAdmissionEvent(id: number): Promise<boolean> {
    const deleted = await db.delete(admissionEvents).where(eq(admissionEvents.id, id)).returning({ id: admissionEvents.id });
    return deleted.length > 0;
  }

  async updateStudent(id: number, data: Partial<Student>): Promise<Student> {
    const [oldStudent] = await db.select().from(students).where(eq(students.id, id));
    const [student] = await db.update(students).set(data).where(eq(students.id, id)).returning();
    
    if (data.studentCustomId && oldStudent && oldStudent.userId) {
      await db.update(users).set({ username: data.studentCustomId }).where(eq(users.id, oldStudent.userId));
    }
    
    if (!student) throw new Error("Student not found");
    return student;
  }

  async deleteStudent(id: number): Promise<void> {
    await db.delete(students).where(eq(students.id, id));
  }

  async deleteBatch(id: number): Promise<void> {
    await db.delete(batches).where(eq(batches.id, id));
  }

  async getSubjectMasterList(): Promise<SubjectMaster[]> {
    return db.select().from(subjectMasterList).orderBy(asc(subjectMasterList.name));
  }

  async getSubjectMaster(id: number): Promise<SubjectMaster | undefined> {
    const [subject] = await db.select().from(subjectMasterList).where(eq(subjectMasterList.id, id));
    return subject;
  }

  async createSubjectMaster(data: Omit<SubjectMaster, "id" | "createdAt">): Promise<SubjectMaster> {
    const [subject] = await db.insert(subjectMasterList).values(data).returning();
    return subject;
  }

  async updateSubjectMaster(
    id: number,
    data: Omit<SubjectMaster, "id" | "createdAt">,
  ): Promise<SubjectMaster | undefined> {
    const [subject] = await db.update(subjectMasterList)
      .set(data)
      .where(eq(subjectMasterList.id, id))
      .returning();
    return subject;
  }

  async deleteSubjectMaster(id: number): Promise<void> {
    await db.delete(subjectMasterList).where(eq(subjectMasterList.id, id));
  }

  async getUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async getAdmissionReceiptContactNumbers(): Promise<string[]> {
    const accounts = await db.select({ mobileNumber: users.mobileNumber })
      .from(users)
      .where(inArray(users.role, ["admin", "teacher"]))
      .orderBy(asc(users.id));
    return Array.from(new Set(
      accounts
        .map(({ mobileNumber }) => mobileNumber?.trim())
        .filter((mobileNumber): mobileNumber is string => Boolean(mobileNumber)),
    ));
  }

  async getTeachers(): Promise<User[]> {
    return await db.select().from(users).where(eq(users.role, "teacher")).orderBy(asc(users.id));
  }

  async createTeacher(teacherId: string, username: string, password: string, mobileNumber?: string, name?: string, subject?: string): Promise<User> {
    const [user] = await db.insert(users).values({
      username,
      password,
      role: "teacher",
      teacherId,
      mobileNumber: mobileNumber ?? null,
      name: name ?? null,
      subject: subject ?? null,
    }).returning();
    return user;
  }

  async updateUser(id: number, data: Partial<User>): Promise<User> {
    const [user] = await db.update(users).set(data).where(eq(users.id, id)).returning();
    if (!user) throw new Error("User not found");
    return user;
  }

  async deleteUser(id: number): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  async findIncomeByStudentAndMonth(studentId: number, month: string): Promise<Income | undefined> {
    const { and } = await import("drizzle-orm");
    const [existing] = await db.select().from(incomes).where(
      and(eq(incomes.studentId, studentId), eq(incomes.month, month))
    );
    return existing;
  }

  async getIncomes(): Promise<any[]> {
    const allIncomes = await db.select().from(incomes).orderBy(desc(incomes.date));
    const allStudents = await this.getStudents();
    const allBatches = await this.getBatches();
    const allUsers = await db.select().from(users);

    return allIncomes.map(income => ({
        ...income,
        student: allStudents.find(s => s.id === income.studentId),
        batch: allBatches.find(b => b.id === income.batchId),
        recorder: removePassword(allUsers.find(u => u.id === income.recordedBy)),
        receiver: removePassword(allUsers.find(u => u.id === (income.receivedByUserId ?? income.recordedBy))),
        status: income.status,
        addedBy: income.addedBy
    }));
  }

  async getIncomesByStudentId(studentId: number): Promise<any[]> {
    const studentIncomes = await db.select().from(incomes).where(eq(incomes.studentId, studentId)).orderBy(desc(incomes.date));
    const [student] = await db.select().from(students).where(eq(students.id, studentId));
    const allBatches = await db.select().from(batches);

    return studentIncomes.map(income => ({
      ...income,
      student,
      batch: allBatches.find(b => b.id === income.batchId),
      status: income.status || "Received"
    }));
  }

  async getStudentByUserId(userId: number): Promise<Student | undefined> {
    const [student] = await db.select().from(students).where(eq(students.userId, userId));
    return student;
  }

  async createIncome(insertIncome: InsertIncome & { recordedBy?: number, addedBy?: string }): Promise<Income> {
    return db.transaction(async (tx) => {
      const collectorId = insertIncome.receivedByUserId ?? insertIncome.recordedBy;
      if (collectorId) {
        await tx.insert(collectionTracking)
          .values({
            userId: collectorId,
            runningCollection: insertIncome.amount,
            lastResetAt: null,
          })
          .onConflictDoUpdate({
            target: collectionTracking.userId,
            set: {
              runningCollection: sql`${collectionTracking.runningCollection} + ${insertIncome.amount}`,
            },
          });
      }

      const [income] = await tx.insert(incomes).values({
        ...insertIncome,
        status: "Pending",
      }).returning();
      return income;
    });
  }

  async deleteIncome(id: number): Promise<void> {
    await db.transaction(async (tx) => {
      const [income] = await tx.select().from(incomes).where(eq(incomes.id, id)).for("update");
      if (!income) return;

      const collectorId = income.receivedByUserId ?? income.recordedBy;
      if (collectorId && income.amount) {
        const [existing] = await tx.select().from(collectionTracking)
          .where(eq(collectionTracking.userId, collectorId))
          .for("update");
        const isInPendingPeriod = existing
          && (!existing.lastResetAt || income.date >= existing.lastResetAt);
        if (existing && isInPendingPeriod) {
          const newTotal = Math.max(0, Number(existing.runningCollection) - Number(income.amount));
          await tx.update(collectionTracking)
            .set({ runningCollection: newTotal })
            .where(eq(collectionTracking.userId, collectorId));
        }
      }

      await tx.delete(incomes).where(eq(incomes.id, id));
    });
  }

  async updateIncomeStatus(id: number, status: string): Promise<Income> {
    const [income] = await db.update(incomes).set({ status }).where(eq(incomes.id, id)).returning();
    if (!income) throw new Error("Payment not found");
    return income;
  }

  async getExpenses(): Promise<Expense[]> {
    return await db.select().from(expenses).orderBy(desc(expenses.date));
  }

  async createExpense(insertExpense: InsertExpense): Promise<Expense> {
    const [expense] = await db.insert(expenses).values(insertExpense).returning();
    return expense;
  }

  async deleteExpense(id: number): Promise<void> {
    await db.delete(expenses).where(eq(expenses.id, id));
  }

  async getDeposits(): Promise<Deposit[]> {
    return await db.select().from(deposits).orderBy(desc(deposits.date));
  }

  async createDeposit(insertDeposit: InsertDeposit): Promise<Deposit> {
    const [deposit] = await db.insert(deposits).values(insertDeposit).returning();
    return deposit;
  }

  async deleteDeposit(id: number): Promise<void> {
    await db.delete(deposits).where(eq(deposits.id, id));
  }

  async getResults(): Promise<any[]> {
    const allResults = await db.select().from(results).orderBy(desc(results.date));
    const allStudents = await this.getStudents();
    const allBatches = await this.getBatches();

    return allResults.map(res => ({
      ...res,
      student: allStudents.find(s => s.id === res.studentId),
      batch: allBatches.find(b => b.id === res.batchId)
    }));
  }

  async getResultsByStudentId(studentId: number): Promise<any[]> {
    const studentResults = await db.select().from(results).where(eq(results.studentId, studentId)).orderBy(desc(results.date));
    const allBatches = await this.getBatches();

    return studentResults.map(res => ({
      ...res,
      batch: allBatches.find(b => b.id === res.batchId)
    }));
  }

  async getModelTestResults(groupId: string, studentId: number | null): Promise<any[]> {
    const allStudents = await this.getStudents();
    const allBatches = await this.getBatches();
    const groupResults = await db.select().from(results).where(eq(results.modelTestGroupId, groupId));
    return groupResults
      .filter(r => studentId === null || r.studentId === studentId)
      .map(res => ({
        ...res,
        studentName: allStudents.find(s => s.id === res.studentId)?.name || '',
        batchName: allBatches.find(b => b.id === res.batchId)?.name || '',
      }));
  }

  async createResult(insertResult: InsertResult): Promise<Result> {
    const [result] = await db.insert(results).values(insertResult).returning();
    return result;
  }

  async updateResult(id: number, data: Partial<{ examName: string; subject: string; obtainedMarks: number; totalMarks: number }>): Promise<Result> {
    const [updated] = await db.update(results).set(data).where(eq(results.id, id)).returning();
    return updated;
  }

  async deleteResult(id: number): Promise<void> {
    await db.delete(results).where(eq(results.id, id));
  }

  async deleteResultsByGroupIdAndSubject(groupId: string, subject: string): Promise<void> {
    const { and } = await import("drizzle-orm");
    await db.delete(results).where(
      and(eq(results.modelTestGroupId, groupId), eq(results.subject, subject))
    );
  }

  async deleteResultsByExam(batchId: number, examName: string, subject?: string): Promise<number> {
    const { and } = await import("drizzle-orm");
    const conditions = [eq(results.batchId, batchId), eq(results.examName, examName)];
    if (subject) conditions.push(eq(results.subject, subject));
    const deleted = await db.delete(results).where(and(...conditions)).returning({ id: results.id });
    return deleted.length;
  }

  async getQuestionBankItems(filter: { batchId?: number; subject?: string } = {}): Promise<QuestionBankItem[]> {
    const conditions = [];
    if (filter.batchId !== undefined) conditions.push(eq(questionBankItems.batchId, filter.batchId));
    if (filter.subject) conditions.push(eq(questionBankItems.subject, filter.subject));
    return db.select().from(questionBankItems)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(asc(questionBankItems.chapter), desc(questionBankItems.createdAt));
  }

  async getQuestionBankSubjects(batchId: number): Promise<QuestionBankSubject[]> {
    return db.select().from(questionBankSubjects)
      .where(eq(questionBankSubjects.batchId, batchId))
      .orderBy(asc(questionBankSubjects.sortOrder), asc(questionBankSubjects.name));
  }

  async getQuestionBankSubject(id: number): Promise<QuestionBankSubject | undefined> {
    const [subject] = await db.select().from(questionBankSubjects)
      .where(eq(questionBankSubjects.id, id));
    return subject;
  }

  async createQuestionBankSubject(
    data: Pick<InsertQuestionBankSubject, "batchId" | "name" | "sortOrder" | "isVisible">,
  ): Promise<QuestionBankSubject> {
    const [subject] = await db.insert(questionBankSubjects).values(data).returning();
    return subject;
  }

  async updateQuestionBankSubject(
    id: number,
    data: Partial<Pick<InsertQuestionBankSubject, "name" | "isVisible">>,
  ): Promise<QuestionBankSubject | undefined> {
    return db.transaction(async (transaction) => {
      const [current] = await transaction.select().from(questionBankSubjects)
        .where(eq(questionBankSubjects.id, id));
      if (!current) return undefined;

      const [subject] = await transaction.update(questionBankSubjects)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(questionBankSubjects.id, id))
        .returning();

      if (data.name && data.name !== current.name) {
        await transaction.update(questionBankItems)
          .set({ subject: data.name, updatedAt: new Date() })
          .where(and(
            eq(questionBankItems.batchId, current.batchId),
            sql`lower(trim(${questionBankItems.subject})) = lower(trim(${current.name}))`,
          ));
      }
      return subject;
    });
  }

  async deleteQuestionBankSubject(id: number): Promise<void> {
    await db.delete(questionBankSubjects).where(eq(questionBankSubjects.id, id));
  }

  async countQuestionBankItemsForSubject(batchId: number, subject: string): Promise<number> {
    const [result] = await db.select({
      count: sql<number>`count(*)::int`,
    }).from(questionBankItems).where(and(
      eq(questionBankItems.batchId, batchId),
      sql`lower(trim(${questionBankItems.subject})) = lower(trim(${subject}))`,
    ));
    return result?.count ?? 0;
  }

  async reorderQuestionBankSubjects(batchId: number, orderedIds: number[]): Promise<boolean> {
    return db.transaction(async (transaction) => {
      const current = await transaction.select({ id: questionBankSubjects.id })
        .from(questionBankSubjects)
        .where(eq(questionBankSubjects.batchId, batchId));
      const currentIds = new Set(current.map((subject) => subject.id));
      if (current.length !== orderedIds.length || orderedIds.some((id) => !currentIds.has(id))) {
        return false;
      }

      for (let sortOrder = 0; sortOrder < orderedIds.length; sortOrder++) {
        const id = orderedIds[sortOrder];
        await transaction.update(questionBankSubjects)
          .set({ sortOrder, updatedAt: new Date() })
          .where(and(
            eq(questionBankSubjects.id, id),
            eq(questionBankSubjects.batchId, batchId),
          ));
      }
      return true;
    });
  }

  async createQuestionBankItem(data: InsertQuestionBankItem): Promise<QuestionBankItem> {
    const [item] = await db.insert(questionBankItems).values(data).returning();
    return item;
  }

  async updateQuestionBankItem(
    id: number,
    data: Omit<InsertQuestionBankItem, "createdByUserId">,
  ): Promise<QuestionBankItem | undefined> {
    const [item] = await db.update(questionBankItems)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(questionBankItems.id, id))
      .returning();
    return item;
  }

  async deleteQuestionBankItem(id: number): Promise<void> {
    await db.delete(questionBankItems).where(eq(questionBankItems.id, id));
  }

  async saveModelTestSubjectMarks(
    groupId: string,
    entries: {
      studentId: number;
      batchId: number;
      examName: string;
      subject: string;
      totalMarks: number;
      obtainedMarks: number;
      mcqMarks: number | null;
      cqMarks: number | null;
      practicalMarks: number | null;
    }[]
  ): Promise<void> {
    const { and } = await import("drizzle-orm");
    if (entries.length === 0) return;
    const { subject } = entries[0];
    await db.delete(results).where(
      and(eq(results.modelTestGroupId, groupId), eq(results.subject, subject))
    );
    await db.insert(results).values(
      entries.map((e) => ({
        studentId: e.studentId,
        batchId: e.batchId,
        examName: e.examName,
        subject: e.subject,
        totalMarks: e.totalMarks,
        obtainedMarks: e.obtainedMarks,
        mcqMarks: e.mcqMarks,
        cqMarks: e.cqMarks,
        practicalMarks: e.practicalMarks,
        isModelTest: true,
        modelTestGroupId: groupId,
      }))
    );
  }

  async getModelTestDrafts(): Promise<any[]> {
    const drafts = await db.select().from(modelTestDrafts).orderBy(desc(modelTestDrafts.createdAt));
    const allBatches = await this.getBatches();
    return drafts.map(d => ({
      ...d,
      batch: allBatches.find(b => b.id === d.batchId),
    }));
  }

  async getModelTestDraftByGroupId(groupId: string): Promise<ModelTestDraft | undefined> {
    const [draft] = await db.select().from(modelTestDrafts).where(eq(modelTestDrafts.groupId, groupId));
    return draft;
  }

  async createModelTestDraft(data: { groupId: string; examName: string; batchId: number; subjects: ModelTestSubject[] }): Promise<ModelTestDraft> {
    const [draft] = await db.insert(modelTestDrafts).values({
      groupId: data.groupId,
      examName: data.examName,
      batchId: data.batchId,
      subjects: data.subjects,
      status: "draft",
    }).returning();
    return draft;
  }

  async updateModelTestDraft(
    groupId: string,
    data: { examName: string; subjects: ModelTestSubject[]; status?: string },
  ): Promise<ModelTestDraft | undefined> {
    return db.transaction(async (tx) => {
      const [existing] = await tx.select().from(modelTestDrafts)
        .where(eq(modelTestDrafts.groupId, groupId));
      if (!existing) return undefined;

      const retainedNames = new Set(data.subjects.map((subject) => subject.name));
      const removedNames = existing.subjects
        .map((subject) => subject.name)
        .filter((name) => !retainedNames.has(name));
      if (removedNames.length) {
        await tx.delete(results).where(and(
          eq(results.modelTestGroupId, groupId),
          inArray(results.subject, removedNames),
        ));
      }
      await tx.update(results)
        .set({ examName: data.examName })
        .where(eq(results.modelTestGroupId, groupId));

      const [updated] = await tx.update(modelTestDrafts)
        .set({
          examName: data.examName,
          subjects: data.subjects,
          ...(data.status ? { status: data.status } : {}),
        })
        .where(eq(modelTestDrafts.groupId, groupId))
        .returning();
      return updated;
    });
  }

  async publishModelTestDraft(groupId: string): Promise<ModelTestDraft> {
    const [draft] = await db.update(modelTestDrafts)
      .set({ status: "published" })
      .where(eq(modelTestDrafts.groupId, groupId))
      .returning();
    if (!draft) throw new Error("Draft not found");
    return draft;
  }

  async deleteModelTestDraft(groupId: string): Promise<void> {
    await db.delete(results).where(eq(results.modelTestGroupId, groupId));
    await db.delete(modelTestDrafts).where(eq(modelTestDrafts.groupId, groupId));
  }

  async getPublishedModelTestGroupIds(): Promise<string[]> {
    const published = await db.select({ groupId: modelTestDrafts.groupId })
      .from(modelTestDrafts)
      .where(eq(modelTestDrafts.status, "published"));
    return published.map(d => d.groupId);
  }

  async getNotifications(): Promise<Notification[]> {
    const rows = await db.select().from(notifications)
      .orderBy(desc(notifications.createdAt), desc(notifications.id));
    if (!rows.some((row) => row.type === "payment" && !row.message.includes("Collected by:"))) return rows;
    const [payments, staff] = await Promise.all([
      db.select({ studentName: students.name, amount: incomes.amount, month: incomes.month,
        date: incomes.date, receivedByUserId: incomes.receivedByUserId,
        recordedBy: incomes.recordedBy, addedBy: incomes.addedBy })
        .from(incomes).innerJoin(students, eq(incomes.studentId, students.id)),
      db.select({ id: users.id, name: users.name, username: users.username }).from(users),
    ]);
    const names = new Map(staff.map((user) => [user.id, user.name || user.username]));
    return enrichPaymentNotifications(rows, payments.map((payment) => ({
      ...payment,
      collectorName: payment.receivedByUserId ? names.get(payment.receivedByUserId) || null : null,
      recorderName: (payment.recordedBy ? names.get(payment.recordedBy) : null) || payment.addedBy || null,
    })));
  }

  async deleteNotification(id: number): Promise<boolean> {
    const deleted = await db.delete(notifications).where(eq(notifications.id, id)).returning({ id: notifications.id });
    return deleted.length > 0;
  }

  async createNotification(message: string, type: string): Promise<Notification> {
    const [notif] = await db.insert(notifications).values({ message, type }).returning();
    return notif;
  }

  async markAllNotificationsRead(): Promise<void> {
    await db.update(notifications).set({ isRead: true });
  }

  async getUnreadNotificationCount(): Promise<number> {
    const { count } = await import("drizzle-orm");
    const [row] = await db.select({ count: count() }).from(notifications).where(eq(notifications.isRead, false));
    return Number(row?.count ?? 0);
  }

  async getAllSettings(): Promise<Record<string, string>> {
    const rows = await db.select().from(siteSettings);
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  }

  async getSetting(key: string): Promise<string | undefined> {
    const [row] = await db.select().from(siteSettings).where(eq(siteSettings.key, key));
    return row?.value;
  }

  async setSetting(key: string, value: string): Promise<void> {
    await db
      .insert(siteSettings)
      .values({ key, value })
      .onConflictDoUpdate({ target: siteSettings.key, set: { value } });
  }

  async getCollectionByUserId(userId: number): Promise<CollectionTracking | undefined> {
    const [row] = await db
      .select()
      .from(collectionTracking)
      .where(eq(collectionTracking.userId, userId));
    return row;
  }

  async getAllCollections(): Promise<(CollectionTracking & { user: Omit<User, "password">; undoAvailable: boolean })[]> {
    const rows = await db.select().from(collectionTracking);
    const clearEvents = await db.select().from(collectionClearEvents)
      .orderBy(desc(collectionClearEvents.clearedAt), desc(collectionClearEvents.id));
    const allTeachers = await db
      .select()
      .from(users)
      .where(eq(users.role, "teacher"))
      .orderBy(asc(users.id));
    const latestClearByUser = new Map<number, CollectionClearEvent>();
    for (const event of clearEvents) {
      if (!latestClearByUser.has(event.userId)) latestClearByUser.set(event.userId, event);
    }
    const latestDepositIds = Array.from(latestClearByUser.values()).map((event) => event.depositId);
    const existingDepositRows = latestDepositIds.length
      ? await db.select({ id: deposits.id }).from(deposits).where(inArray(deposits.id, latestDepositIds))
      : [];
    const existingDepositIds = new Set(existingDepositRows.map((deposit) => deposit.id));

    // Return one entry per teacher — fall back to 0 for those with no row yet
    return allTeachers.map((teacher) => {
      const { password: _p, ...safeUser } = teacher;
      const row = rows.find((r) => r.userId === teacher.id);
      const latestClear = latestClearByUser.get(teacher.id);
      return {
        id: row?.id ?? 0,
        userId: teacher.id,
        runningCollection: row?.runningCollection ?? 0,
        lastResetAt: row?.lastResetAt ?? null,
        user: safeUser as Omit<User, "password">,
        undoAvailable: Boolean(
          row
          && latestClear
          && !latestClear.undoneAt
          && existingDepositIds.has(latestClear.depositId)
          && row.lastResetAt?.getTime() === latestClear.clearedAt.getTime()
        ),
      };
    });
  }

  async addToCollection(userId: number, amount: number): Promise<CollectionTracking> {
    const [updated] = await db.insert(collectionTracking)
      .values({ userId, runningCollection: amount, lastResetAt: null })
      .onConflictDoUpdate({
        target: collectionTracking.userId,
        set: {
          runningCollection: sql`${collectionTracking.runningCollection} + ${amount}`,
        },
      })
      .returning();
    return updated;
  }

  async clearCollection(userId: number, month: string): Promise<{
    collection: CollectionTracking;
    deposit: Deposit;
    event: CollectionClearEvent;
  }> {
    return db.transaction(async (tx) => {
      const [existing] = await tx.select().from(collectionTracking)
        .where(eq(collectionTracking.userId, userId))
        .for("update");
      const amount = Number(existing?.runningCollection ?? 0);
      if (!existing || amount <= 0) {
        throw new Error("There is no pending collection to clear.");
      }

      const [teacher] = await tx.select().from(users).where(eq(users.id, userId));
      const teacherName = teacher?.name || teacher?.username || `Teacher #${userId}`;
      const clearedAt = new Date();
      const [deposit] = await tx.insert(deposits).values({
        description: `Collection - ${teacherName}`,
        amount,
        month,
        date: clearedAt,
      }).returning();
      const [collection] = await tx.update(collectionTracking)
        .set({ runningCollection: 0, lastResetAt: clearedAt })
        .where(eq(collectionTracking.userId, userId))
        .returning();
      const [event] = await tx.insert(collectionClearEvents).values({
        userId,
        amount,
        depositId: deposit.id,
        previousLastResetAt: existing.lastResetAt,
        clearedAt,
      }).returning();
      return { collection, deposit, event };
    });
  }

  async undoCollectionClear(userId: number): Promise<{
    collection: CollectionTracking;
    restoredAmount: number;
  }> {
    return db.transaction(async (tx) => {
      const [latestClear] = await tx.select().from(collectionClearEvents)
        .where(eq(collectionClearEvents.userId, userId))
        .orderBy(desc(collectionClearEvents.clearedAt), desc(collectionClearEvents.id))
        .limit(1)
        .for("update");
      if (!latestClear || latestClear.undoneAt) {
        throw new Error("There is no recent collection clear to undo.");
      }

      const [current] = await tx.select().from(collectionTracking)
        .where(eq(collectionTracking.userId, userId))
        .for("update");
      if (!current || current.lastResetAt?.getTime() !== latestClear.clearedAt.getTime()) {
        throw new Error("This clear can no longer be undone because the collection changed.");
      }

      const [deposit] = await tx.select().from(deposits)
        .where(eq(deposits.id, latestClear.depositId))
        .for("update");
      if (!deposit || Number(deposit.amount) !== Number(latestClear.amount)) {
        throw new Error("The hand-over entry is no longer available to reverse.");
      }

      const restoredAmount = Number(current.runningCollection) + Number(latestClear.amount);
      await tx.delete(deposits).where(eq(deposits.id, latestClear.depositId));
      const [collection] = await tx.update(collectionTracking)
        .set({
          runningCollection: restoredAmount,
          lastResetAt: latestClear.previousLastResetAt,
        })
        .where(eq(collectionTracking.userId, userId))
        .returning();
      await tx.update(collectionClearEvents)
        .set({ undoneAt: new Date() })
        .where(eq(collectionClearEvents.id, latestClear.id));

      return { collection, restoredAmount };
    });
  }
  // Attendance
  async upsertAttendance(data: { date: string; batchId: number; teacherId: number | null; subject?: string; academicGroup?: string; shift?: string; absentStudentIds: number[]; totalStudents: number; }): Promise<Attendance> {
    const { and } = await import("drizzle-orm");
    const subject = data.subject ?? "";
    const academicGroup = data.academicGroup ?? "";
    const shift = data.shift ?? "";
    const [existing] = await db.select().from(attendance).where(and(
      eq(attendance.date, data.date),
      eq(attendance.batchId, data.batchId),
      eq(attendance.subject, subject),
      eq(attendance.academicGroup, academicGroup),
      eq(attendance.shift, shift),
    ));
    if (existing) {
      const [updated] = await db.update(attendance)
        .set({ absentStudentIds: data.absentStudentIds, totalStudents: data.totalStudents, teacherId: data.teacherId ?? existing.teacherId })
        .where(eq(attendance.id, existing.id))
        .returning();
      return updated;
    }
    const [created] = await db.insert(attendance).values({
      date: data.date,
      batchId: data.batchId,
      teacherId: data.teacherId,
      subject,
      academicGroup,
      shift,
      absentStudentIds: data.absentStudentIds,
      totalStudents: data.totalStudents,
    }).returning();
    return created;
  }

  async getAttendanceByKey(filter: { batchId: number; date: string; subject?: string; academicGroup?: string; shift?: string; }): Promise<Attendance | undefined> {
    const { and } = await import("drizzle-orm");
    const [row] = await db.select().from(attendance).where(and(
      eq(attendance.batchId, filter.batchId),
      eq(attendance.date, filter.date),
      eq(attendance.subject, filter.subject ?? ""),
      eq(attendance.academicGroup, filter.academicGroup ?? ""),
      eq(attendance.shift, filter.shift ?? ""),
    ));
    return row;
  }

  async getAttendanceHistory(filter?: { batchId?: number; subject?: string; academicGroup?: string; shift?: string; teacherId?: number }): Promise<Attendance[]> {
    const { and } = await import("drizzle-orm");
    const conds: any[] = [];
    if (filter?.batchId) conds.push(eq(attendance.batchId, filter.batchId));
    if (filter?.subject) conds.push(eq(attendance.subject, filter.subject));
    if (filter?.academicGroup) conds.push(eq(attendance.academicGroup, filter.academicGroup));
    if (filter?.shift) conds.push(eq(attendance.shift, filter.shift));
    if (filter?.teacherId !== undefined) conds.push(eq(attendance.teacherId, filter.teacherId));
    if (conds.length > 0) {
      return db.select().from(attendance).where(and(...conds)).orderBy(desc(attendance.date));
    }
    return db.select().from(attendance).orderBy(desc(attendance.date));
  }

  async getAttendanceById(id: number): Promise<Attendance | undefined> {
    const [row] = await db.select().from(attendance).where(eq(attendance.id, id));
    return row;
  }

  async deleteAttendance(id: number): Promise<void> {
    await db.delete(attendance).where(eq(attendance.id, id));
  }

  async getAttendanceSummary(filter?: { subject?: string; academicGroup?: string; shift?: string }): Promise<Array<{ batchId: number; batchName: string; totalSessions: number; averageAttendance: number; lastDate: string | null }>> {
    const allBatches = await this.getBatches();
    const allAttendance = await db.select().from(attendance);
    const filtered = allAttendance.filter(a => {
      if (filter?.subject && a.subject !== filter.subject) return false;
      if (filter?.academicGroup && a.academicGroup !== filter.academicGroup) return false;
      if (filter?.shift && a.shift !== filter.shift) return false;
      return true;
    });
    return allBatches.map(b => {
      const sessions = filtered.filter(a => a.batchId === b.id);
      const totalSessions = sessions.length;
      let avg = 0;
      if (totalSessions > 0) {
        const ratios = sessions.map(s => {
          const total = s.totalStudents || 0;
          if (total === 0) return 0;
          const present = total - (s.absentStudentIds?.length || 0);
          return Math.max(0, Math.min(1, present / total));
        });
        avg = ratios.reduce((a, b) => a + b, 0) / totalSessions;
      }
      const lastDate = sessions.length > 0
        ? sessions.map(s => s.date).sort().slice(-1)[0]
        : null;
      return {
        batchId: b.id,
        batchName: b.name,
        totalSessions,
        averageAttendance: Math.round(avg * 1000) / 10, // percentage with 1 decimal
        lastDate,
      };
    });
  }

  // ---------------------------------------------------------------------------
  // ZKTeco Logs
  // ---------------------------------------------------------------------------
  // Deduplication key: (deviceUserId, punchTime).
  // We fetch all existing keys that overlap with the incoming batch, then only
  // insert the ones that are genuinely new.  This avoids ON CONFLICT issues on
  // tables without a unique constraint and keeps the logic transparent.
  async syncZktecoLogs(logs: InsertZktecoLog[]): Promise<{ inserted: number; duplicates: number }> {
    if (logs.length === 0) return { inserted: 0, duplicates: 0 };

    // Build a set of "deviceUserId|punchTimeISO" strings for O(1) lookup.
    const incomingKeys = logs.map(l => `${l.deviceUserId}|${new Date(l.punchTime as Date).toISOString()}`);

    // Fetch existing rows whose deviceUserId matches any in the batch.
    const deviceUserIds = Array.from(new Set(logs.map(l => l.deviceUserId)));
    const existingRows = await db
      .select({ deviceUserId: zktecoLogs.deviceUserId, punchTime: zktecoLogs.punchTime })
      .from(zktecoLogs)
      .where(inArray(zktecoLogs.deviceUserId, deviceUserIds));

    const existingKeys = new Set(
      existingRows.map(r => `${r.deviceUserId}|${new Date(r.punchTime).toISOString()}`)
    );

    const newLogs = logs.filter((_, i) => !existingKeys.has(incomingKeys[i]));
    const duplicates = logs.length - newLogs.length;

    if (newLogs.length > 0) {
      await db.insert(zktecoLogs).values(newLogs);
    }

    return { inserted: newLogs.length, duplicates };
  }

  async getZktecoLogs(filter?: { fromDate?: Date; toDate?: Date; limit?: number }): Promise<ZktecoLog[]> {
    const where =
      filter?.fromDate && filter?.toDate
        ? and(gte(zktecoLogs.punchTime, filter.fromDate), lte(zktecoLogs.punchTime, filter.toDate))
        : filter?.fromDate
          ? gte(zktecoLogs.punchTime, filter.fromDate)
          : filter?.toDate
            ? lte(zktecoLogs.punchTime, filter.toDate)
            : undefined;
    return db
      .select()
      .from(zktecoLogs)
      .where(where)
      .orderBy(desc(zktecoLogs.punchTime))
      .limit(filter?.limit ?? 300);
  }

  // ── Class Routines ──────────────────────────────────────────────────────────
  async getClassRoutines(batchId?: number, shift?: string, academicGroup?: string): Promise<ClassRoutine[]> {
    const { and: dbAnd, isNull, or } = await import("drizzle-orm");
    const conditions: any[] = [];
    if (batchId) conditions.push(eq(classRoutines.batchId, batchId));
    // When a shift filter is given, include slots that match OR have no shift set
    if (shift) conditions.push(or(eq(classRoutines.shift, shift), isNull(classRoutines.shift)));
    if (academicGroup) conditions.push(or(eq(classRoutines.academicGroup, academicGroup), isNull(classRoutines.academicGroup)));
    if (conditions.length > 0) {
      return db.select().from(classRoutines).where(dbAnd(...conditions)).orderBy(asc(classRoutines.id));
    }
    return db.select().from(classRoutines).orderBy(asc(classRoutines.id));
  }

  async createClassRoutine(data: InsertClassRoutine): Promise<ClassRoutine> {
    const [row] = await db.insert(classRoutines).values(data).returning();
    return row;
  }

  async updateClassRoutine(id: number, data: Partial<InsertClassRoutine>): Promise<ClassRoutine> {
    const [row] = await db.update(classRoutines).set(data).where(eq(classRoutines.id, id)).returning();
    if (!row) throw new Error("Class routine not found");
    return row;
  }

  async deleteClassRoutine(id: number): Promise<void> {
    await db.delete(classRoutines).where(eq(classRoutines.id, id));
  }
}

export const storage = new DatabaseStorage();
