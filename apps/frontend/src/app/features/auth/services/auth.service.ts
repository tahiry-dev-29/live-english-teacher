import { HttpClient, httpResource } from '@angular/common/http';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  Injectable,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { CookieService } from 'ngx-cookie-service';
import { tap } from 'rxjs';
import { API_URLS } from '@shared/constants/api-config';
import { MemoryOwnerService } from '@features/user-data/services/memory-owner.service';
import { NotificationService } from '@features/user-data/services/notification.service';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
}

export type AuthProviderKind = 'google' | 'email';

interface AuthProviders {
  google: boolean;
  email: boolean;
}

interface AuthMeResponse {
  user: AuthUser | null;
  providers?: AuthProviders;
}

interface EmailIntent {
  email: string;
  attempt: number;
  onSuccess?: () => void;
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null;
}

function readHttpErrorMessage(err: unknown, fallback: string): string {
  const actual =
    err instanceof Error && 'cause' in err && err.cause !== undefined
      ? err.cause
      : err;
  if (isRecord(actual) && isRecord(actual['error'])) {
    const msg = actual['error']['message'];
    if (typeof msg === 'string' && msg.trim().length > 0) {
      return msg;
    }
  }
  return actual instanceof Error ? actual.message : fallback;
}

interface AuthSessionResponse {
  user: AuthUser;
  token: string;
}

const LAST_PROVIDER_COOKIE = 'auth_last_provider';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly cookies = inject(CookieService);
  private readonly owner = inject(MemoryOwnerService);
  private readonly notifications = inject(NotificationService);

  private readonly meGate = signal(0);
  private readonly emailIntent = signal<EmailIntent | undefined>(undefined);
  private readonly logoutIntent = signal<number | undefined>(undefined);
  private emailAttempt = 0;

  readonly user = signal<AuthUser | null>(null);
  readonly isAuthenticated = computed(() => this.user() !== null);
  readonly googleEnabled = signal(false);
  readonly backendError = computed(() => this.meResource.status() === 'error');
  readonly lastUsedProvider = signal<AuthProviderKind | null>(
    this.readLastProvider(),
  );

  private readonly meResource = httpResource<AuthMeResponse>(() =>
    this.meGate() > 0 ? { url: API_URLS.me, withCredentials: true } : undefined,
  );

  private readonly emailResource = rxResource<
    AuthSessionResponse,
    EmailIntent | undefined
  >({
    params: () => this.emailIntent(),
    stream: ({ params }) =>
      this.http
        .post<AuthSessionResponse>(
          API_URLS.email,
          { email: params?.email },
          { withCredentials: true },
        )
        .pipe(
          tap((res) => {
            this.applySignedInUser(res.user, 'email');
            params?.onSuccess?.();
          }),
        ),
  });

  private readonly logoutResource = rxResource<
    { ok: boolean },
    number | undefined
  >({
    params: () => this.logoutIntent(),
    stream: () =>
      this.http
        .post<{
          ok: boolean;
        }>(API_URLS.logout, {}, { withCredentials: true })
        .pipe(
          tap(() => {
            this.user.set(null);
            this.owner.ownerId.set(null);
            this.logoutIntent.set(undefined);
          }),
        ),
  });

  readonly submittingEmail = computed(() => this.emailResource.isLoading());
  readonly emailError = computed(() => {
    const err = this.emailResource.error();
    if (!err) return null;
    return readHttpErrorMessage(err, 'Unable to sign in with email.');
  });

  constructor() {
    this.scheduleIdleCheck();

    effect(() => {
      if (this.meResource.status() === 'error') {
        untracked(() => this.googleEnabled.set(false));
        return;
      }
      const res = this.meResource.value();
      if (!res) return;
      untracked(() => {
        this.user.set(res.user);
        this.owner.ownerId.set(res.user?.id ?? null);
        this.googleEnabled.set(res.providers?.google ?? false);
      });
    });
  }

  ensureLoaded(): void {
    if (this.meGate() === 0) {
      this.meGate.set(1);
    }
  }

  refreshSession(): void {
    this.meGate.update((v) => v + 1);
  }

  signInWithEmail(email: string, onSuccess?: () => void): void {
    this.emailAttempt += 1;
    this.emailIntent.set({
      email: email.trim(),
      attempt: this.emailAttempt,
      onSuccess,
    });
  }

  startGoogleOAuth(): void {
    if (!this.googleEnabled() || this.backendError()) return;
    this.saveLastProvider('google');
    if (typeof window !== 'undefined') {
      window.location.assign(API_URLS.google);
    }
  }

  logout(): void {
    this.logoutIntent.update((v) => (v ?? 0) + 1);
  }

  markGoogleSuccess(): void {
    this.saveLastProvider('google');
    this.refreshSession();
    this.notifications.success('Signed in with Google.');
  }

  private applySignedInUser(user: AuthUser, provider: AuthProviderKind): void {
    this.user.set(user);
    this.owner.ownerId.set(user.id);
    this.saveLastProvider(provider);
    this.notifications.success(`Signed in as ${user.email}`);
  }

  private scheduleIdleCheck(): void {
    if (typeof window === 'undefined') return;
    const run = () => this.ensureLoaded();
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(run, { timeout: 1500 });
    } else {
      setTimeout(run, 1000);
    }
  }

  private readLastProvider(): AuthProviderKind | null {
    const raw = this.cookies.get(LAST_PROVIDER_COOKIE);
    return raw === 'google' || raw === 'email' ? raw : null;
  }

  private saveLastProvider(provider: AuthProviderKind): void {
    this.lastUsedProvider.set(provider);
    this.cookies.set(LAST_PROVIDER_COOKIE, provider, 30, '/');
  }
}
