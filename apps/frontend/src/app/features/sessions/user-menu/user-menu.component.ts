import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  output,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideChevronsUpDown,
  LucideLogIn,
  LucideLogOut,
  LucideSettings,
} from '@lucide/angular';
import { UserProfileService } from '@features/user-data/services/user-profile.service';
import { AuthService } from '@features/auth/services/auth.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-user-menu',
  standalone: true,
  host: { class: 'block' },
  imports: [
    RouterLink,
    LucideChevronsUpDown,
    LucideLogIn,
    LucideLogOut,
    LucideSettings,
  ],
  template: `
    <div class="relative">
      @if (menuOpen()) {
        <div
          role="menu"
          class="absolute right-0 bottom-full left-0 z-30 mb-2 rounded-xl border border-base-300 bg-base-200 p-1.5 shadow-lg"
        >
          <div class="border-b border-base-300/80 px-2.5 py-2">
            <p class="truncate text-xs font-medium text-base-content">
              {{ displayName() }}
            </p>
            <p class="truncate text-[11px] text-base-content/55">
              {{ subtitleLabel() }}
            </p>
          </div>

          <div class="mt-1 flex flex-col gap-0.5">
            <button
              type="button"
              role="menuitem"
              (click)="onOpenSettings()"
              class="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-xs text-base-content/80 transition-colors hover:bg-base-300/70 hover:text-base-content"
            >
              <svg lucideSettings class="h-4 w-4 shrink-0"></svg>
              <span>Settings</span>
            </button>

            @if (auth.isAuthenticated()) {
              <button
                type="button"
                role="menuitem"
                (click)="onLogout()"
                class="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-xs text-error transition-colors hover:bg-error/10"
              >
                <svg lucideLogOut class="h-4 w-4 shrink-0"></svg>
                <span>Sign out</span>
              </button>
            } @else {
              <a
                routerLink="/login"
                role="menuitem"
                (click)="menuOpen.set(false)"
                class="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-xs text-primary transition-colors hover:bg-primary/10"
              >
                <svg lucideLogIn class="h-4 w-4 shrink-0"></svg>
                <span>Sign in</span>
              </a>
            }
          </div>
        </div>
      }

      <button
        type="button"
        (click)="toggleMenu($event)"
        [attr.aria-expanded]="menuOpen()"
        aria-haspopup="menu"
        class="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-base-300/60"
      >
        @if (showAvatarImage()) {
          <img
            [src]="avatarUrl()"
            [alt]="displayName()"
            referrerpolicy="no-referrer"
            (error)="avatarFailed.set(true)"
            class="h-8 w-8 shrink-0 rounded-full border border-base-300 object-cover"
          />
        } @else {
          <div
            class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-base-content/10 bg-base-300 text-xs font-medium text-base-content"
            aria-hidden="true"
          >
            {{ avatarInitial() }}
          </div>
        }

        <div class="min-w-0 flex-1">
          <div class="truncate text-xs font-medium text-base-content">
            {{ displayName() }}
          </div>
          <div class="truncate text-[11px] text-base-content/55">
            {{ subtitleLabel() }}
          </div>
        </div>

        <svg
          lucideChevronsUpDown
          class="h-4 w-4 shrink-0 text-base-content/45"
        ></svg>
      </button>
    </div>
  `,
})
export class UserMenuComponent {
  readonly openSettings = output<void>();

  private readonly elementRef = inject(ElementRef);
  private readonly profile = inject(UserProfileService);
  readonly auth = inject(AuthService);

  readonly menuOpen = signal(false);
  readonly avatarFailed = signal(false);

  readonly avatarUrl = computed(() => this.auth.user()?.avatarUrl ?? null);
  readonly showAvatarImage = computed(
    () => Boolean(this.avatarUrl()) && !this.avatarFailed(),
  );

  readonly displayName = computed(() => {
    const profileName = this.profile.displayName().trim();
    if (profileName) return profileName;
    const authName = this.auth.user()?.name?.trim();
    return authName || 'Guest User';
  });

  readonly avatarInitial = computed(() => {
    const name = this.displayName().trim();
    return (name.charAt(0) || 'G').toUpperCase();
  });

  readonly subtitleLabel = computed(() => {
    const prof = this.profile.profession().trim();
    if (prof) return prof;
    return this.auth.isAuthenticated() ? 'Google account' : 'Free Plan';
  });

  constructor() {
    this.auth.ensureLoaded();
    void this.profile.ensureLoaded();
    effect(() => {
      this.avatarUrl();
      this.avatarFailed.set(false);
    });
  }

  toggleMenu(event: Event): void {
    event.stopPropagation();
    this.menuOpen.update((v) => !v);
  }

  onOpenSettings(): void {
    this.menuOpen.set(false);
    this.openSettings.emit();
  }

  onLogout(): void {
    this.menuOpen.set(false);
    this.auth.logout();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.menuOpen()) return;
    if (!this.elementRef.nativeElement.contains(event.target as Node)) {
      this.menuOpen.set(false);
    }
  }

  @HostListener('keydown.escape')
  onEscape(): void {
    if (this.menuOpen()) this.menuOpen.set(false);
  }
}
