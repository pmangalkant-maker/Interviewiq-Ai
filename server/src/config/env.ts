import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

// Ephemeral CSPRNG fallback keeps sessions secure in preview when JWT_SECRET is unset
const fallbackJwtSecret = crypto.randomBytes(32).toString('hex');

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT) || 3000,
  appUrl: process.env.APP_URL || '',
  clientUrl: process.env.CLIENT_URL || '',
  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  jwtSecret: (process.env.JWT_SECRET || '').trim() || fallbackJwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  adminPasscode: (process.env.ADMIN_PASSCODE || '').trim(),

  aiProvider: (process.env.AI_PROVIDER || '').trim().toLowerCase(),
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: (process.env.GEMINI_MODEL || 'gemini-helium').trim(),
  openaiApiKey: (process.env.OPENAI_API_KEY || '').trim(),
  openaiModel: (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim(),
  groqApiKey: (process.env.GROQ_API_KEY || '').trim(),
  groqModel: (process.env.GROQ_MODEL || 'llama-3.3-70b-versatile').trim(),

  cookieName: 'iq_session',
};

export type ActiveAIProviderName = 'gemini' | 'openai' | 'groq' | 'none';

export function resolveConfiguredProvider(): ActiveAIProviderName {
  if (env.aiProvider === 'openai' && env.openaiApiKey) return 'openai';
  if (env.aiProvider === 'groq' && env.groqApiKey) return 'groq';
  if (env.aiProvider === 'gemini' && env.geminiApiKey) return 'gemini';
  if (env.geminiApiKey) return 'gemini';
  if (env.openaiApiKey) return 'openai';
  if (env.groqApiKey) return 'groq';
  return 'none';
}
