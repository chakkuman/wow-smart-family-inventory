import { Component, computed, input, output } from '@angular/core';
import { FamilyMember, InventoryItem } from '../../models/inventory.models';
import { getCategoryDetails, getOwnerDetails, OWNER_PRESETS, speakText } from '../../data/presets';
import { AppIconComponent } from '../icon/app-icon.component';

@Component({
  selector: 'app-item-card',
  standalone: true,
  imports: [AppIconComponent],
  template: `
    <div
      (click)="cardClick.emit()"
      class="group bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 transition-all duration-200 hover:shadow-xl cursor-pointer overflow-hidden flex flex-col justify-between"
      [class.p-5]="grandparentMode()"
      [class.sm:p-6]="grandparentMode()"
      [class.ring-2]="grandparentMode()"
      [class.ring-slate-200]="grandparentMode()"
      [class.p-4]="!grandparentMode()"
      [class.sm:p-5]="!grandparentMode()"
      [class.shadow-sm]="!grandparentMode()"
    >
      <div>
        <!-- Image / Thumbnail Container -->
        <div class="relative w-full h-44 sm:h-48 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 mb-3.5 flex items-center justify-center">
          @if (item().imageUrl) {
            <img
              [src]="item().imageUrl"
              [alt]="item().name"
              class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
          } @else {
            <div class="flex flex-col items-center justify-center text-slate-400 gap-1">
              <span class="text-4xl">{{ category().icon }}</span>
              <span class="text-xs font-medium">{{ category().name }}</span>
            </div>
          }

          <!-- Owner Badge -->
          <div class="absolute top-2.5 left-2.5 flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 dark:bg-slate-900/95 shadow-md backdrop-blur-sm border border-slate-200 dark:border-slate-700">
            <span class="text-sm">{{ owner().avatar }}</span>
            <span class="text-xs font-bold text-slate-800 dark:text-slate-100">
              {{ owner().shortLabel }}
            </span>
          </div>

          <!-- Quantity Badge -->
          @if ((item().quantity || 1) > 1) {
            <div class="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-indigo-600 text-white font-bold text-xs shadow-md">
              {{ item().quantity }} pcs
            </div>
          }

          <!-- Audio Read-out Button -->
          <button
            type="button"
            (click)="handleSpeak($event)"
            class="absolute bottom-2.5 right-2.5 p-2 rounded-full bg-white/90 dark:bg-slate-900/90 text-indigo-600 dark:text-indigo-400 shadow-md hover:bg-white hover:scale-110 active:scale-95 transition"
            title="Read out loud"
          >
            <app-icon name="volume-2" iconClass="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        <!-- Item Info -->
        <div class="space-y-2">
          <div class="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span class="flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400">
              <span>{{ category().icon }}</span>
              <span>{{ item().category }}</span>
            </span>
            @if (item().cost && item().cost! > 0) {
              <span class="font-bold text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                \${{ item().cost!.toFixed(2) }}
              </span>
            }
          </div>

          <h4
            class="font-bold text-slate-900 dark:text-white leading-snug line-clamp-2"
            [class.text-xl]="grandparentMode()"
            [class.sm:text-2xl]="grandparentMode()"
            [class.font-black]="grandparentMode()"
            [class.text-indigo-950]="grandparentMode()"
            [class.dark:text-indigo-200]="grandparentMode()"
            [class.text-base]="!grandparentMode()"
            [class.sm:text-lg]="!grandparentMode()"
          >
            {{ item().name }}
          </h4>

          <div
            class="flex items-start gap-1.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-300"
            [class.text-base]="grandparentMode()"
            [class.font-semibold]="grandparentMode()"
            [class.text-xs]="!grandparentMode()"
          >
            <app-icon name="map-pin" iconClass="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <span class="line-clamp-2">
              <strong class="text-slate-900 dark:text-white font-semibold">Stored:</strong>
              {{ item().location }}
            </span>
          </div>

          @if (parsedTags().length > 0) {
            <div class="flex flex-wrap gap-1 pt-1">
              @for (tag of parsedTags(); track tag) {
                <span class="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                  #{{ tag }}
                </span>
              }
            </div>
          }
        </div>
      </div>

      @if (item().notes) {
        <div class="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 italic line-clamp-1">
          "{{ item().notes }}"
        </div>
      }
    </div>
  `,
})
export class ItemCardComponent {
  readonly item = input.required<InventoryItem>();
  readonly members = input<FamilyMember[]>(OWNER_PRESETS);
  readonly grandparentMode = input<boolean>(false);

  readonly cardClick = output<void>();

  readonly owner = computed(() => getOwnerDetails(this.item().owner, this.members()));
  readonly category = computed(() => getCategoryDetails(this.item().category));
  readonly parsedTags = computed(() =>
    (this.item().tags || '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 3)
  );

  handleSpeak(event: MouseEvent): void {
    event.stopPropagation();
    const it = this.item();
    const costText = it.cost ? `valued at ${it.cost} dollars` : '';
    const textToSpeak = `${it.name}. Owned by ${this.owner().name}. Stored in ${it.location}. ${costText}`;
    speakText(textToSpeak);
  }
}
