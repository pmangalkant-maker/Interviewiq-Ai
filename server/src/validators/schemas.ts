import { z } from 'zod';

export const interviewTypeSchema = z.enum(['Technical', 'HR', 'Behavioral', 'Coding']);
export const difficultySchema = z.enum(['Beginner', 'Intermediate', 'Advanced']);
export const languageSchema = z.enum(['English', 'Hindi', 'Hinglish']);
export const experienceLevelSchema = z.enum([
  'Student / Fresher',
  '0-2 Years',
  '2-5 Years',
  '5+ Years',
]);

// Auth validators
export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Enter a valid email address').max(200),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128),
  targetRole: z.string().trim().min(2).max(120).optional(),
  experienceLevel: experienceLevelSchema.optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(16, 'Invalid reset token'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
});

export const claimAdminSchema = z.object({
  password: z.string().min(8, 'Admin password must be at least 8 characters').max(128),
  email: z.string().trim().email().optional(),
  name: z.string().trim().min(2).max(120).optional(),
});

// Profile validator
export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  education: z.string().trim().max(240).optional(),
  skills: z.array(z.string().trim().min(1).max(60)).max(40).optional(),
  targetRole: z.string().trim().min(2).max(120).optional(),
  experienceLevel: experienceLevelSchema.optional(),
  preferredLanguage: languageSchema.optional(),
  careerGoal: z.string().trim().max(500).optional(),
  resumeConsent: z.boolean().optional(),
});

// Interview validators
export const startInterviewSchema = z.object({
  targetRole: z.string().trim().min(2, 'Target role is required').max(120),
  interviewType: interviewTypeSchema,
  difficulty: difficultySchema,
  durationMinutes: z.number().int().refine((v) => [15, 30, 45, 60].includes(v), {
    message: 'Duration must be 15, 30, 45, or 60 minutes',
  }),
  language: languageSchema.default('English'),
  questionCount: z.number().int().min(3).max(20),
  resumeBased: z.boolean().default(false),
  practiceFeedbackMode: z.boolean().default(false),
});

export const submitAnswerSchema = z.object({
  questionId: z.string().trim().min(1),
  answerText: z.string().trim().min(2, 'Please enter your answer before submitting').max(12000),
  elapsedSeconds: z.number().int().min(0).max(14400).optional(),
});

export const updateSessionStateSchema = z.object({
  action: z.enum(['pause', 'resume', 'abandon']),
  elapsedSeconds: z.number().int().min(0).max(14400).optional(),
});

// Admin validators
export const questionBankInputSchema = z.object({
  targetRole: z.string().trim().min(2).max(120),
  interviewType: interviewTypeSchema,
  difficulty: difficultySchema,
  category: z.string().trim().min(2).max(120),
  questionText: z.string().trim().min(10).max(1500),
  expectedConcepts: z.array(z.string().trim().min(1).max(120)).min(1).max(12),
});

export const templateInputSchema = z.object({
  name: z.string().trim().min(3).max(120),
  targetRole: z.string().trim().min(2).max(120),
  interviewType: interviewTypeSchema,
  difficulty: difficultySchema,
  durationMinutes: z.number().int().refine((v) => [15, 30, 45, 60].includes(v)),
  questionCount: z.number().int().min(3).max(20),
  description: z.string().trim().min(5).max(400),
});

// AI Structured Output Validators
export const aiQuestionOutputSchema = z.object({
  questionText: z.string().min(8).max(1600),
  category: z.string().min(2).max(120),
  difficulty: difficultySchema,
  questionType: z.enum(['core', 'follow_up', 'resume', 'coding', 'behavioral']),
  expectedConcepts: z.array(z.string().min(1).max(160)).min(2).max(8),
  reasonForQuestion: z.string().min(4).max(400),
  isFollowUp: z.boolean(),
  clarificationHint: z.string().max(400).optional().default(''),
});

export const aiEvaluationOutputSchema = z.object({
  technicalCorrectness: z.number().min(0).max(10),
  conceptualDepth: z.number().min(0).max(10),
  problemSolving: z.number().min(0).max(10),
  clarity: z.number().min(0).max(10),
  structure: z.number().min(0).max(10),
  summary: z.string().min(4).max(600),
  didWell: z.array(z.string().min(1).max(300)).max(8),
  missingConcepts: z.array(z.string().min(1).max(300)).max(8),
  incorrectClaims: z.array(z.string().min(1).max(300)).max(8),
  evidence: z.array(z.string().min(1).max(350)).max(8),
  feedback: z.string().min(10).max(1200),
  improvedAnswer: z.string().min(15).max(2500),
  recommendedFollowUp: z.string().max(600).default(''),
  shouldFollowUp: z.boolean().default(false),
  confidence: z.number().min(0).max(1).default(0.8),
});

export const aiReportOutputSchema = z.object({
  executiveSummary: z.string().min(15).max(1500),
  communicationFeedback: z.string().min(10).max(1200),
  strengths: z.array(z.string().min(2).max(300)).min(1).max(8),
  weakAreas: z.array(z.string().min(2).max(300)).min(1).max(8),
  recommendedTopics: z.array(z.string().min(2).max(160)).min(1).max(8),
  improvementPlan: z
    .array(
      z.object({
        day: z.number().int().min(1).max(7),
        focus: z.string().min(2).max(160),
        action: z.string().min(5).max(400),
        resourceHint: z.string().min(2).max(240),
      })
    )
    .min(3)
    .max(7),
});

export type AIQuestionOutput = z.infer<typeof aiQuestionOutputSchema>;
export type AIEvaluationOutput = z.infer<typeof aiEvaluationOutputSchema>;
export type AIReportOutput = z.infer<typeof aiReportOutputSchema>;
