import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  output,
} from '@angular/core';
import { LucideX } from '@lucide/angular';
import { ThemeService } from '@features/settings/services/theme.service';

/** Compact header strip for the login dialog with adaptive brand logo. */
@Component({
  selector: 'app-login-collage',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  imports: [LucideX],
  template: `
    <div
      class="flex items-center justify-between gap-3 border-b border-base-300 bg-base-100/70 px-6 py-4"
    >
      <div class="flex items-center gap-2.5">
        <img
          [src]="logoSrc()"
          alt="Live Teacher"
          class="h-7 w-7 shrink-0 rounded-md object-contain"
        />
        <span class="text-sm font-semibold tracking-tight text-base-content">
          Live Teacher
        </span>
      </div>

      <button
        type="button"
        (click)="closed.emit()"
        aria-label="Close login"
        class="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-base-300 bg-base-200 text-base-content/65 transition-colors hover:bg-base-300/70 hover:text-base-content focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary"
      >
        <svg lucideX class="h-4 w-4"></svg>
      </button>
    </div>
  `,
})
export class LoginCollageComponent {
  private readonly themeService = inject(ThemeService);

  readonly closed = output<void>();

  /** Theme-aware app logo matching the /chat sidebar. */
  readonly logoSrc = computed<string>(() =>
    this.themeService.resolvedTheme() === 'app-dark'
      ? 'apple-touch-icon.png'
      : 'dark/apple-touch-icon.png',
  );
}
