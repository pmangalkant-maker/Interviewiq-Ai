import { env, resolveConfiguredProvider } from '../config/env.ts';
import { ApiError } from '../utils/ApiError.ts';
import type { AIProvider } from './baseProvider.ts';
import { GeminiProvider } from './geminiProvider.ts';
import { OpenAICompatibleProvider } from './openaiCompatibleProvider.ts';

export function getAIProvider(): AIProvider {
  const provider = resolveConfiguredProvider();
  if (provider === 'openai') {
    return new OpenAICompatibleProvider({
      name: 'openai',
      endpoint: 'https://api.openai.com/v1/chat/completions',
      apiKey: env.openaiApiKey,
      model: env.openaiModel,
    });
  }
  if (provider === 'groq') {
    return new OpenAICompatibleProvider({
      name: 'groq',
      endpoint: 'https://api.groq.com/openai/v1/chat/completions',
      apiKey: env.groqApiKey,
      model: env.groqModel,
    });
  }
  if (provider === 'gemini') {
    return new GeminiProvider();
  }
  throw new ApiError(
    503,
    'No AI provider is configured on the server. Set GEMINI_API_KEY, OPENAI_API_KEY, or GROQ_API_KEY.',
    'AI_NOT_CONFIGURED'
  );
}
