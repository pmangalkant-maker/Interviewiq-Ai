import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.ts';
import { repository } from '../db/repository.ts';
import { ApiError } from '../utils/ApiError.ts';
import { signAuthToken } from '../middleware/authMiddleware.ts';
import { sanitizeUser, type ExperienceLevel, type PublicUser } from '../types/domain.ts';

function hashResetToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export const authService = {
  async register(input: {
    name: string;
    email: string;
    password: string;
    targetRole?: string;
    experienceLevel?: ExperienceLevel;
  }): Promise<{ user: PublicUser; token: string }> {
    const existing = await repository.findUserByEmail(input.email);
    if (existing) {
      throw new ApiError(409, 'An account with this email already exists.', 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const created = await repository.createUser({
      name: input.name,
      email: input.email.toLowerCase(),
      passwordHash,
      role: 'candidate',
      education: '',
      skills: [],
      targetRole: input.targetRole || 'Full Stack Developer',
      experienceLevel: input.experienceLevel || 'Student / Fresher',
      preferredLanguage: 'English',
      careerGoal: '',
      resumeConsent: false,
      resume: null,
    });

    const token = signAuthToken({
      sub: created.id,
      role: created.role,
      email: created.email,
    });

    return { user: sanitizeUser(created), token };
  },

  async login(input: {
    email: string;
    password: string;
  }): Promise<{ user: PublicUser; token: string }> {
    const user = await repository.findUserByEmail(input.email);
    if (!user) {
      throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    const valid = await bcrypt.compare(input.password, user.passwordHash);
    if (!valid) {
      throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    const token = signAuthToken({
      sub: user.id,
      role: user.role,
      email: user.email,
    });

    return { user: sanitizeUser(user), token };
  },

  async requestPasswordReset(email: string): Promise<{ message: string; devResetToken?: string }> {
    const user = await repository.findUserByEmail(email);
    const genericMessage =
      'If an account matches that email, a password reset token has been generated.';
    if (!user) {
      return { message: genericMessage };
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = hashResetToken(rawToken);
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

    await repository.createPasswordResetToken({
      userId: user.id,
      tokenHash,
      expiresAt,
      used: false,
    });

    // No SMTP server configured by default: return token explicitly only outside production mailers
    return {
      message: genericMessage,
      ...(!env.isProduction ? { devResetToken: rawToken } : {}),
    };
  },

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const tokenHash = hashResetToken(token);
    const record = await repository.findPasswordResetByHash(tokenHash);
    if (!record || record.used) {
      throw new ApiError(400, 'Reset token is invalid or has already been used.', 'INVALID_RESET_TOKEN');
    }
    if (new Date(record.expiresAt).getTime() < Date.now()) {
      throw new ApiError(400, 'Reset token has expired. Request a new one.', 'EXPIRED_RESET_TOKEN');
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await repository.updateUser(record.userId, { passwordHash });
    await repository.markPasswordResetUsed(record.id);
  },

  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = await repository.findUserById(userId);
    if (!user) {
      throw new ApiError(404, 'User not found.', 'NOT_FOUND');
    }
    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      throw new ApiError(400, 'Current password is incorrect.', 'INVALID_PASSWORD');
    }
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await repository.updateUser(userId, { passwordHash });
  },

  async getAdminBootstrapStatus(): Promise<{
    hasAdmin: boolean;
    envPasscodeConfigured: boolean;
    canClaim: boolean;
  }> {
    const [adminCount, state] = await Promise.all([
      repository.countAdmins(),
      repository.getAdminBootstrapState(),
    ]);
    const envPasscodeConfigured = env.adminPasscode.length > 0;
    const hasAdmin = adminCount > 0 || state.claimed;
    return {
      hasAdmin,
      envPasscodeConfigured,
      canClaim: envPasscodeConfigured || !hasAdmin,
    };
  },

  async claimAdmin(
    currentUser: PublicUser | undefined,
    input: { password: string; name?: string; email?: string }
  ): Promise<{ user: PublicUser; token: string }> {
    const status = await this.getAdminBootstrapStatus();

    // If ADMIN_PASSCODE is configured, it always overrides first-run claim
    if (status.envPasscodeConfigured) {
      const providedBuf = Buffer.from(input.password);
      const expectedBuf = Buffer.from(env.adminPasscode);
      const matches =
        providedBuf.length === expectedBuf.length &&
        crypto.timingSafeEqual(providedBuf, expectedBuf);
      if (!matches) {
        throw new ApiError(403, 'Invalid admin passcode.', 'INVALID_ADMIN_PASSCODE');
      }
      if (!currentUser) {
        throw new ApiError(401, 'Sign in first before elevating with the admin passcode.', 'UNAUTHENTICATED');
      }
      const updated = await repository.updateUser(currentUser.id, { role: 'admin' });
      if (!updated) throw new ApiError(404, 'User not found.', 'NOT_FOUND');
      const token = signAuthToken({ sub: updated.id, role: updated.role, email: updated.email });
      return { user: sanitizeUser(updated), token };
    }

    if (status.hasAdmin) {
      throw new ApiError(
        403,
        'Admin access has already been claimed on this instance.',
        'ADMIN_ALREADY_CLAIMED'
      );
    }

    if (currentUser) {
      // Require verification of current user's password OR set admin status cleanly when they re-enter password
      const dbUser = await repository.findUserById(currentUser.id);
      if (!dbUser) throw new ApiError(404, 'User not found.', 'NOT_FOUND');
      const passwordHash = await bcrypt.hash(input.password, 10);
      const matchesExisting = await bcrypt.compare(input.password, dbUser.passwordHash);
      const updated = await repository.updateUser(currentUser.id, {
        role: 'admin',
        ...(matchesExisting ? {} : { passwordHash }),
      });
      await repository.markAdminBootstrapClaimed();
      if (!updated) throw new ApiError(404, 'User not found.', 'NOT_FOUND');
      const token = signAuthToken({ sub: updated.id, role: updated.role, email: updated.email });
      return { user: sanitizeUser(updated), token };
    }

    if (!input.email || !input.name) {
      throw new ApiError(
        400,
        'Provide name, email, and password to initialize the first admin account.',
        'VALIDATION_ERROR'
      );
    }

    const existing = await repository.findUserByEmail(input.email);
    if (existing) {
      throw new ApiError(409, 'Email already registered. Sign in first to claim admin access.', 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const created = await repository.createUser({
      name: input.name,
      email: input.email.toLowerCase(),
      passwordHash,
      role: 'admin',
      education: '',
      skills: [],
      targetRole: 'Platform Administrator',
      experienceLevel: '5+ Years',
      preferredLanguage: 'English',
      careerGoal: '',
      resumeConsent: false,
      resume: null,
    });
    await repository.markAdminBootstrapClaimed();

    const token = signAuthToken({ sub: created.id, role: created.role, email: created.email });
    return { user: sanitizeUser(created), token };
  },
};
