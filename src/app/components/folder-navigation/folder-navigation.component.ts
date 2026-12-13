import { Component, computed, input, output } from '@angular/core';
import { FolderMode, InventoryItem } from '../../models/inventory.models';
import { CATEGORY_PRESETS } from '../../data/presets';
import { AppIconComponent } from '../icon/app-icon.component';

@Component({
  selector: 'app-folder-navigation',
  standalone: true,
  imports: [AppIconComponent],
  template: `
    <div class="w-full space-y-3">
      <!-- Folder Mode Switcher -->
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <div class="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
          <button
            type="button"
            (click)="switchMode('category')"
            class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition"
            [class.bg-white]="folderMode() === 'category'"
            [class.dark:bg-slate-700]="folderMode() === 'category'"
            [class.text-indigo-600]="folderMode() === 'category'"
            [class.dark:text-indigo-400]="folderMode() === 'category'"
            [class.shadow-sm]="folderMode() === 'category'"
            [class.text-slate-600]="folderMode() !== 'category'"
            [class.dark:text-slate-400]="folderMode() !== 'category'"
            [class.hover:text-slate-900]="folderMode() !== 'category'"
          >
            <app-icon name="folder" iconClass="w-3.5 h-3.5" />
            <span>Category Folders</span>
          </button>

          <button
            type="button"
            (click)="switchMode('location')"
            class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition"
            [class.bg-white]="folderMode() === 'location'"
            [class.dark:bg-slate-700]="folderMode() === 'location'"
            [class.text-indigo-600]="folderMode() === 'location'"
            [class.dark:text-indigo-400]="folderMode() === 'location'"
            [class.shadow-sm]="folderMode() === 'location'"
            [class.text-slate-600]="folderMode() !== 'location'"
            [class.dark:text-slate-400]="folderMode() !== 'location'"
            [class.hover:text-slate-900]="folderMode() !== 'location'"
          >
            <app-icon name="map-pin" iconClass="w-3.5 h-3.5" />
            <span>Home Rooms &amp; Spots</span>
          </button>

          <button
            type="button"
            (click)="switchMode('tags')"
            class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition"
            [class.bg-white]="folderMode() === 'tags'"
            [class.dark:bg-slate-700]="folderMode() === 'tags'"
            [class.text-indigo-600]="folderMode() === 'tags'"
            [class.dark:text-indigo-400]="folderMode() === 'tags'"
            [class.shadow-sm]="folderMode() === 'tags'"
            [class.text-slate-600]="folderMode() !== 'tags'"
            [class.dark:text-slate-400]="folderMode() !== 'tags'"
            [class.hover:text-slate-900]="folderMode() !== 'tags'"
          >
            <app-icon name="tag" iconClass="w-3.5 h-3.5" />
            <span>Tags</span>
          </button>
        </div>

        @if (selectedFolder()) {
          <button
            type="button"
            (click)="selectFolder.emit(null)"
            class="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Reset folder filter ({{ selectedFolder() }})
          </button>
        }
      </div>

      <!-- Folder Chips -->
      <div class="flex items-center gap-2 overflow-x-auto pb-1.5">
        <button
          type="button"
          (click)="selectFolder.emit(null)"
          class="px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold shrink-0 transition flex items-center gap-1.5 border"
          [class.bg-slate-900]="selectedFolder() === null"
          [class.dark:bg-white]="selectedFolder() === null"
          [class.text-white]="selectedFolder() === null"
          [class.dark:text-slate-900]="selectedFolder() === null"
          [class.border-slate-900]="selectedFolder() === null"
          [class.dark:border-white]="selectedFolder() === null"
          [class.shadow-sm]="selectedFolder() === null"
          [class.bg-white]="selectedFolder() !== null"
          [class.dark:bg-slate-800]="selectedFolder() !== null"
          [class.text-slate-700]="selectedFolder() !== null"
          [class.dark:text-slate-300]="selectedFolder() !== null"
          [class.border-slate-200]="selectedFolder() !== null"
          [class.dark:border-slate-700]="selectedFolder() !== null"
          [class.hover:bg-slate-100]="selectedFolder() !== null"
        >
          <app-icon name="layers" iconClass="w-3.5 h-3.5" />
          <span>All Folders ({{ items().length }})</span>
        </button>

        @if (folderMode() === 'category') {
          @for (cat of visibleCategories(); track cat.id) {
            <button
              type="button"
              (click)="selectFolder.emit(selectedFolder() === cat.name ? null : cat.name)"
              class="px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold shrink-0 transition flex items-center gap-1.5 border"
              [class.bg-indigo-600]="selectedFolder() === cat.name"
              [class.text-white]="selectedFolder() === cat.name"
              [class.border-indigo-600]="selectedFolder() === cat.name"
              [class.shadow-sm]="selectedFolder() === cat.name"
              [class.bg-white]="selectedFolder() !== cat.name"
              [class.dark:bg-slate-800]="selectedFolder() !== cat.name"
              [class.text-slate-700]="selectedFolder() !== cat.name"
              [class.dark:text-slate-300]="selectedFolder() !== cat.name"
              [class.border-slate-200]="selectedFolder() !== cat.name"
              [class.dark:border-slate-700]="selectedFolder() !== cat.name"
              [class.hover:bg-slate-100]="selectedFolder() !== cat.name"
            >
              <span>{{ cat.icon }}</span>
              <span>{{ cat.name }}</span>
              <span
                class="px-1.5 py-0.5 rounded-full text-[11px] font-bold"
                [class.bg-white/20]="selectedFolder() === cat.name"
                [class.text-white]="selectedFolder() === cat.name"
                [class.bg-slate-100]="selectedFolder() !== cat.name"
                [class.dark:bg-slate-700]="selectedFolder() !== cat.name"
                [class.text-slate-600]="selectedFolder() !== cat.name"
                [class.dark:text-slate-400]="selectedFolder() !== cat.name"
              >
                {{ cat.count }}
              </span>
            </button>
          }
        }

        @if (folderMode() === 'location') {
          @for (loc of locationEntries(); track loc.name) {
            <button
              type="button"
              (click)="selectFolder.emit(selectedFolder() === loc.name ? null : loc.name)"
              class="px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold shrink-0 transition flex items-center gap-1.5 border"
              [class.bg-rose-600]="selectedFolder() === loc.name"
              [class.text-white]="selectedFolder() === loc.name"
              [class.border-rose-600]="selectedFolder() === loc.name"
              [class.shadow-sm]="selectedFolder() === loc.name"
              [class.bg-white]="selectedFolder() !== loc.name"
              [class.dark:bg-slate-800]="selectedFolder() !== loc.name"
              [class.text-slate-700]="selectedFolder() !== loc.name"
              [class.dark:text-slate-300]="selectedFolder() !== loc.name"
              [class.border-slate-200]="selectedFolder() !== loc.name"
              [class.dark:border-slate-700]="selectedFolder() !== loc.name"
              [class.hover:bg-slate-100]="selectedFolder() !== loc.name"
            >
              <app-icon
                name="map-pin"
                [iconClass]="selectedFolder() === loc.name ? 'w-3.5 h-3.5 text-white' : 'w-3.5 h-3.5 text-rose-500'"
              />
              <span class="truncate max-w-[160px]">{{ loc.name }}</span>
              <span
                class="px-1.5 py-0.5 rounded-full text-[11px] font-bold"
                [class.bg-white/20]="selectedFolder() === loc.name"
                [class.text-white]="selectedFolder() === loc.name"
                [class.bg-slate-100]="selectedFolder() !== loc.name"
                [class.dark:bg-slate-700]="selectedFolder() !== loc.name"
                [class.text-slate-600]="selectedFolder() !== loc.name"
                [class.dark:text-slate-400]="selectedFolder() !== loc.name"
              >
                {{ loc.count }}
              </span>
            </button>
          }
        }

        @if (folderMode() === 'tags') {
          @for (t of tagEntries(); track t.name) {
            <button
              type="button"
              (click)="selectFolder.emit(selectedFolder() === t.name ? null : t.name)"
              class="px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold shrink-0 transition flex items-center gap-1.5 border"
              [class.bg-emerald-600]="selectedFolder() === t.name"
              [class.text-white]="selectedFolder() === t.name"
              [class.border-emerald-600]="selectedFolder() === t.name"
              [class.shadow-sm]="selectedFolder() === t.name"
              [class.bg-white]="selectedFolder() !== t.name"
              [class.dark:bg-slate-800]="selectedFolder() !== t.name"
              [class.text-slate-700]="selectedFolder() !== t.name"
              [class.dark:text-slate-300]="selectedFolder() !== t.name"
              [class.border-slate-200]="selectedFolder() !== t.name"
              [class.dark:border-slate-700]="selectedFolder() !== t.name"
              [class.hover:bg-slate-100]="selectedFolder() !== t.name"
            >
              <span>#{{ t.name }}</span>
              <span
                class="px-1.5 py-0.5 rounded-full text-[11px] font-bold"
                [class.bg-white/20]="selectedFolder() === t.name"
                [class.text-white]="selectedFolder() === t.name"
                [class.bg-slate-100]="selectedFolder() !== t.name"
                [class.dark:bg-slate-700]="selectedFolder() !== t.name"
                [class.text-slate-600]="selectedFolder() !== t.name"
                [class.dark:text-slate-400]="selectedFolder() !== t.name"
              >
                {{ t.count }}
              </span>
            </button>
          }
        }
      </div>
    </div>
  `,
})
export class FolderNavigationComponent {
  readonly items = input<InventoryItem[]>([]);
  readonly folderMode = input<FolderMode>('category');
  readonly selectedFolder = input<string | null>(null);
  readonly grandparentMode = input<boolean>(false);

  readonly folderModeChange = output<FolderMode>();
  readonly selectFolder = output<string | null>();

  readonly visibleCategories = computed(() => {
    const counts: Record<string, number> = {};
    for (const item of this.items()) {
      const cat = item.category ? item.category.trim() : 'General / Other';
      counts[cat] = (counts[cat] || 0) + 1;
    }
    const sel = this.selectedFolder();
    return CATEGORY_PRESETS.map((cat) => ({
      ...cat,
      count: counts[cat.name] || 0,
    })).filter((cat) => cat.count > 0 || sel === cat.name);
  });

  readonly locationEntries = computed(() => {
    const counts: Record<string, number> = {};
    for (const item of this.items()) {
      const loc = item.location ? item.location.trim() : 'Unspecified';
      counts[loc] = (counts[loc] || 0) + 1;
    }
    return Object.entries(counts).map(([name, count]) => ({ name, count }));
  });

  readonly tagEntries = computed(() => {
    const counts: Record<string, number> = {};
    for (const item of this.items()) {
      if (item.tags) {
        item.tags
          .split(',')
          .map((t) => t.trim().toLowerCase())
          .filter(Boolean)
          .forEach((tag) => {
            counts[tag] = (counts[tag] || 0) + 1;
          });
      }
    }
    return Object.entries(counts).map(([name, count]) => ({ name, count }));
  });

  switchMode(mode: FolderMode): void {
    this.folderModeChange.emit(mode);
    this.selectFolder.emit(null);
  }
}
