import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from './services/auth.service';
import { LoginDialogComponent } from './login-dialog.component';

/** Standalone /login route hosting the Craftwork-style floating dialog. */
@Component({
  selector: 'app-login-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LoginDialogComponent],
  template: `
    <div
      class="flex min-h-screen items-center justify-center bg-base-100 p-4 text-base-content"
    >
      <app-login-dialog
        [oauthErrorMessage]="oauthErrorMessage()"
        (closed)="goHome()"
        (authenticated)="goChat()"
      />
    </div>
  `,
})
export class LoginPageComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly oauthErrorMessage = signal<string | null>(null);

  constructor() {
    const params = this.route.snapshot.queryParamMap;
    if (params.get('auth') === 'success') {
      this.auth.markGoogleSuccess();
      void this.router.navigateByUrl('/chat');
    } else if (params.get('error') === 'google_not_configured') {
      this.oauthErrorMessage.set(
        'Google OAuth is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env.',
      );
    } else if (params.get('error') === 'google_oauth_failed') {
      this.oauthErrorMessage.set(
        'Google sign-in failed. Please try again or use email.',
      );
    }

    effect(() => {
      if (this.auth.isAuthenticated() && params.get('auth') === 'success') {
        void this.router.navigateByUrl('/chat');
      }
    });
  }

  goHome(): void {
    void this.router.navigateByUrl('/home');
  }

  goChat(): void {
    void this.router.navigateByUrl('/chat');
  }
}
