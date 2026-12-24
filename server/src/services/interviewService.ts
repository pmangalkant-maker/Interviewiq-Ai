import { repository } from '../db/repository.ts';
import { getAIProvider } from '../providers/providerFactory.ts';
import { ApiError } from '../utils/ApiError.ts';
import { assertValidTransition, isSessionEditable } from '../utils/stateMachine.ts';
import {
  aggregateInterviewMetrics,
  computeWeightedAnswerScore,
  suggestNextDifficulty,
  type InterviewTypeKey,
} from '../utils/scoring.ts';
import type {
  AnswerEvaluation,
  AnswerRecord,
  DifficultyLevel,
  InterviewLanguage,
  InterviewQuestionRecord,
  InterviewRecord,
  ReportRecord,
} from '../types/domain.ts';

async function loadOwnedInterview(interviewId: string, userId: string): Promise<InterviewRecord> {
  const interview = await repository.findInterviewById(interviewId);
  if (!interview) {
    throw new ApiError(404, 'Interview session not found.', 'NOT_FOUND');
  }
  if (interview.userId !== userId) {
    throw new ApiError(403, 'You do not have access to this interview session.', 'FORBIDDEN');
  }
  return interview;
}

export const interviewService = {
  async startInterview(
    userId: string,
    config: {
      targetRole: string;
      interviewType: InterviewTypeKey;
      difficulty: DifficultyLevel;
      durationMinutes: number;
      language: InterviewLanguage;
      questionCount: number;
      resumeBased: boolean;
      practiceFeedbackMode: boolean;
    }
  ): Promise<{ interview: InterviewRecord; currentQuestion: InterviewQuestionRecord }> {
    const user = await repository.findUserById(userId);
    if (!user) {
      throw new ApiError(404, 'User account not found.', 'NOT_FOUND');
    }

    if (config.resumeBased && (!user.resume || !user.resume.extractedText)) {
      throw new ApiError(
        400,
        'Upload a PDF resume in your Profile before starting a resume-based interview.',
        'RESUME_REQUIRED'
      );
    }

    // Verify AI provider before creating session so we don't leave orphaned empty sessions on unconfigured AI
    const provider = getAIProvider();

    const aiQuestion = await provider.generateQuestion({
      targetRole: config.targetRole,
      interviewType: config.interviewType,
      difficulty: config.difficulty,
      language: config.language,
      experienceLevel: user.experienceLevel,
      skills: user.skills,
      questionNumber: 1,
      totalQuestions: config.questionCount,
      previousQuestions: [],
      resumeContext: config.resumeBased ? user.resume?.extractedText || null : null,
    });

    const now = new Date().toISOString();
    const interview = await repository.createInterview({
      userId,
      targetRole: config.targetRole,
      interviewType: config.interviewType,
      difficulty: config.difficulty,
      language: config.language,
      durationMinutes: config.durationMinutes,
      questionCount: config.questionCount,
      resumeBased: config.resumeBased,
      practiceFeedbackMode: config.practiceFeedbackMode,
      status: 'in_progress',
      startedAt: now,
      completedAt: null,
      elapsedSeconds: 0,
      overallScore: null,
      currentQuestionNumber: 1,
      aiProvider: provider.name,
    });

    const question = await repository.createQuestion({
      interviewId: interview.id,
      sequenceNumber: 1,
      questionText: aiQuestion.questionText,
      category: aiQuestion.category,
      difficulty: aiQuestion.difficulty,
      questionType: config.resumeBased ? 'resume' : aiQuestion.questionType,
      expectedConcepts: aiQuestion.expectedConcepts,
      reasonForQuestion: aiQuestion.reasonForQuestion,
      isFollowUp: false,
      clarificationHint: aiQuestion.clarificationHint || '',
      status: 'pending',
    });

    return { interview, currentQuestion: question };
  },

  async listUserInterviews(userId: string): Promise<InterviewRecord[]> {
    return repository.listInterviewsByUser(userId);
  },

  async getSessionState(
    interviewId: string,
    userId: string
  ): Promise<{
    interview: InterviewRecord;
    questions: InterviewQuestionRecord[];
    answers: Array<Omit<AnswerRecord, 'evaluation'> & { evaluation?: AnswerEvaluation }>;
    currentQuestion: InterviewQuestionRecord | null;
    hasReport: boolean;
  }> {
    const interview = await loadOwnedInterview(interviewId, userId);
    const [questions, rawAnswers, report] = await Promise.all([
      repository.listQuestionsByInterview(interview.id),
      repository.listAnswersByInterview(interview.id),
      repository.findReportByInterview(interview.id),
    ]);

    const showScores =
      interview.practiceFeedbackMode ||
      interview.status === 'completed' ||
      interview.status === 'report_generated';

    const answers = rawAnswers.map((a) => {
      if (showScores) return a;
      return {
        ...a,
        score: -1, // Hidden sentinel in assessment mode until completion
        feedback: '',
        evaluation: undefined,
      };
    });

    const pendingQuestion = questions.find((q) => q.status === 'pending') || null;
    const currentQuestion = pendingQuestion || questions[questions.length - 1] || null;

    return {
      interview,
      questions,
      answers,
      currentQuestion,
      hasReport: Boolean(report),
    };
  },

  async submitAnswer(
    interviewId: string,
    userId: string,
    input: { questionId: string; answerText: string; elapsedSeconds?: number }
  ): Promise<{
    answer: AnswerRecord;
    evaluationVisible: boolean;
    canGenerateNext: boolean;
    isLastQuestion: boolean;
  }> {
    const interview = await loadOwnedInterview(interviewId, userId);
    if (!isSessionEditable(interview.status)) {
      throw new ApiError(
        409,
        'This interview session is no longer accepting answers.',
        'SESSION_NOT_EDITABLE'
      );
    }

    const question = await repository.findQuestionById(input.questionId);
    if (!question || question.interviewId !== interview.id) {
      throw new ApiError(404, 'Question does not belong to this interview session.', 'NOT_FOUND');
    }

    // Prevent duplicate submission scoring
    const existingAnswer = await repository.findAnswerByQuestion(interview.id, question.id);
    if (existingAnswer) {
      throw new ApiError(
        409,
        'An answer has already been submitted for this question.',
        'DUPLICATE_ANSWER'
      );
    }

    const provider = getAIProvider();
    const allowFollowUp = question.sequenceNumber < interview.questionCount && !question.isFollowUp;

    const aiEval = await provider.evaluateAnswer({
      targetRole: interview.targetRole,
      interviewType: interview.interviewType,
      difficulty: question.difficulty,
      language: interview.language,
      questionText: question.questionText,
      category: question.category,
      expectedConcepts: question.expectedConcepts,
      answerText: input.answerText,
      allowFollowUp,
    });

    const criteria = {
      technicalCorrectness: aiEval.technicalCorrectness,
      conceptualDepth: aiEval.conceptualDepth,
      problemSolving: aiEval.problemSolving,
      clarity: aiEval.clarity,
      structure: aiEval.structure,
    };
    const weightedScore = computeWeightedAnswerScore(criteria, interview.interviewType);

    const evaluation: AnswerEvaluation = {
      score: weightedScore,
      criteria,
      summary: aiEval.summary,
      didWell: aiEval.didWell,
      missingConcepts: aiEval.missingConcepts,
      incorrectClaims: aiEval.incorrectClaims,
      evidence: aiEval.evidence,
      improvedAnswer: aiEval.improvedAnswer,
      recommendedFollowUp: aiEval.recommendedFollowUp,
      shouldFollowUp: allowFollowUp && aiEval.shouldFollowUp,
      confidence: aiEval.confidence,
      feedback: aiEval.feedback,
    };

    const answer = await repository.createAnswer({
      interviewId: interview.id,
      questionId: question.id,
      userId,
      answerText: input.answerText,
      score: weightedScore,
      evaluation,
      feedback: aiEval.feedback,
      followUpQuestion: evaluation.shouldFollowUp ? aiEval.recommendedFollowUp || null : null,
      submittedAt: new Date().toISOString(),
    });

    await repository.updateQuestion(question.id, { status: 'answered' });
    if (typeof input.elapsedSeconds === 'number') {
      await repository.updateInterview(interview.id, {
        elapsedSeconds: Math.max(interview.elapsedSeconds, input.elapsedSeconds),
      });
    }

    const isLastQuestion = question.sequenceNumber >= interview.questionCount;
    return {
      answer: interview.practiceFeedbackMode
        ? answer
        : {
            ...answer,
            score: -1,
            feedback: '',
            evaluation: undefined as unknown as AnswerEvaluation,
          },
      evaluationVisible: interview.practiceFeedbackMode,
      canGenerateNext: !isLastQuestion,
      isLastQuestion,
    };
  },

  async generateNextQuestion(
    interviewId: string,
    userId: string
  ): Promise<{ done: boolean; question: InterviewQuestionRecord | null }> {
    const interview = await loadOwnedInterview(interviewId, userId);
    if (!isSessionEditable(interview.status)) {
      throw new ApiError(409, 'Interview session is not active.', 'SESSION_NOT_EDITABLE');
    }

    const [questions, answers, user] = await Promise.all([
      repository.listQuestionsByInterview(interview.id),
      repository.listAnswersByInterview(interview.id),
      repository.findUserById(userId),
    ]);

    const pending = questions.find((q) => q.status === 'pending');
    if (pending) {
      return { done: false, question: pending };
    }

    if (questions.length >= interview.questionCount) {
      return { done: true, question: null };
    }

    const lastQuestion = questions[questions.length - 1];
    const lastAnswer = answers.find((a) => a.questionId === lastQuestion?.id);
    const provider = getAIProvider();

    const nextSeq = questions.length + 1;
    const aiQuestion = await provider.generateQuestion({
      targetRole: interview.targetRole,
      interviewType: interview.interviewType,
      difficulty: interview.difficulty,
      language: interview.language,
      experienceLevel: user?.experienceLevel || 'Student / Fresher',
      skills: user?.skills || [],
      questionNumber: nextSeq,
      totalQuestions: interview.questionCount,
      previousQuestions: questions.map((q) => ({
        questionText: q.questionText,
        category: q.category,
      })),
      latestAnswerSummary:
        lastQuestion && lastAnswer
          ? {
              questionText: lastQuestion.questionText,
              answerText: lastAnswer.answerText,
              score: lastAnswer.score,
              missingConcepts: lastAnswer.evaluation.missingConcepts,
              recommendedFollowUp: lastAnswer.evaluation.recommendedFollowUp,
              shouldFollowUp: lastAnswer.evaluation.shouldFollowUp && !lastQuestion.isFollowUp,
            }
          : undefined,
      resumeContext: interview.resumeBased ? user?.resume?.extractedText || null : null,
    });

    const createdQuestion = await repository.createQuestion({
      interviewId: interview.id,
      sequenceNumber: nextSeq,
      questionText: aiQuestion.questionText,
      category: aiQuestion.category,
      difficulty: aiQuestion.difficulty,
      questionType: aiQuestion.questionType,
      expectedConcepts: aiQuestion.expectedConcepts,
      reasonForQuestion: aiQuestion.reasonForQuestion,
      isFollowUp: aiQuestion.isFollowUp,
      clarificationHint: aiQuestion.clarificationHint || '',
      status: 'pending',
    });

    await repository.updateInterview(interview.id, { currentQuestionNumber: nextSeq });
    return { done: false, question: createdQuestion };
  },

  async updateSessionState(
    interviewId: string,
    userId: string,
    action: 'pause' | 'resume' | 'abandon',
    elapsedSeconds?: number
  ): Promise<InterviewRecord> {
    const interview = await loadOwnedInterview(interviewId, userId);
    const targetStatus =
      action === 'pause' ? 'paused' : action === 'resume' ? 'in_progress' : 'abandoned';
    assertValidTransition(interview.status, targetStatus);

    const updated = await repository.updateInterview(interview.id, {
      status: targetStatus,
      ...(typeof elapsedSeconds === 'number'
        ? { elapsedSeconds: Math.max(interview.elapsedSeconds, elapsedSeconds) }
        : {}),
      ...(targetStatus === 'abandoned' ? { completedAt: new Date().toISOString() } : {}),
    });
    if (!updated) throw new ApiError(404, 'Interview session not found.', 'NOT_FOUND');
    return updated;
  },

  async completeInterview(
    interviewId: string,
    userId: string,
    elapsedSeconds?: number
  ): Promise<{ interview: InterviewRecord; report: ReportRecord }> {
    const interview = await loadOwnedInterview(interviewId, userId);

    // Return existing report if already generated
    const existingReport = await repository.findReportByInterview(interview.id);
    if (existingReport && interview.status === 'report_generated') {
      return { interview, report: existingReport };
    }

    const [questions, answers, allUserInterviews] = await Promise.all([
      repository.listQuestionsByInterview(interview.id),
      repository.listAnswersByInterview(interview.id),
      repository.listInterviewsByUser(userId),
    ]);

    if (answers.length === 0) {
      throw new ApiError(
        400,
        'Submit at least one answer before completing the interview and generating a report.',
        'NO_ANSWERS_SUBMITTED'
      );
    }

    const questionMap = new Map(questions.map((q) => [q.id, q]));
    const aggregateInput = answers.map((a) => {
      const q = questionMap.get(a.questionId);
      return {
        score: a.score,
        criteria: a.evaluation.criteria,
        category: q?.category || 'General',
        correctConcepts: a.evaluation.didWell,
        missingConcepts: a.evaluation.missingConcepts,
      };
    });

    const aggregate = aggregateInterviewMetrics(aggregateInput);
    const previousCompleted = allUserInterviews.find(
      (i) => i.id !== interview.id && typeof i.overallScore === 'number'
    );

    const provider = getAIProvider();
    const answerBreakdown = answers
      .map((a) => {
        const q = questionMap.get(a.questionId);
        return {
          questionId: a.questionId,
          sequenceNumber: q?.sequenceNumber || 1,
          questionText: q?.questionText || 'Question',
          category: q?.category || 'General',
          isFollowUp: q?.isFollowUp || false,
          answerText: a.answerText,
          score: a.score,
          criteria: a.evaluation.criteria,
          summary: a.evaluation.summary,
          didWell: a.evaluation.didWell,
          missingConcepts: a.evaluation.missingConcepts,
          incorrectClaims: a.evaluation.incorrectClaims,
          evidence: a.evaluation.evidence,
          improvedAnswer: a.evaluation.improvedAnswer,
          feedback: a.evaluation.feedback,
        };
      })
      .sort((a, b) => a.sequenceNumber - b.sequenceNumber);

    const aiReport = await provider.generateReport({
      targetRole: interview.targetRole,
      interviewType: interview.interviewType,
      difficulty: interview.difficulty,
      language: interview.language,
      aggregate,
      questionEvaluations: answerBreakdown.map((b) => ({
        sequenceNumber: b.sequenceNumber,
        category: b.category,
        questionText: b.questionText,
        score: b.score,
        summary: b.summary,
        didWell: b.didWell,
        missingConcepts: b.missingConcepts,
        incorrectClaims: b.incorrectClaims,
      })),
      priorSessionScore: previousCompleted?.overallScore ?? null,
    });

    if (interview.status === 'in_progress' || interview.status === 'paused') {
      assertValidTransition(interview.status, 'completed');
    }

    const report = await repository.upsertReport({
      interviewId: interview.id,
      userId,
      overallScore: aggregate.overallScore,
      overallPercent: aggregate.overallPercent,
      technicalScore: aggregate.technicalScore,
      problemSolvingScore: aggregate.problemSolvingScore,
      communicationScore: aggregate.communicationScore,
      topicScores: aggregate.topicScores,
      strengths: aiReport.strengths,
      weakAreas: aiReport.weakAreas,
      topicGaps: aggregate.frequentGaps,
      communicationFeedback: aiReport.communicationFeedback,
      executiveSummary: aiReport.executiveSummary,
      suggestedNextDifficulty: suggestNextDifficulty(interview.difficulty, aggregate.overallScore),
      recommendedTopics: aiReport.recommendedTopics,
      improvementPlan: [...aiReport.improvementPlan].sort((a, b) => a.day - b.day),
      answerBreakdown,
      aiProvider: provider.name,
      generatedAt: new Date().toISOString(),
    });

    const updatedInterview = await repository.updateInterview(interview.id, {
      status: 'report_generated',
      completedAt: interview.completedAt || new Date().toISOString(),
      elapsedSeconds:
        typeof elapsedSeconds === 'number'
          ? Math.max(interview.elapsedSeconds, elapsedSeconds)
          : interview.elapsedSeconds,
      overallScore: aggregate.overallScore,
    });

    return {
      interview: updatedInterview || interview,
      report,
    };
  },

  async getReport(interviewId: string, userId: string): Promise<{
    interview: InterviewRecord;
    report: ReportRecord;
  }> {
    const interview = await loadOwnedInterview(interviewId, userId);
    const report = await repository.findReportByInterview(interview.id);
    if (!report) {
      throw new ApiError(
        404,
        'No report has been generated for this interview yet.',
        'REPORT_NOT_FOUND'
      );
    }
    return { interview, report };
  },

  async deleteInterview(interviewId: string, userId: string): Promise<void> {
    await loadOwnedInterview(interviewId, userId);
    await repository.deleteInterviewCascade(interviewId);
  },
};
