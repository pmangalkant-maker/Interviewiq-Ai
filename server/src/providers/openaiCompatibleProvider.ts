import { ApiError } from '../utils/ApiError.ts';
import {
  buildInterviewerSystemInstruction,
  buildInterviewerUserPrompt,
  type QuestionPromptContext,
} from '../prompts/interviewerPrompt.ts';
import {
  buildEvaluatorSystemInstruction,
  buildEvaluatorUserPrompt,
  type EvaluationPromptContext,
} from '../prompts/evaluatorPrompt.ts';
import {
  buildReportSystemInstruction,
  buildReportUserPrompt,
  type ReportPromptContext,
} from '../prompts/reportPrompt.ts';
import {
  aiEvaluationOutputSchema,
  aiQuestionOutputSchema,
  aiReportOutputSchema,
  type AIEvaluationOutput,
  type AIQuestionOutput,
  type AIReportOutput,
} from '../validators/schemas.ts';
import { extractJsonObject, withRetry, type AIProvider } from './baseProvider.ts';

interface OpenAICompatConfig {
  name: 'openai' | 'groq';
  endpoint: string;
  apiKey: string;
  model: string;
}

export class OpenAICompatibleProvider implements AIProvider {
  readonly name: string;
  private config: OpenAICompatConfig;

  constructor(config: OpenAICompatConfig) {
    this.name = config.name;
    this.config = config;
  }

  private async runJsonPrompt(systemInstruction: string, userPrompt: string): Promise<unknown> {
    if (!this.config.apiKey) {
      throw new ApiError(
        503,
        `${this.name.toUpperCase()} AI provider is not configured.`,
        'AI_NOT_CONFIGURED'
      );
    }

    try {
      return await withRetry(async () => {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 30000);
        try {
          const response = await fetch(this.config.endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${this.config.apiKey}`,
            },
            body: JSON.stringify({
              model: this.config.model,
              response_format: { type: 'json_object' },
              messages: [
                { role: 'system', content: systemInstruction },
                { role: 'user', content: userPrompt },
              ],
            }),
            signal: controller.signal,
          });
          if (!response.ok) {
            throw new Error(`HTTP ${response.status} from ${this.name}`);
          }
          const payload = (await response.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const content = payload.choices?.[0]?.message?.content;
          if (!content) {
            throw new Error(`Empty output from ${this.name}`);
          }
          return extractJsonObject(content);
        } finally {
          clearTimeout(timeout);
        }
      });
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(
        502,
        `Could not reach ${this.name} AI service. Please try again.`,
        'AI_UPSTREAM_ERROR'
      );
    }
  }

  async generateQuestion(context: QuestionPromptContext): Promise<AIQuestionOutput> {
    const raw = await this.runJsonPrompt(
      buildInterviewerSystemInstruction(context) +
        '\nJSON keys required: questionText, category, difficulty, questionType, expectedConcepts (array), reasonForQuestion, isFollowUp (boolean), clarificationHint.',
      buildInterviewerUserPrompt(context)
    );
    const parsed = aiQuestionOutputSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ApiError(502, 'AI returned an invalid question payload.', 'AI_SCHEMA_ERROR');
    }
    return parsed.data;
  }

  async evaluateAnswer(context: EvaluationPromptContext): Promise<AIEvaluationOutput> {
    const raw = await this.runJsonPrompt(
      buildEvaluatorSystemInstruction(context) +
        '\nJSON keys required: technicalCorrectness, conceptualDepth, problemSolving, clarity, structure, summary, didWell, missingConcepts, incorrectClaims, evidence, feedback, improvedAnswer, recommendedFollowUp, shouldFollowUp, confidence.',
      buildEvaluatorUserPrompt(context)
    );
    const parsed = aiEvaluationOutputSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ApiError(502, 'AI returned an invalid evaluation payload.', 'AI_SCHEMA_ERROR');
    }
    return parsed.data;
  }

  async generateReport(context: ReportPromptContext): Promise<AIReportOutput> {
    const raw = await this.runJsonPrompt(
      buildReportSystemInstruction(context) +
        '\nJSON keys required: executiveSummary, communicationFeedback, strengths, weakAreas, recommendedTopics, improvementPlan (array of {day, focus, action, resourceHint}).',
      buildReportUserPrompt(context)
    );
    const parsed = aiReportOutputSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ApiError(502, 'AI returned an invalid report payload.', 'AI_SCHEMA_ERROR');
    }
    return parsed.data;
  }
}
