import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.ts';
import { ApiError } from '../utils/ApiError.ts';
import {
  buildInterviewerSystemInstruction,
  buildInterviewerUserPrompt,
  INTERVIEWER_JSON_SCHEMA,
  type QuestionPromptContext,
} from '../prompts/interviewerPrompt.ts';
import {
  buildEvaluatorSystemInstruction,
  buildEvaluatorUserPrompt,
  EVALUATOR_JSON_SCHEMA,
  type EvaluationPromptContext,
} from '../prompts/evaluatorPrompt.ts';
import {
  buildReportSystemInstruction,
  buildReportUserPrompt,
  REPORT_JSON_SCHEMA,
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

let sharedClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!env.geminiApiKey) {
    throw new ApiError(
      503,
      'Gemini AI provider is not configured. Add GEMINI_API_KEY in Settings > Secrets.',
      'AI_NOT_CONFIGURED'
    );
  }
  if (!sharedClient) {
    sharedClient = new GoogleGenAI({
      apiKey: env.geminiApiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return sharedClient;
}

function mapGeminiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  const msg = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|PERMISSION_DENIED|403|401/i.test(msg)) {
    return new ApiError(
      502,
      'AI provider rejected the configured API key. Please verify GEMINI_API_KEY in Settings > Secrets.',
      'AI_AUTH_ERROR'
    );
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(msg)) {
    return new ApiError(
      429,
      'AI provider rate limit or quota reached. Please wait a moment and retry.',
      'AI_RATE_LIMIT'
    );
  }
  return new ApiError(
    502,
    'The AI service could not complete this request right now. Please try again.',
    'AI_UPSTREAM_ERROR'
  );
}

export class GeminiProvider implements AIProvider {
  readonly name = 'gemini';

  private async runStructured(
    systemInstruction: string,
    prompt: string,
    schema: Record<string, unknown>
  ): Promise<unknown> {
    const ai = getGeminiClient();
    const model = env.geminiModel || 'gemini-helium';
    try {
      return await withRetry(async () => {
        const interaction = await ai.interactions.create({
          model,
          input: prompt,
          system_instruction: systemInstruction,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema,
          },
          store: false,
        });
        const text = interaction.output_text;
        if (!text) {
          throw new Error('AI returned an empty text output.');
        }
        return extractJsonObject(text);
      });
    } catch (err) {
      throw mapGeminiError(err);
    }
  }

  async generateQuestion(context: QuestionPromptContext): Promise<AIQuestionOutput> {
    const raw = await this.runStructured(
      buildInterviewerSystemInstruction(context),
      buildInterviewerUserPrompt(context),
      INTERVIEWER_JSON_SCHEMA
    );
    const parsed = aiQuestionOutputSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ApiError(
        502,
        'AI returned an unexpected question format. Please retry generating the question.',
        'AI_SCHEMA_ERROR'
      );
    }
    return parsed.data;
  }

  async evaluateAnswer(context: EvaluationPromptContext): Promise<AIEvaluationOutput> {
    const raw = await this.runStructured(
      buildEvaluatorSystemInstruction(context),
      buildEvaluatorUserPrompt(context),
      EVALUATOR_JSON_SCHEMA
    );
    const parsed = aiEvaluationOutputSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ApiError(
        502,
        'AI returned an unexpected evaluation format. Your answer is safe — please retry.',
        'AI_SCHEMA_ERROR'
      );
    }
    return parsed.data;
  }

  async generateReport(context: ReportPromptContext): Promise<AIReportOutput> {
    const raw = await this.runStructured(
      buildReportSystemInstruction(context),
      buildReportUserPrompt(context),
      REPORT_JSON_SCHEMA
    );
    const parsed = aiReportOutputSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ApiError(
        502,
        'AI returned an unexpected report format. Please retry report generation.',
        'AI_SCHEMA_ERROR'
      );
    }
    return parsed.data;
  }
}
