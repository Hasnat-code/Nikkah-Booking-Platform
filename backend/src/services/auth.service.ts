import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { IUser, UserModel } from '../models/User.model';
import { AppError } from '../utils/AppError';
import { encryptCnic, maskCnic } from '../utils/cnic';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface SafeUserView {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  cnicMasked?: string;
  role: IUser['role'];
  isActive: boolean;
}

function toSafeUser(user: IUser): SafeUserView {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    cnicMasked: user.cnicMasked,
    role: user.role,
    isActive: user.isActive
  };
}

export function issueTokens(user: IUser): AuthTokens {
  const payload = {
    sub: user._id.toString(),
    email: user.email,
    role: user.role,
    fullName: user.fullName
  };

  const accessToken = jwt.sign({ ...payload, type: 'access' }, env.JWT_ACCESS_SECRET, {
    expiresIn: '2h'
  });
  const refreshToken = jwt.sign({ ...payload, type: 'refresh' }, env.JWT_REFRESH_SECRET, {
    expiresIn: '7d'
  });

  return { accessToken, refreshToken };
}

export const authService = {
  async registerApplicant(input: {
    fullName: string;
    email: string;
    phone: string;
    cnic?: string;
    password: string;
  }): Promise<{ user: SafeUserView; tokens: AuthTokens }> {
    const existing = await UserModel.findOne({ email: input.email.toLowerCase() });
    if (existing) {
      throw new AppError(409, 'An account with this email already exists.', 'EMAIL_IN_USE');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = await UserModel.create({
      fullName: input.fullName,
      email: input.email.toLowerCase(),
      phone: input.phone,
      cnicEncrypted: input.cnic ? encryptCnic(input.cnic) : undefined,
      cnicMasked: input.cnic ? maskCnic(input.cnic) : undefined,
      passwordHash,
      role: 'Applicant',
      isActive: true
    });

    const tokens = issueTokens(user);
    return { user: toSafeUser(user), tokens };
  },

  async login(input: {
    email: string;
    password: string;
  }): Promise<{ user: SafeUserView; tokens: AuthTokens }> {
    const user = await UserModel.findOne({ email: input.email.toLowerCase() }).select(
      '+passwordHash'
    );
    if (!user || !user.isActive) {
      throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    const matches = await bcrypt.compare(input.password, user.passwordHash);
    if (!matches) {
      throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    const tokens = issueTokens(user);
    return { user: toSafeUser(user), tokens };
  },

  async refresh(refreshToken: string): Promise<AuthTokens> {
    try {
      const decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as {
        sub: string;
        type: string;
      };
      if (decoded.type !== 'refresh') {
        throw new AppError(401, 'Invalid refresh token.', 'INVALID_REFRESH_TOKEN');
      }
      const user = await UserModel.findById(decoded.sub);
      if (!user || !user.isActive) {
        throw new AppError(401, 'Account is inactive or missing.', 'UNAUTHORIZED');
      }
      return issueTokens(user);
    } catch {
      throw new AppError(401, 'Invalid or expired refresh token.', 'INVALID_REFRESH_TOKEN');
    }
  },

  async getMe(userId: string): Promise<SafeUserView> {
    const user = await UserModel.findById(userId);
    if (!user) {
      throw new AppError(404, 'User not found.', 'USER_NOT_FOUND');
    }
    return toSafeUser(user);
  }
};
