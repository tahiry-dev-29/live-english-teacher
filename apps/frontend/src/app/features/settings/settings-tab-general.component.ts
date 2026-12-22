import {
  Component,
  ChangeDetectionStrategy,
  inject,
} from '@angular/core';
import { ThemeService } from './services/theme.service';
import { I18nService } from './services/i18n.service';
import { FONT_FAMILIES, type FontFamily } from './services/theme-tokens.util';
import {
  AVAILABLE_APP_LANGS,
  FONT_PRESETS,
  fontFamilyOptionsFor,
} from './settings-general.util';
import {
  AppSelectComponent,
  type SelectOption,
} from '@app-shared/ui/select/select.component';
import { SettingsProfileFormComponent } from './settings-profile-form.component';
import { SettingsAppearanceComponent } from './settings-appearance.component';

@Component({
  selector: 'app-settings-tab-general',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AppSelectComponent,
    SettingsProfileFormComponent,
    SettingsAppearanceComponent,
  ],
  templateUrl: './settings-tab-general.component.html',
})
export class SettingsTabGeneralComponent {
  readonly themeService = inject(ThemeService);
  readonly i18n = inject(I18nService);

  /** FONT_FAMILIES mapped to the SelectOption shape expected by app-select. */
  readonly fontFamilyOptions: SelectOption[] =
    fontFamilyOptionsFor(FONT_FAMILIES);

  readonly fontPresets = FONT_PRESETS;

  /** App display languages → app-select options. */
  readonly appLangOptions: SelectOption[] = AVAILABLE_APP_LANGS.map((l) => ({
    value: l.code,
    label: l.name,
  }));

  t(key: string): string {
    return this.i18n.t()(key);
  }

  onAppLangChange(val: string | null): void {
    if (val === 'en' || val === 'fr' || val === 'es') {
      this.i18n.setLang(val);
    }
  }

  onCustomSizeChange(val: number | string): void {
    const n = typeof val === 'string' ? parseInt(val, 10) : val;
    if (!isNaN(n)) {
      this.themeService.setCustomFontSizePx(n);
      this.themeService.setFontSize('custom');
    }
  }

  onFontFamilyChange(val: string | null): void {
    if (val) this.themeService.setFontFamily(val as FontFamily);
  }
}
