export type UserRole = 'candidate' | 'admin';
export type InterviewType = 'Technical' | 'HR' | 'Behavioral' | 'Coding';
export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type InterviewLanguage = 'English' | 'Hindi' | 'Hinglish';
export type ExperienceLevel = 'Student / Fresher' | '0-2 Years' | '2-5 Years' | '5+ Years';
export type InterviewStatus =
  | 'created'
  | 'in_progress'
  | 'paused'
  | 'completed'
  | 'abandoned'
  | 'report_generated';

export interface ResumeHighlights {
  skills: string[];
  projects: string[];
  experience: string[];
  education: string[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  education: string;
  skills: string[];
  targetRole: string;
  experienceLevel: ExperienceLevel;
  preferredLanguage: InterviewLanguage;
  careerGoal: string;
  resumeConsent: boolean;
  hasResume: boolean;
  resumeSummary: {
    fileName: string;
    uploadedAt: string;
    charCount: number;
    highlights: ResumeHighlights;
  } | null;
  interviewCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Interview {
  id: string;
  userId: string;
  targetRole: string;
  interviewType: InterviewType;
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
  overallScore: number | null;
  currentQuestionNumber: number;
  aiProvider: string;
  createdAt: string;
  updatedAt: string;
}

export interface InterviewQuestion {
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

export interface CriterionScores {
  technicalCorrectness: number;
  conceptualDepth: number;
  problemSolving: number;
  clarity: number;
  structure: number;
}

export interface AnswerEvaluation {
  score: number;
  criteria: CriterionScores;
  summary: string;
  didWell: string[];
  missingConcepts: string[];
  incorrectClaims: string[];
  evidence: string[];
  improvedAnswer: string;
  recommendedFollowUp: string;
  shouldFollowUp: boolean;
  confidence: number;
  feedback: string;
}

export interface Answer {
  id: string;
  interviewId: string;
  questionId: string;
  userId: string;
  answerText: string;
  score: number;
  evaluation?: AnswerEvaluation;
  feedback: string;
  followUpQuestion: string | null;
  submittedAt: string;
}

export interface InterviewReport {
  id: string;
  interviewId: string;
  userId: string;
  overallScore: number;
  overallPercent: number;
  technicalScore: number;
  problemSolvingScore: number;
  communicationScore: number;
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
  interviewType: InterviewType;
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
  interviewType: InterviewType;
  difficulty: DifficultyLevel;
  durationMinutes: number;
  questionCount: number;
  description: string;
  createdAt: string;
  updatedAt: string;
}
