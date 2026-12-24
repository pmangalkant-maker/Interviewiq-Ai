import type { InterviewStatus } from '../utils/stateMachine.ts';
import type { CriterionScores, InterviewTypeKey } from '../utils/scoring.ts';

export type UserRole = 'candidate' | 'admin';
export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type ExperienceLevel = 'Student / Fresher' | '0-2 Years' | '2-5 Years' | '5+ Years';
export type InterviewLanguage = 'English' | 'Hindi' | 'Hinglish';

export interface ResumeSummary {
  fileName: string;
  uploadedAt: string;
  charCount: number;
  extractedText: string;
  highlights: {
    skills: string[];
    projects: string[];
    experience: string[];
    education: string[];
  };
}

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  education: string;
  skills: string[];
  targetRole: string;
  experienceLevel: ExperienceLevel;
  preferredLanguage: InterviewLanguage;
  careerGoal: string;
  resumeConsent: boolean;
  resume: ResumeSummary | null;
  createdAt: string;
  updatedAt: string;
}

export type PublicUser = Omit<UserRecord, 'passwordHash' | 'resume'> & {
  hasResume: boolean;
  resumeSummary: {
    fileName: string;
    uploadedAt: string;
    charCount: number;
    highlights: ResumeSummary['highlights'];
  } | null;
};

export interface InterviewRecord {
  id: string;
  userId: string;
  targetRole: string;
  interviewType: InterviewTypeKey;
  difficulty: DifficultyLevel;
  language: InterviewLanguage;
  durationMinutes: number;
  questionCount: number;
  resumeBased: boolean;
  practiceFeedbackMode: boolean;
  status: InterviewStatus;
  startedAt: string;
  completedAt: string | null;
  elapsedSeconds: number;
  overallScore: number | null; // 0-10
  currentQuestionNumber: number;
  aiProvider: string;
  createdAt: string;
  updatedAt: string;
}

export interface InterviewQuestionRecord {
  id: string;
  interviewId: string;
  sequenceNumber: number;
  questionText: string;
  category: string;
  difficulty: DifficultyLevel;
  questionType: 'core' | 'follow_up' | 'resume' | 'coding' | 'behavioral';
  expectedConcepts: string[];
  reasonForQuestion: string;
  isFollowUp: boolean;
  clarificationHint?: string;
  status: 'pending' | 'answered' | 'skipped';
  createdAt: string;
}

export interface AnswerEvaluation {
  score: number; // 0-10 deterministic weighted score
  criteria: CriterionScores;
  summary: string;
  didWell: string[];
  missingConcepts: string[];
  incorrectClaims: string[];
  evidence: string[];
  improvedAnswer: string;
  recommendedFollowUp: string;
  shouldFollowUp: boolean;
  confidence: number; // 0-1
  feedback: string;
}

export interface AnswerRecord {
  id: string;
  interviewId: string;
  questionId: string;
  userId: string;
  answerText: string;
  score: number; // 0-10
  evaluation: AnswerEvaluation;
  feedback: string;
  followUpQuestion: string | null;
  submittedAt: string;
}

export interface ReportRecord {
  id: string;
  interviewId: string;
  userId: string;
  overallScore: number; // 0-10
  overallPercent: number; // 0-100
  technicalScore: number; // 0-10
  problemSolvingScore: number; // 0-10
  communicationScore: number; // 0-10
  topicScores: Array<{ topic: string; score: number; percent: number; questionCount: number }>;
  strengths: string[];
  weakAreas: string[];
  topicGaps: string[];
  communicationFeedback: string;
  executiveSummary: string;
  suggestedNextDifficulty: DifficultyLevel;
  recommendedTopics: string[];
  improvementPlan: Array<{ day: number; focus: string; action: string; resourceHint: string }>;
  answerBreakdown: Array<{
    questionId: string;
    sequenceNumber: number;
    questionText: string;
    category: string;
    isFollowUp: boolean;
    answerText: string;
    score: number;
    criteria: CriterionScores;
    summary: string;
    didWell: string[];
    missingConcepts: string[];
    incorrectClaims: string[];
    evidence: string[];
    improvedAnswer: string;
    feedback: string;
  }>;
  aiProvider: string;
  generatedAt: string;
}

export interface QuestionBankItem {
  id: string;
  targetRole: string;
  interviewType: InterviewTypeKey;
  difficulty: DifficultyLevel;
  category: string;
  questionText: string;
  expectedConcepts: string[];
  createdAt: string;
  updatedAt: string;
}

export interface InterviewTemplate {
  id: string;
  name: string;
  targetRole: string;
  interviewType: InterviewTypeKey;
  difficulty: DifficultyLevel;
  durationMinutes: number;
  questionCount: number;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface PasswordResetTokenRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  used: boolean;
  createdAt: string;
}

export interface AdminBootstrapState {
  claimed: boolean;
  claimedAt: string | null;
}

export function sanitizeUser(user: UserRecord): PublicUser {
  const { passwordHash: _pw, resume, ...rest } = user;
  return {
    ...rest,
    hasResume: Boolean(resume && resume.extractedText.length > 0),
    resumeSummary: resume
      ? {
          fileName: resume.fileName,
          uploadedAt: resume.uploadedAt,
          charCount: resume.charCount,
          highlights: resume.highlights,
        }
      : null,
  };
}
