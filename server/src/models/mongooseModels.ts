import mongoose, { Schema } from 'mongoose';

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['candidate', 'admin'], default: 'candidate', index: true },
    education: { type: String, default: '', maxlength: 240 },
    skills: { type: [String], default: [] },
    targetRole: { type: String, default: 'Full Stack Developer', maxlength: 120 },
    experienceLevel: {
      type: String,
      enum: ['Student / Fresher', '0-2 Years', '2-5 Years', '5+ Years'],
      default: 'Student / Fresher',
    },
    preferredLanguage: {
      type: String,
      enum: ['English', 'Hindi', 'Hinglish'],
      default: 'English',
    },
    careerGoal: { type: String, default: '', maxlength: 500 },
    resumeConsent: { type: Boolean, default: false },
    resume: {
      type: new Schema(
        {
          fileName: String,
          uploadedAt: String,
          charCount: Number,
          extractedText: String,
          highlights: {
            skills: [String],
            projects: [String],
            experience: [String],
            education: [String],
          },
        },
        { _id: false }
      ),
      default: null,
    },
  },
  { timestamps: true }
);

const InterviewSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    targetRole: { type: String, required: true, trim: true, maxlength: 120 },
    interviewType: {
      type: String,
      enum: ['Technical', 'HR', 'Behavioral', 'Coding'],
      required: true,
    },
    difficulty: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      required: true,
    },
    language: { type: String, enum: ['English', 'Hindi', 'Hinglish'], default: 'English' },
    durationMinutes: { type: Number, required: true, min: 15, max: 60 },
    questionCount: { type: Number, required: true, min: 3, max: 20 },
    resumeBased: { type: Boolean, default: false },
    practiceFeedbackMode: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['created', 'in_progress', 'paused', 'completed', 'abandoned', 'report_generated'],
      default: 'in_progress',
      index: true,
    },
    startedAt: { type: String, required: true },
    completedAt: { type: String, default: null },
    elapsedSeconds: { type: Number, default: 0, min: 0 },
    overallScore: { type: Number, default: null, min: 0, max: 10 },
    currentQuestionNumber: { type: Number, default: 1, min: 1 },
    aiProvider: { type: String, default: 'gemini' },
  },
  { timestamps: true }
);
InterviewSchema.index({ userId: 1, startedAt: -1 });

const InterviewQuestionSchema = new Schema(
  {
    interviewId: { type: String, required: true, index: true },
    sequenceNumber: { type: Number, required: true, min: 1 },
    questionText: { type: String, required: true },
    category: { type: String, required: true },
    difficulty: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      required: true,
    },
    questionType: {
      type: String,
      enum: ['core', 'follow_up', 'resume', 'coding', 'behavioral'],
      default: 'core',
    },
    expectedConcepts: { type: [String], default: [] },
    reasonForQuestion: { type: String, default: '' },
    isFollowUp: { type: Boolean, default: false },
    clarificationHint: { type: String, default: '' },
    status: { type: String, enum: ['pending', 'answered', 'skipped'], default: 'pending' },
  },
  { timestamps: true }
);
InterviewQuestionSchema.index({ interviewId: 1, sequenceNumber: 1 }, { unique: true });

const AnswerSchema = new Schema(
  {
    interviewId: { type: String, required: true, index: true },
    questionId: { type: String, required: true },
    userId: { type: String, required: true, index: true },
    answerText: { type: String, required: true },
    score: { type: Number, required: true, min: 0, max: 10 },
    evaluation: { type: Schema.Types.Mixed, required: true },
    feedback: { type: String, default: '' },
    followUpQuestion: { type: String, default: null },
    submittedAt: { type: String, required: true },
  },
  { timestamps: true }
);
AnswerSchema.index({ interviewId: 1, questionId: 1 }, { unique: true });

const ReportSchema = new Schema(
  {
    interviewId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    overallScore: { type: Number, required: true, min: 0, max: 10 },
    overallPercent: { type: Number, required: true, min: 0, max: 100 },
    technicalScore: { type: Number, required: true, min: 0, max: 10 },
    problemSolvingScore: { type: Number, required: true, min: 0, max: 10 },
    communicationScore: { type: Number, required: true, min: 0, max: 10 },
    topicScores: { type: [Schema.Types.Mixed], default: [] },
    strengths: { type: [String], default: [] },
    weakAreas: { type: [String], default: [] },
    topicGaps: { type: [String], default: [] },
    communicationFeedback: { type: String, default: '' },
    executiveSummary: { type: String, default: '' },
    suggestedNextDifficulty: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Intermediate',
    },
    recommendedTopics: { type: [String], default: [] },
    improvementPlan: { type: [Schema.Types.Mixed], default: [] },
    answerBreakdown: { type: [Schema.Types.Mixed], default: [] },
    aiProvider: { type: String, default: 'gemini' },
    generatedAt: { type: String, required: true },
  },
  { timestamps: true }
);

const QuestionBankSchema = new Schema(
  {
    targetRole: { type: String, required: true, index: true },
    interviewType: {
      type: String,
      enum: ['Technical', 'HR', 'Behavioral', 'Coding'],
      required: true,
    },
    difficulty: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      required: true,
    },
    category: { type: String, required: true },
    questionText: { type: String, required: true },
    expectedConcepts: { type: [String], default: [] },
  },
  { timestamps: true }
);

const InterviewTemplateSchema = new Schema(
  {
    name: { type: String, required: true },
    targetRole: { type: String, required: true },
    interviewType: {
      type: String,
      enum: ['Technical', 'HR', 'Behavioral', 'Coding'],
      required: true,
    },
    difficulty: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      required: true,
    },
    durationMinutes: { type: Number, required: true },
    questionCount: { type: Number, required: true },
    description: { type: String, default: '' },
  },
  { timestamps: true }
);

const PasswordResetTokenSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: String, required: true },
    used: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const AppMetaSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    value: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

export const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
export const InterviewModel =
  mongoose.models.Interview || mongoose.model('Interview', InterviewSchema);
export const InterviewQuestionModel =
  mongoose.models.InterviewQuestion ||
  mongoose.model('InterviewQuestion', InterviewQuestionSchema);
export const AnswerModel = mongoose.models.Answer || mongoose.model('Answer', AnswerSchema);
export const ReportModel = mongoose.models.Report || mongoose.model('Report', ReportSchema);
export const QuestionBankModel =
  mongoose.models.QuestionBank || mongoose.model('QuestionBank', QuestionBankSchema);
export const InterviewTemplateModel =
  mongoose.models.InterviewTemplate ||
  mongoose.model('InterviewTemplate', InterviewTemplateSchema);
export const PasswordResetTokenModel =
  mongoose.models.PasswordResetToken ||
  mongoose.model('PasswordResetToken', PasswordResetTokenSchema);
export const AppMetaModel = mongoose.models.AppMeta || mongoose.model('AppMeta', AppMetaSchema);
