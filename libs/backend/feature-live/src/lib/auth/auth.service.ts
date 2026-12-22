import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { PrismaService } from '@live-languages-teacher/data-access-prisma';
import {
  displayNameFromEmail,
  isValidEmail,
  normalizeEmail,
  signAuthToken,
  verifyAuthToken,
} from './auth-token.util';

export interface AuthUserDto {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
}

export interface AuthSessionResult {
  user: AuthUserDto;
  token: string;
}

interface GoogleTokenResponse {
  access_token?: string;
}

interface GoogleUserInfo {
  email?: string;
  name?: string;
  picture?: string;
  email_verified?: boolean;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(private readonly prisma: PrismaService) {}

  async signInWithEmail(rawEmail: string): Promise<AuthSessionResult> {
    const email = normalizeEmail(rawEmail || '');
    if (!isValidEmail(email)) {
      throw new BadRequestException('Please enter a valid email address.');
    }

    const user = await this.prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        name: displayNameFromEmail(email),
        password: '',
      },
      select: { id: true, email: true, name: true, avatarUrl: true },
    });

    const avatarUrl = user.avatarUrl ?? null;
    return {
      user: { ...user, avatarUrl },
      token: signAuthToken(user.id, user.email, avatarUrl),
    };
  }

  getGoogleAuthUrl(): string | null {
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    if (!clientId) return null;

    const redirectUri =
      process.env.GOOGLE_CALLBACK_URL?.trim() ||
      'http://localhost:3000/api/auth/google/callback';

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'offline',
      prompt: 'select_account',
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  getFrontendUrl(): string {
    return (
      process.env.FRONTEND_URL?.trim() || 'http://localhost:4200'
    ).replace(/\/+$/, '');
  }

  async handleGoogleCallback(code: string): Promise<AuthSessionResult> {
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
    if (!clientId || !clientSecret) {
      throw new BadRequestException('Google OAuth is not configured.');
    }

    const redirectUri =
      process.env.GOOGLE_CALLBACK_URL?.trim() ||
      'http://localhost:3000/api/auth/google/callback';

    const tokenRes = await axios.post<GoogleTokenResponse>(
      'https://oauth2.googleapis.com/token',
      new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }).toString(),
      {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 10000,
      },
    );

    const accessToken = tokenRes.data?.access_token;
    if (!accessToken) {
      throw new BadRequestException('Google token exchange failed.');
    }

    const profileRes = await axios.get<GoogleUserInfo>(
      'https://www.googleapis.com/oauth2/v3/userinfo',
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        timeout: 10000,
      },
    );

    const email = normalizeEmail(profileRes.data?.email || '');
    if (!isValidEmail(email)) {
      throw new BadRequestException('Google account did not return an email.');
    }

    const name = profileRes.data?.name?.trim() || displayNameFromEmail(email);
    const avatarUrl = profileRes.data?.picture?.trim() || null;

    const user = await this.prisma.user.upsert({
      where: { email },
      update: { name, ...(avatarUrl ? { avatarUrl } : {}) },
      create: { email, name, password: '', avatarUrl },
      select: { id: true, email: true, name: true, avatarUrl: true },
    });

    const resolvedAvatar = avatarUrl ?? user.avatarUrl ?? null;
    this.logger.log(`Google OAuth sign-in: ${user.email}`);
    return {
      user: { ...user, avatarUrl: resolvedAvatar },
      token: signAuthToken(user.id, user.email, resolvedAvatar),
    };
  }

  async getUserFromToken(token: string | null): Promise<AuthUserDto | null> {
    if (!token) return null;
    const payload = verifyAuthToken(token);
    if (!payload) return null;

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true, avatarUrl: true },
    });
    return user
      ? { ...user, avatarUrl: user.avatarUrl ?? payload.avatarUrl ?? null }
      : null;
  }
}
