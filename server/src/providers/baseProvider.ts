import type { QuestionPromptContext } from '../prompts/interviewerPrompt.ts';
import type { EvaluationPromptContext } from '../prompts/evaluatorPrompt.ts';
import type { ReportPromptContext } from '../prompts/reportPrompt.ts';
import type {
  AIEvaluationOutput,
  AIQuestionOutput,
  AIReportOutput,
} from '../validators/schemas.ts';

export interface AIProvider {
  readonly name: string;
  generateQuestion(context: QuestionPromptContext): Promise<AIQuestionOutput>;
  evaluateAnswer(context: EvaluationPromptContext): Promise<AIEvaluationOutput>;
  generateReport(context: ReportPromptContext): Promise<AIReportOutput>;
}

export function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('Empty response received from AI provider.');
  }
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
  return JSON.parse(candidate);
}

export async function withRetry<T>(
  operation: () => Promise<T>,
  attempts = 2,
  delayMs = 600
): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await operation();
    } catch (err) {
      lastError = err;
      const message = err instanceof Error ? err.message : String(err);
      // Do not retry auth/key errors or invalid argument errors
      if (/401|403|API_KEY_INVALID|PERMISSION_DENIED|400|INVALID_ARGUMENT/i.test(message)) {
        break;
      }
      if (i < attempts - 1) {
        await new Promise((r) => setTimeout(r, delayMs * (i + 1)));
      }
    }
  }
  throw lastError;
}
