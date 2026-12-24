import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.ts';
import { repository } from '../db/repository.ts';
import { ApiError } from '../utils/ApiError.ts';
import type { PublicUser, UserRole } from '../types/domain.ts';
import { sanitizeUser } from '../types/domain.ts';

export interface AuthTokenPayload {
  sub: string;
  role: UserRole;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: PublicUser;
      authSource?: 'bearer' | 'cookie';
    }
  }
}

export function parseCookieHeader(cookieHeader?: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) result[key] = decodeURIComponent(val);
  }
  return result;
}

export function setAuthCookie(res: Response, token: string): void {
  const maxAgeSeconds = 7 * 24 * 60 * 60;
  // SameSite=None; Secure; Partitioned supports iframe preview & strict isolation
  const cookie = `${env.cookieName}=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; SameSite=None; Secure; Partitioned`;
  res.setHeader('Set-Cookie', cookie);
}

export function clearAuthCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${env.cookieName}=; Path=/; Max-Age=0; HttpOnly; SameSite=None; Secure; Partitioned`
  );
}

export function signAuthToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'] });
}

function isTrustedCookieOrigin(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') return true;

  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host || '';
  if (!origin || !host) return false;
  try {
    const originHost = new URL(origin).host;
    return originHost === host.split(',')[0].trim();
  } catch {
    return false;
  }
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    let token: string | null = null;
    let source: 'bearer' | 'cookie' = 'bearer';

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
      source = 'bearer';
    } else {
      const cookies = parseCookieHeader(req.headers.cookie);
      if (cookies[env.cookieName]) {
        token = cookies[env.cookieName];
        source = 'cookie';
      }
    }

    if (!token) {
      throw new ApiError(401, 'Authentication required. Please sign in.', 'UNAUTHENTICATED');
    }

    if (source === 'cookie' && !isTrustedCookieOrigin(req)) {
      throw new ApiError(403, 'Request origin verification failed.', 'CSRF_REJECTED');
    }

    let decoded: AuthTokenPayload;
    try {
      decoded = jwt.verify(token, env.jwtSecret) as AuthTokenPayload;
    } catch {
      throw new ApiError(401, 'Your session has expired. Please sign in again.', 'INVALID_TOKEN');
    }

    const user = await repository.findUserById(decoded.sub);
    if (!user) {
      throw new ApiError(401, 'Account no longer exists.', 'UNAUTHENTICATED');
    }

    req.user = sanitizeUser(user);
    req.authSource = source;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(role: UserRole) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new ApiError(401, 'Authentication required.', 'UNAUTHENTICATED'));
      return;
    }
    if (req.user.role !== role) {
      next(new ApiError(403, 'You do not have permission to access this resource.', 'FORBIDDEN'));
      return;
    }
    next();
  };
}
