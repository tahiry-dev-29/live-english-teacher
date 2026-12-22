import { createHmac, timingSafeEqual } from 'node:crypto';

export interface AuthTokenPayload {
  sub: string;
  email: string;
  avatarUrl?: string | null;
  exp: number;
}

const DEFAULT_DEV_SECRET = 'live-english-teacher-dev-auth-secret';
const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function getSecret(): string {
  return process.env.AUTH_SECRET || DEFAULT_DEV_SECRET;
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function displayNameFromEmail(email: string): string {
  const local = email.split('@')[0] || 'Learner';
  return local.replace(/[._-]+/g, ' ').trim() || 'Learner';
}

export function signAuthToken(
  userId: string,
  email: string,
  avatarUrl?: string | null,
): string {
  const payload: AuthTokenPayload = {
    sub: userId,
    email,
    avatarUrl: avatarUrl ?? null,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url',
  );
  const sig = createHmac('sha256', getSecret())
    .update(body)
    .digest('base64url');
  return `${body}.${sig}`;
}

export function verifyAuthToken(token: string): AuthTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;

  const expected = createHmac('sha256', getSecret())
    .update(body)
    .digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(body, 'base64url').toString('utf8'),
    ) as AuthTokenPayload;
    if (!decoded.sub || !decoded.email || decoded.exp < Date.now()) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function extractTokenFromRequest(
  authHeader?: string,
  cookieHeader?: string,
): string | null {
  if (authHeader?.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === 'auth_token') {
      return decodeURIComponent(rest.join('='));
    }
  }
  return null;
}
