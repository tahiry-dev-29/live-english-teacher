import {
  Component,
  ChangeDetectionStrategy,
  input,
  output,
} from '@angular/core';
import type { AiModel } from '@features/settings/services/ai-models-catalog.util';

@Component({
  selector: 'app-ai-model-grid',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  imports: [],
  template: `
    @if (models().length === 0) {
      <p
        class="rounded-lg border border-dashed border-base-300 p-4 text-center text-xs text-base-content/60"
      >
        {{ emptyMessage() }}
      </p>
    } @else {
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
        @for (model of models(); track model.id) {
          <button
            type="button"
            class="rounded-xl border p-3 text-left transition-colors"
            [class.border-primary]="selectedId() === model.id"
            [class.bg-primary/5]="selectedId() === model.id"
            [class.border-base-300]="selectedId() !== model.id"
            (click)="selected.emit(model.id)"
          >
            <p class="text-sm font-medium">{{ model.name }}</p>
            <p class="mt-0.5 line-clamp-2 text-xs text-base-content/60">
              {{ model.description || model.id }}
            </p>
            <p class="mt-1.5 truncate font-mono text-xs text-base-content/50">
              {{ model.id }}
            </p>
          </button>
        }
      </div>
    }
  `,
})
export class AiModelGridComponent {
  readonly models = input<AiModel[]>([]);
  readonly selectedId = input<string | null>('');
  readonly emptyMessage = input<string>('No live models.');
  readonly selected = output<string>();
}
