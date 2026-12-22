import type { SelectOption } from '@app-shared/ui/select/select.component';
import type { AppLanguage } from './services/i18n.service';
import type { FontSize } from './services/theme-tokens.util';

export interface AppLangOption {
  code: AppLanguage;
  name: string;
}

export const AVAILABLE_APP_LANGS: AppLangOption[] = [
  { code: 'en', name: 'English' },
  { code: 'fr', name: 'Français' },
  { code: 'es', name: 'Español' },
];

export interface FontPreset {
  id: FontSize;
  label: string;
}

export const FONT_PRESETS: FontPreset[] = [
  { id: 'small', label: 'Small' },
  { id: 'medium', label: 'Medium' },
  { id: 'large', label: 'Large' },
  { id: 'custom', label: 'Custom' },
];

/** FONT_FAMILIES mapped to the SelectOption shape expected by app-select. */
export function fontFamilyOptionsFor(
  families: { id: string; label: string }[],
): SelectOption[] {
  return families.map((f) => ({ value: f.id, label: f.label }));
}
