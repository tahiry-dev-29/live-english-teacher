import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { PrismaService } from '@live-languages-teacher/data-access-prisma';
import { AuthService } from './auth.service.ts';
import { verifyAuthToken } from './auth-token.util.ts';

function createPrismaUserDouble() {
  const users = new Map<
    string,
    { id: string; email: string; name: string; avatarUrl: string | null }
  >();
  let seq = 1;
  return {
    user: {
      upsert: async ({
        where,
        create,
        update,
      }: {
        where: { email: string };
        create: { email: string; name: string; avatarUrl?: string | null };
        update: { name?: string; avatarUrl?: string | null };
      }) => {
        const existing = users.get(where.email);
        if (existing) {
          if (update.name) existing.name = update.name;
          if (update.avatarUrl !== undefined)
            existing.avatarUrl = update.avatarUrl;
          return existing;
        }
        const row = {
          id: `user-${seq++}`,
          email: create.email,
          name: create.name,
          avatarUrl: create.avatarUrl ?? null,
        };
        users.set(where.email, row);
        return row;
      },
      findUnique: async ({ where }: { where: { id: string } }) => {
        for (const u of users.values()) {
          if (u.id === where.id) return u;
        }
        return null;
      },
    },
  } as unknown as PrismaService;
}

describe('AuthService', () => {
  it('signs in with a valid email, normalizes case, and issues a verifiable token', async () => {
    const service = new AuthService(createPrismaUserDouble());
    const result = await service.signInWithEmail('  Alice.Smith@Example.COM ');

    assert.equal(result.user.email, 'alice.smith@example.com');
    assert.equal(result.user.name, 'alice smith');

    const payload = verifyAuthToken(result.token);
    assert.ok(payload);
    assert.equal(payload.sub, result.user.id);

    const loaded = await service.getUserFromToken(result.token);
    assert.deepEqual(loaded, { ...result.user, avatarUrl: null });
  });

  it('rejects an invalid email address', async () => {
    const service = new AuthService(createPrismaUserDouble());
    await assert.rejects(
      () => service.signInWithEmail('not-an-email'),
      /valid email/i,
    );
  });

  it('returns null Google OAuth URL when GOOGLE_CLIENT_ID is unset and builds URL when set', () => {
    const prevId = process.env.GOOGLE_CLIENT_ID;
    const prevCb = process.env.GOOGLE_CALLBACK_URL;
    try {
      delete process.env.GOOGLE_CLIENT_ID;
      const service = new AuthService(createPrismaUserDouble());
      assert.equal(service.getGoogleAuthUrl(), null);

      process.env.GOOGLE_CLIENT_ID = 'test-client-id';
      process.env.GOOGLE_CALLBACK_URL =
        'http://localhost:3000/api/auth/google/callback';
      const url = service.getGoogleAuthUrl();
      assert.ok(url);
      assert.match(
        url,
        /^https:\/\/accounts\.google\.com\/o\/oauth2\/v2\/auth/,
      );
      assert.match(url, /client_id=test-client-id/);
    } finally {
      if (prevId === undefined) delete process.env.GOOGLE_CLIENT_ID;
      else process.env.GOOGLE_CLIENT_ID = prevId;
      if (prevCb === undefined) delete process.env.GOOGLE_CALLBACK_URL;
      else process.env.GOOGLE_CALLBACK_URL = prevCb;
    }
  });
});
