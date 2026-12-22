import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { LucideMail } from '@lucide/angular';
import { AuthService } from './services/auth.service';
import { LoginCollageComponent } from './login-collage.component';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Floating login dialog card (Email + Google OAuth). */
@Component({
  selector: 'app-login-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block w-full max-w-[400px]' },
  imports: [LoginCollageComponent, LucideMail],
  template: `
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-dialog-title"
      (keydown.escape)="closed.emit()"
      class="w-full overflow-hidden rounded-2xl border border-base-300 bg-base-200 text-base-content shadow-xl"
    >
      <app-login-collage (closed)="closed.emit()" />

      <div class="px-6 py-6">
        @if (auth.user(); as currentUser) {
          <div class="space-y-5">
            <div class="flex items-center gap-3">
              @if (currentUser.avatarUrl && !avatarFailed()) {
                <img
                  [src]="currentUser.avatarUrl"
                  [alt]="currentUser.name"
                  referrerpolicy="no-referrer"
                  (error)="avatarFailed.set(true)"
                  class="h-10 w-10 shrink-0 rounded-full border border-base-300 object-cover"
                />
              } @else {
                <span
                  class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-base-300 bg-base-100 text-sm font-medium text-base-content"
                  aria-hidden="true"
                >
                  {{
                    (currentUser.name || currentUser.email)
                      .charAt(0)
                      .toUpperCase()
                  }}
                </span>
              }
              <div class="min-w-0">
                <h2
                  id="login-dialog-title"
                  class="truncate text-base font-medium tracking-tight text-base-content"
                >
                  {{ currentUser.name }}
                </h2>
                <p class="truncate text-xs text-base-content/60">
                  {{ currentUser.email }}
                </p>
              </div>
            </div>

            <div class="flex flex-col gap-2">
              <button
                type="button"
                (click)="authenticated.emit()"
                class="flex h-11 w-full cursor-pointer items-center justify-center rounded-lg bg-base-content px-4 text-sm font-medium text-base-100 transition-colors hover:bg-base-content/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary"
              >
                Continue to chat
              </button>
              <button
                type="button"
                (click)="auth.logout()"
                class="flex h-10 w-full cursor-pointer items-center justify-center rounded-lg border border-base-300 bg-base-100 px-4 text-sm text-base-content/75 transition-colors hover:bg-base-300/60 hover:text-base-content focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary"
              >
                Sign out
              </button>
            </div>
          </div>
        } @else {
          <div>
            <h2
              id="login-dialog-title"
              class="text-xl font-medium tracking-tight text-base-content"
            >
              Sign in to Live Teacher
            </h2>
            <p class="mt-1.5 text-sm leading-relaxed text-base-content/60">
              Continue with Google or your email address
            </p>
          </div>

          @if (oauthErrorMessage()) {
            <p
              role="alert"
              class="mt-4 rounded-lg border border-error/30 bg-error/10 px-3 py-2 text-xs text-error"
            >
              {{ oauthErrorMessage() }}
            </p>
          }

          @if (auth.backendError()) {
            <div
              role="alert"
              class="mt-4 flex items-center justify-between gap-3 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning"
            >
              <span
                >Auth server unreachable. Start the backend on port 3000.</span
              >
              <button
                type="button"
                (click)="auth.refreshSession()"
                class="shrink-0 cursor-pointer rounded-md border border-warning/40 px-2 py-1 font-medium hover:bg-warning/15"
              >
                Retry
              </button>
            </div>
          }

          <div class="mt-5 space-y-4">
            <button
              type="button"
              [disabled]="!auth.googleEnabled()"
              (click)="auth.startGoogleOAuth()"
              class="flex h-11 w-full cursor-pointer items-center justify-between rounded-lg border border-base-300 bg-base-100 px-4 text-sm font-medium text-base-content transition-colors hover:bg-base-300/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span class="flex items-center gap-2.5">
                <svg
                  class="h-4 w-4 shrink-0"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>{{
                  auth.googleEnabled()
                    ? 'Continue with Google'
                    : 'Google sign-in unavailable'
                }}</span>
              </span>
              @if (
                auth.googleEnabled() && auth.lastUsedProvider() === 'google'
              ) {
                <span class="font-mono text-xs text-base-content/50">
                  Last used
                </span>
              }
            </button>

            <div class="flex items-center gap-3">
              <div class="h-px flex-1 bg-base-300"></div>
              <span class="text-xs text-base-content/45">or</span>
              <div class="h-px flex-1 bg-base-300"></div>
            </div>

            <form (submit)="onSubmit($event)" novalidate class="space-y-3">
              <label class="relative block">
                <span class="sr-only">Email address</span>
                <svg
                  lucideMail
                  class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-base-content/45"
                  aria-hidden="true"
                ></svg>
                <input
                  #emailInput
                  type="email"
                  autocomplete="email"
                  placeholder="you@example.com"
                  [disabled]="auth.submittingEmail()"
                  [attr.aria-invalid]="activeError() ? 'true' : null"
                  [attr.aria-describedby]="
                    activeError() ? 'login-email-error' : null
                  "
                  class="h-11 w-full rounded-lg border border-base-300 bg-base-100 pr-4 pl-10 text-sm text-base-content placeholder:opacity-40 focus:border-secondary focus:outline-none disabled:opacity-60"
                  [value]="email()"
                  (input)="onEmailInput($any($event.target).value)"
                />
              </label>

              <button
                type="submit"
                [disabled]="!canSubmitEmail() || auth.submittingEmail()"
                class="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-base-content px-4 text-sm font-medium text-base-100 transition-colors hover:bg-base-content/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary disabled:cursor-not-allowed disabled:bg-base-300 disabled:text-base-content/45"
              >
                <span>{{
                  auth.submittingEmail() ? 'Signing in…' : 'Continue with email'
                }}</span>
                @if (
                  !auth.submittingEmail() && auth.lastUsedProvider() === 'email'
                ) {
                  <span class="font-mono text-xs opacity-65">· Last used</span>
                }
              </button>

              @if (activeError(); as errMsg) {
                <p
                  id="login-email-error"
                  role="alert"
                  class="text-xs text-error"
                >
                  {{ errMsg }}
                </p>
              }
            </form>
          </div>
        }
      </div>
    </div>
  `,
})
export class LoginDialogComponent {
  readonly auth = inject(AuthService);

  readonly oauthErrorMessage = input<string | null>(null);
  readonly closed = output<void>();
  readonly authenticated = output<void>();

  private readonly emailInputRef =
    viewChild<ElementRef<HTMLInputElement>>('emailInput');

  readonly email = signal('');
  readonly localError = signal<string | null>(null);
  readonly avatarFailed = signal(false);

  readonly canSubmitEmail = computed(() =>
    EMAIL_REGEX.test(this.email().trim()),
  );

  readonly activeError = computed(
    () => this.localError() || this.auth.emailError(),
  );

  constructor() {
    this.auth.ensureLoaded();

    afterNextRender(() => {
      this.emailInputRef()?.nativeElement.focus();
    });

    effect(() => {
      this.auth.user()?.avatarUrl;
      this.avatarFailed.set(false);
    });
  }

  onEmailInput(value: string): void {
    this.email.set(value);
    if (this.localError()) this.localError.set(null);
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    this.submitEmail();
  }

  submitEmail(): void {
    if (!this.canSubmitEmail()) {
      this.localError.set('Please enter a valid email address.');
      return;
    }
    this.localError.set(null);
    this.auth.signInWithEmail(this.email(), () => {
      this.authenticated.emit();
    });
  }
}
