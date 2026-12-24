import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import {
  AnswerModel,
  AppMetaModel,
  InterviewModel,
  InterviewQuestionModel,
  InterviewTemplateModel,
  PasswordResetTokenModel,
  QuestionBankModel,
  ReportModel,
  UserModel,
} from '../models/mongooseModels.ts';
import { INITIAL_QUESTION_BANK, INITIAL_TEMPLATES } from './seedCatalog.ts';
import type {
  AdminBootstrapState,
  AnswerRecord,
  InterviewQuestionRecord,
  InterviewRecord,
  InterviewTemplate,
  PasswordResetTokenRecord,
  QuestionBankItem,
  ReportRecord,
  UserRecord,
} from '../types/domain.ts';

export type StorageEngine = 'mongodb' | 'local-persistent';

interface LocalDatabaseSnapshot {
  users: UserRecord[];
  interviews: InterviewRecord[];
  questions: InterviewQuestionRecord[];
  answers: AnswerRecord[];
  reports: ReportRecord[];
  questionBank: QuestionBankItem[];
  templates: InterviewTemplate[];
  passwordResets: PasswordResetTokenRecord[];
  adminBootstrap: AdminBootstrapState;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'interviewiq-db.json');

let activeEngine: StorageEngine = 'local-persistent';
let localState: LocalDatabaseSnapshot = createEmptySnapshot();

function createEmptySnapshot(): LocalDatabaseSnapshot {
  return {
    users: [],
    interviews: [],
    questions: [],
    answers: [],
    reports: [],
    questionBank: [],
    templates: [],
    passwordResets: [],
    adminBootstrap: { claimed: false, claimedAt: null },
  };
}

function generateId(): string {
  return crypto.randomBytes(12).toString('hex');
}

function nowIso(): string {
  return new Date().toISOString();
}

function ensureLocalDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadLocalSnapshot(): void {
  ensureLocalDir();
  if (fs.existsSync(DATA_FILE)) {
    try {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<LocalDatabaseSnapshot>;
      localState = {
        ...createEmptySnapshot(),
        ...parsed,
        adminBootstrap: parsed.adminBootstrap || { claimed: false, claimedAt: null },
      };
    } catch {
      localState = createEmptySnapshot();
    }
  } else {
    localState = createEmptySnapshot();
  }

  let dirty = false;
  if (localState.questionBank.length === 0) {
    const ts = nowIso();
    localState.questionBank = INITIAL_QUESTION_BANK.map((item) => ({
      ...item,
      id: generateId(),
      createdAt: ts,
      updatedAt: ts,
    }));
    dirty = true;
  }
  if (localState.templates.length === 0) {
    const ts = nowIso();
    localState.templates = INITIAL_TEMPLATES.map((tpl) => ({
      ...tpl,
      id: generateId(),
      createdAt: ts,
      updatedAt: ts,
    }));
    dirty = true;
  }
  if (dirty) {
    persistLocalSnapshot();
  }
}

function persistLocalSnapshot(): void {
  ensureLocalDir();
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(localState, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

function toPlainDoc<T>(doc: any): T {
  const obj = typeof doc?.toObject === 'function' ? doc.toObject() : { ...doc };
  const id = obj._id ? String(obj._id) : obj.id;
  delete obj._id;
  delete obj.__v;
  return {
    ...obj,
    id,
    createdAt: obj.createdAt instanceof Date ? obj.createdAt.toISOString() : obj.createdAt || nowIso(),
    updatedAt: obj.updatedAt instanceof Date ? obj.updatedAt.toISOString() : obj.updatedAt || nowIso(),
  } as T;
}

function isValidObjectId(id: string): boolean {
  return mongoose.Types.ObjectId.isValid(id);
}

export async function initializeRepository(engine: StorageEngine): Promise<void> {
  activeEngine = engine;
  if (engine === 'mongodb') {
    const qCount = await QuestionBankModel.countDocuments();
    if (qCount === 0) {
      await QuestionBankModel.insertMany(INITIAL_QUESTION_BANK);
    }
    const tCount = await InterviewTemplateModel.countDocuments();
    if (tCount === 0) {
      await InterviewTemplateModel.insertMany(INITIAL_TEMPLATES);
    }
  } else {
    loadLocalSnapshot();
  }
}

export function getStorageEngine(): StorageEngine {
  return activeEngine;
}

export const repository = {
  // ---------------- USERS ----------------
  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.trim().toLowerCase();
    if (activeEngine === 'mongodb') {
      const doc = await UserModel.findOne({ email: normalized });
      return doc ? toPlainDoc<UserRecord>(doc) : null;
    }
    return localState.users.find((u) => u.email === normalized) || null;
  },

  async findUserById(id: string): Promise<UserRecord | null> {
    if (activeEngine === 'mongodb') {
      if (!isValidObjectId(id)) return null;
      const doc = await UserModel.findById(id);
      return doc ? toPlainDoc<UserRecord>(doc) : null;
    }
    return localState.users.find((u) => u.id === id) || null;
  },

  async createUser(input: Omit<UserRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<UserRecord> {
    const normalizedEmail = input.email.trim().toLowerCase();
    if (activeEngine === 'mongodb') {
      const doc = await UserModel.create({ ...input, email: normalizedEmail });
      return toPlainDoc<UserRecord>(doc);
    }
    const ts = nowIso();
    const record: UserRecord = {
      ...input,
      email: normalizedEmail,
      id: generateId(),
      createdAt: ts,
      updatedAt: ts,
    };
    localState.users.push(record);
    persistLocalSnapshot();
    return record;
  },

  async updateUser(
    id: string,
    patch: Partial<Omit<UserRecord, 'id' | 'email' | 'createdAt' | 'updatedAt'>>
  ): Promise<UserRecord | null> {
    if (activeEngine === 'mongodb') {
      if (!isValidObjectId(id)) return null;
      const doc = await UserModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? toPlainDoc<UserRecord>(doc) : null;
    }
    const idx = localState.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    localState.users[idx] = {
      ...localState.users[idx],
      ...patch,
      updatedAt: nowIso(),
    };
    persistLocalSnapshot();
    return localState.users[idx];
  },

  async listUsers(): Promise<UserRecord[]> {
    if (activeEngine === 'mongodb') {
      const docs = await UserModel.find().sort({ createdAt: -1 });
      return docs.map((d) => toPlainDoc<UserRecord>(d));
    }
    return [...localState.users].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async countAdmins(): Promise<number> {
    if (activeEngine === 'mongodb') {
      return UserModel.countDocuments({ role: 'admin' });
    }
    return localState.users.filter((u) => u.role === 'admin').length;
  },

  async getAdminBootstrapState(): Promise<AdminBootstrapState> {
    if (activeEngine === 'mongodb') {
      const doc = await AppMetaModel.findOne({ key: 'admin_bootstrap' });
      if (!doc) return { claimed: false, claimedAt: null };
      return doc.value as AdminBootstrapState;
    }
    return localState.adminBootstrap;
  },

  async markAdminBootstrapClaimed(): Promise<void> {
    const state: AdminBootstrapState = { claimed: true, claimedAt: nowIso() };
    if (activeEngine === 'mongodb') {
      await AppMetaModel.findOneAndUpdate(
        { key: 'admin_bootstrap' },
        { $set: { value: state } },
        { upsert: true }
      );
      return;
    }
    localState.adminBootstrap = state;
    persistLocalSnapshot();
  },

  // ---------------- PASSWORD RESET ----------------
  async createPasswordResetToken(
    input: Omit<PasswordResetTokenRecord, 'id' | 'createdAt'>
  ): Promise<PasswordResetTokenRecord> {
    if (activeEngine === 'mongodb') {
      const doc = await PasswordResetTokenModel.create(input);
      return toPlainDoc<PasswordResetTokenRecord>(doc);
    }
    const record: PasswordResetTokenRecord = {
      ...input,
      id: generateId(),
      createdAt: nowIso(),
    };
    localState.passwordResets.push(record);
    persistLocalSnapshot();
    return record;
  },

  async findPasswordResetByHash(tokenHash: string): Promise<PasswordResetTokenRecord | null> {
    if (activeEngine === 'mongodb') {
      const doc = await PasswordResetTokenModel.findOne({ tokenHash });
      return doc ? toPlainDoc<PasswordResetTokenRecord>(doc) : null;
    }
    return localState.passwordResets.find((t) => t.tokenHash === tokenHash) || null;
  },

  async markPasswordResetUsed(id: string): Promise<void> {
    if (activeEngine === 'mongodb') {
      if (!isValidObjectId(id)) return;
      await PasswordResetTokenModel.findByIdAndUpdate(id, { $set: { used: true } });
      return;
    }
    const item = localState.passwordResets.find((t) => t.id === id);
    if (item) {
      item.used = true;
      persistLocalSnapshot();
    }
  },

  // ---------------- INTERVIEWS ----------------
  async createInterview(
    input: Omit<InterviewRecord, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<InterviewRecord> {
    if (activeEngine === 'mongodb') {
      const doc = await InterviewModel.create(input);
      return toPlainDoc<InterviewRecord>(doc);
    }
    const ts = nowIso();
    const record: InterviewRecord = {
      ...input,
      id: generateId(),
      createdAt: ts,
      updatedAt: ts,
    };
    localState.interviews.push(record);
    persistLocalSnapshot();
    return record;
  },

  async findInterviewById(id: string): Promise<InterviewRecord | null> {
    if (activeEngine === 'mongodb') {
      if (!isValidObjectId(id)) return null;
      const doc = await InterviewModel.findById(id);
      return doc ? toPlainDoc<InterviewRecord>(doc) : null;
    }
    return localState.interviews.find((i) => i.id === id) || null;
  },

  async listInterviewsByUser(userId: string): Promise<InterviewRecord[]> {
    if (activeEngine === 'mongodb') {
      const docs = await InterviewModel.find({ userId }).sort({ startedAt: -1 });
      return docs.map((d) => toPlainDoc<InterviewRecord>(d));
    }
    return localState.interviews
      .filter((i) => i.userId === userId)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  },

  async listAllInterviews(): Promise<InterviewRecord[]> {
    if (activeEngine === 'mongodb') {
      const docs = await InterviewModel.find().sort({ startedAt: -1 });
      return docs.map((d) => toPlainDoc<InterviewRecord>(d));
    }
    return [...localState.interviews].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  },

  async updateInterview(
    id: string,
    patch: Partial<Omit<InterviewRecord, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>
  ): Promise<InterviewRecord | null> {
    if (activeEngine === 'mongodb') {
      if (!isValidObjectId(id)) return null;
      const doc = await InterviewModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? toPlainDoc<InterviewRecord>(doc) : null;
    }
    const idx = localState.interviews.findIndex((i) => i.id === id);
    if (idx === -1) return null;
    localState.interviews[idx] = {
      ...localState.interviews[idx],
      ...patch,
      updatedAt: nowIso(),
    };
    persistLocalSnapshot();
    return localState.interviews[idx];
  },

  async deleteInterviewCascade(id: string): Promise<boolean> {
    if (activeEngine === 'mongodb') {
      if (!isValidObjectId(id)) return false;
      const deleted = await InterviewModel.findByIdAndDelete(id);
      if (!deleted) return false;
      await Promise.all([
        InterviewQuestionModel.deleteMany({ interviewId: id }),
        AnswerModel.deleteMany({ interviewId: id }),
        ReportModel.deleteMany({ interviewId: id }),
      ]);
      return true;
    }
    const before = localState.interviews.length;
    localState.interviews = localState.interviews.filter((i) => i.id !== id);
    if (localState.interviews.length === before) return false;
    localState.questions = localState.questions.filter((q) => q.interviewId !== id);
    localState.answers = localState.answers.filter((a) => a.interviewId !== id);
    localState.reports = localState.reports.filter((r) => r.interviewId !== id);
    persistLocalSnapshot();
    return true;
  },

  async deleteAllUserData(userId: string): Promise<void> {
    const userInterviews = await this.listInterviewsByUser(userId);
    for (const session of userInterviews) {
      await this.deleteInterviewCascade(session.id);
    }
    await this.updateUser(userId, { resume: null, resumeConsent: false });
  },

  // ---------------- QUESTIONS ----------------
  async createQuestion(
    input: Omit<InterviewQuestionRecord, 'id' | 'createdAt'>
  ): Promise<InterviewQuestionRecord> {
    if (activeEngine === 'mongodb') {
      const doc = await InterviewQuestionModel.create(input);
      return toPlainDoc<InterviewQuestionRecord>(doc);
    }
    const record: InterviewQuestionRecord = {
      ...input,
      id: generateId(),
      createdAt: nowIso(),
    };
    localState.questions.push(record);
    persistLocalSnapshot();
    return record;
  },

  async listQuestionsByInterview(interviewId: string): Promise<InterviewQuestionRecord[]> {
    if (activeEngine === 'mongodb') {
      const docs = await InterviewQuestionModel.find({ interviewId }).sort({ sequenceNumber: 1 });
      return docs.map((d) => toPlainDoc<InterviewQuestionRecord>(d));
    }
    return localState.questions
      .filter((q) => q.interviewId === interviewId)
      .sort((a, b) => a.sequenceNumber - b.sequenceNumber);
  },

  async findQuestionById(id: string): Promise<InterviewQuestionRecord | null> {
    if (activeEngine === 'mongodb') {
      if (!isValidObjectId(id)) return null;
      const doc = await InterviewQuestionModel.findById(id);
      return doc ? toPlainDoc<InterviewQuestionRecord>(doc) : null;
    }
    return localState.questions.find((q) => q.id === id) || null;
  },

  async updateQuestion(
    id: string,
    patch: Partial<Omit<InterviewQuestionRecord, 'id' | 'interviewId' | 'createdAt'>>
  ): Promise<InterviewQuestionRecord | null> {
    if (activeEngine === 'mongodb') {
      if (!isValidObjectId(id)) return null;
      const doc = await InterviewQuestionModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? toPlainDoc<InterviewQuestionRecord>(doc) : null;
    }
    const idx = localState.questions.findIndex((q) => q.id === id);
    if (idx === -1) return null;
    localState.questions[idx] = { ...localState.questions[idx], ...patch };
    persistLocalSnapshot();
    return localState.questions[idx];
  },

  // ---------------- ANSWERS ----------------
  async findAnswerByQuestion(interviewId: string, questionId: string): Promise<AnswerRecord | null> {
    if (activeEngine === 'mongodb') {
      const doc = await AnswerModel.findOne({ interviewId, questionId });
      return doc ? toPlainDoc<AnswerRecord>(doc) : null;
    }
    return (
      localState.answers.find((a) => a.interviewId === interviewId && a.questionId === questionId) ||
      null
    );
  },

  async createAnswer(input: Omit<AnswerRecord, 'id'>): Promise<AnswerRecord> {
    if (activeEngine === 'mongodb') {
      const doc = await AnswerModel.create(input);
      return toPlainDoc<AnswerRecord>(doc);
    }
    const record: AnswerRecord = { ...input, id: generateId() };
    localState.answers.push(record);
    persistLocalSnapshot();
    return record;
  },

  async listAnswersByInterview(interviewId: string): Promise<AnswerRecord[]> {
    if (activeEngine === 'mongodb') {
      const docs = await AnswerModel.find({ interviewId }).sort({ submittedAt: 1 });
      return docs.map((d) => toPlainDoc<AnswerRecord>(d));
    }
    return localState.answers
      .filter((a) => a.interviewId === interviewId)
      .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
  },

  async listAnswersByUser(userId: string): Promise<AnswerRecord[]> {
    if (activeEngine === 'mongodb') {
      const docs = await AnswerModel.find({ userId }).sort({ submittedAt: 1 });
      return docs.map((d) => toPlainDoc<AnswerRecord>(d));
    }
    return localState.answers
      .filter((a) => a.userId === userId)
      .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
  },

  // ---------------- REPORTS ----------------
  async upsertReport(input: Omit<ReportRecord, 'id'>): Promise<ReportRecord> {
    if (activeEngine === 'mongodb') {
      const doc = await ReportModel.findOneAndUpdate(
        { interviewId: input.interviewId },
        { $set: input },
        { upsert: true, new: true }
      );
      return toPlainDoc<ReportRecord>(doc);
    }
    const idx = localState.reports.findIndex((r) => r.interviewId === input.interviewId);
    if (idx !== -1) {
      localState.reports[idx] = { ...input, id: localState.reports[idx].id };
      persistLocalSnapshot();
      return localState.reports[idx];
    }
    const record: ReportRecord = { ...input, id: generateId() };
    localState.reports.push(record);
    persistLocalSnapshot();
    return record;
  },

  async findReportByInterview(interviewId: string): Promise<ReportRecord | null> {
    if (activeEngine === 'mongodb') {
      const doc = await ReportModel.findOne({ interviewId });
      return doc ? toPlainDoc<ReportRecord>(doc) : null;
    }
    return localState.reports.find((r) => r.interviewId === interviewId) || null;
  },

  async listReportsByUser(userId: string): Promise<ReportRecord[]> {
    if (activeEngine === 'mongodb') {
      const docs = await ReportModel.find({ userId }).sort({ generatedAt: -1 });
      return docs.map((d) => toPlainDoc<ReportRecord>(d));
    }
    return localState.reports
      .filter((r) => r.userId === userId)
      .sort((a, b) => b.generatedAt.localeCompare(a.generatedAt));
  },

  async listAllReports(): Promise<ReportRecord[]> {
    if (activeEngine === 'mongodb') {
      const docs = await ReportModel.find().sort({ generatedAt: -1 });
      return docs.map((d) => toPlainDoc<ReportRecord>(d));
    }
    return [...localState.reports].sort((a, b) => b.generatedAt.localeCompare(a.generatedAt));
  },

  // ---------------- QUESTION BANK ----------------
  async listQuestionBank(): Promise<QuestionBankItem[]> {
    if (activeEngine === 'mongodb') {
      const docs = await QuestionBankModel.find().sort({ createdAt: -1 });
      return docs.map((d) => toPlainDoc<QuestionBankItem>(d));
    }
    return [...localState.questionBank].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createQuestionBankItem(
    input: Omit<QuestionBankItem, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<QuestionBankItem> {
    if (activeEngine === 'mongodb') {
      const doc = await QuestionBankModel.create(input);
      return toPlainDoc<QuestionBankItem>(doc);
    }
    const ts = nowIso();
    const record: QuestionBankItem = { ...input, id: generateId(), createdAt: ts, updatedAt: ts };
    localState.questionBank.unshift(record);
    persistLocalSnapshot();
    return record;
  },

  async updateQuestionBankItem(
    id: string,
    patch: Partial<Omit<QuestionBankItem, 'id' | 'createdAt' | 'updatedAt'>>
  ): Promise<QuestionBankItem | null> {
    if (activeEngine === 'mongodb') {
      if (!isValidObjectId(id)) return null;
      const doc = await QuestionBankModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? toPlainDoc<QuestionBankItem>(doc) : null;
    }
    const idx = localState.questionBank.findIndex((q) => q.id === id);
    if (idx === -1) return null;
    localState.questionBank[idx] = { ...localState.questionBank[idx], ...patch, updatedAt: nowIso() };
    persistLocalSnapshot();
    return localState.questionBank[idx];
  },

  async deleteQuestionBankItem(id: string): Promise<boolean> {
    if (activeEngine === 'mongodb') {
      if (!isValidObjectId(id)) return false;
      const res = await QuestionBankModel.findByIdAndDelete(id);
      return Boolean(res);
    }
    const before = localState.questionBank.length;
    localState.questionBank = localState.questionBank.filter((q) => q.id !== id);
    if (localState.questionBank.length === before) return false;
    persistLocalSnapshot();
    return true;
  },

  // ---------------- TEMPLATES ----------------
  async listTemplates(): Promise<InterviewTemplate[]> {
    if (activeEngine === 'mongodb') {
      const docs = await InterviewTemplateModel.find().sort({ createdAt: -1 });
      return docs.map((d) => toPlainDoc<InterviewTemplate>(d));
    }
    return [...localState.templates].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createTemplate(
    input: Omit<InterviewTemplate, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<InterviewTemplate> {
    if (activeEngine === 'mongodb') {
      const doc = await InterviewTemplateModel.create(input);
      return toPlainDoc<InterviewTemplate>(doc);
    }
    const ts = nowIso();
    const record: InterviewTemplate = { ...input, id: generateId(), createdAt: ts, updatedAt: ts };
    localState.templates.unshift(record);
    persistLocalSnapshot();
    return record;
  },

  async updateTemplate(
    id: string,
    patch: Partial<Omit<InterviewTemplate, 'id' | 'createdAt' | 'updatedAt'>>
  ): Promise<InterviewTemplate | null> {
    if (activeEngine === 'mongodb') {
      if (!isValidObjectId(id)) return null;
      const doc = await InterviewTemplateModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? toPlainDoc<InterviewTemplate>(doc) : null;
    }
    const idx = localState.templates.findIndex((t) => t.id === id);
    if (idx === -1) return null;
    localState.templates[idx] = { ...localState.templates[idx], ...patch, updatedAt: nowIso() };
    persistLocalSnapshot();
    return localState.templates[idx];
  },

  async deleteTemplate(id: string): Promise<boolean> {
    if (activeEngine === 'mongodb') {
      if (!isValidObjectId(id)) return false;
      const res = await InterviewTemplateModel.findByIdAndDelete(id);
      return Boolean(res);
    }
    const before = localState.templates.length;
    localState.templates = localState.templates.filter((t) => t.id !== id);
    if (localState.templates.length === before) return false;
    persistLocalSnapshot();
    return true;
  },
};
