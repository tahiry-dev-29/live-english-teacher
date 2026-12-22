import {
  Component,
  ChangeDetectionStrategy,
  inject,
  DestroyRef,
} from '@angular/core';
import {
  UserProfileService,
  UserProfile,
} from '@features/user-data/services/user-profile.service';

/** "Your profile" section of the general settings tab (task 86). */
@Component({
  selector: 'app-settings-profile-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  imports: [],
  template: `
    <div class="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
      <div class="min-w-0">
        <p class="text-sm font-medium text-base-content">Profile</p>
        <p class="text-xs text-base-content/60">Shared with your AI tutor</p>
      </div>
      <div class="flex shrink-0 flex-wrap justify-end gap-2">
        <input
          type="text"
          class="input input-xs w-32 border-base-300 placeholder:opacity-40"
          placeholder="Name"
          aria-label="Name"
          [value]="profile.displayName()"
          (input)="onProfileInput('displayName', $any($event.target).value)"
        />
        <input
          type="text"
          class="input input-xs w-32 border-base-300 placeholder:opacity-40"
          placeholder="Profession"
          aria-label="Profession"
          [value]="profile.profession()"
          (input)="onProfileInput('profession', $any($event.target).value)"
        />
        <input
          type="text"
          class="input input-xs w-32 border-base-300 placeholder:opacity-40"
          placeholder="Specialization"
          aria-label="Specialization"
          [value]="profile.specialization()"
          (input)="
            onProfileInput('specialization', $any($event.target).value)
          "
        />
      </div>
    </div>
  `,
})
export class SettingsProfileFormComponent {
  readonly profile = inject(UserProfileService);
  private readonly destroyRef = inject(DestroyRef);

  private profileTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.profile.ensureLoaded();
    this.destroyRef.onDestroy(() => {
      if (this.profileTimer) clearTimeout(this.profileTimer);
    });
  }

  /** Keystroke → instant local state, single debounced server save. */
  onProfileInput(field: keyof UserProfile, value: string): void {
    this.profile.stageProfile({ [field]: value } as Partial<UserProfile>);
    if (this.profileTimer) clearTimeout(this.profileTimer);
    this.profileTimer = setTimeout(() => {
      this.profile.saveProfile();
    }, 500);
  }
}
