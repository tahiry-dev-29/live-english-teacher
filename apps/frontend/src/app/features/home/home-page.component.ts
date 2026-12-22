import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LucideArrowRight, LucideLogIn } from '@lucide/angular';
import { AuthService } from '@features/auth/services/auth.service';
import { LoginDialogComponent } from '@features/auth/login-dialog.component';
import { ChatInputComponent } from '@features/chat/chat-input/chat-input.component';
import { ThemeService } from '@features/settings/services/theme.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-home-page',
  standalone: true,
  imports: [
    RouterLink,
    LoginDialogComponent,
    ChatInputComponent,
    LucideArrowRight,
    LucideLogIn,
  ],
  templateUrl: './home-page.component.html',
})
export class HomePageComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly themeService = inject(ThemeService);
  readonly showLoginDialog = signal(false);
  readonly avatarFailed = signal(false);

  /** Theme-aware app logo matching the /chat sidebar. */
  readonly logoSrc = computed<string>(() =>
    this.themeService.resolvedTheme() === 'app-dark'
      ? 'apple-touch-icon.png'
      : 'dark/apple-touch-icon.png',
  );

  readonly avatarUrl = computed(() => this.auth.user()?.avatarUrl ?? null);
  readonly showAvatarImage = computed(
    () => Boolean(this.avatarUrl()) && !this.avatarFailed(),
  );
  readonly userInitial = computed(() => {
    const label =
      this.auth.user()?.name?.trim() || this.auth.user()?.email || 'U';
    return label.charAt(0).toUpperCase();
  });

  constructor() {
    effect(() => {
      this.avatarUrl();
      this.avatarFailed.set(false);
    });
  }

  goToChat(): void {
    void this.router.navigateByUrl('/chat');
  }

  openLoginDialog(): void {
    this.showLoginDialog.set(true);
  }

  closeLoginDialog(): void {
    this.showLoginDialog.set(false);
  }

  onAuthenticated(): void {
    this.showLoginDialog.set(false);
    void this.router.navigateByUrl('/chat');
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.showLoginDialog()) {
      this.closeLoginDialog();
    }
  }
}
