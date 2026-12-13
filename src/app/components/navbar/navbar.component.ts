import { Component, input, output } from '@angular/core';
import { Household, UserProfile } from '../../models/inventory.models';
import { AppIconComponent } from '../icon/app-icon.component';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [AppIconComponent],
  template: `
    <header class="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-all">
      <div class="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-2">
        <!-- Brand & Active Home Selector -->
        <div class="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            (click)="openAuthHome.emit()"
            title="Switch home or manage profile"
            class="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 shrink-0 hover:scale-105 active:scale-95 transition"
          >
            <span class="text-xl sm:text-2xl">{{ activeHousehold().icon || '🏡' }}</span>
          </button>
          <div>
            <div class="flex items-center gap-1.5 sm:gap-2">
              <h1
                class="font-bold text-slate-900 dark:text-white leading-tight"
                [class.text-2xl]="grandparentMode()"
                [class.sm:text-3xl]="grandparentMode()"
                [class.text-lg]="!grandparentMode()"
                [class.sm:text-xl]="!grandparentMode()"
              >
                {{ activeHousehold().name }}
              </h1>
              <button
                type="button"
                (click)="openAuthHome.emit()"
                class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 transition"
              >
                <span>Code: {{ activeHousehold().accessCode }}</span>
              </button>
            </div>
            <p
              class="text-slate-500 dark:text-slate-400"
              [class.text-base]="grandparentMode()"
              [class.font-medium]="grandparentMode()"
              [class.text-xs]="!grandparentMode()"
              [class.sm:text-sm]="!grandparentMode()"
            >
              {{ totalItemsCount() }} items ({{ totalQuantity() }} total in house) • {{ userProfile().displayName }} ({{ userProfile().avatar }})
            </p>
          </div>
        </div>

        <!-- Action Controls -->
        <div class="flex items-center gap-1.5 sm:gap-2.5">
          <!-- Homes & Profile Switcher -->
          <button
            type="button"
            (click)="openAuthHome.emit()"
            class="p-2 sm:px-3 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition flex items-center gap-1.5"
            title="Manage multiple homes, log in with code, or edit profile"
          >
            <app-icon name="home" iconClass="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span class="hidden lg:inline">Homes &amp; Profile</span>
          </button>

          <!-- Edit Family Names -->
          <button
            type="button"
            (click)="openManageFamily.emit()"
            class="p-2 sm:px-3 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition flex items-center gap-1.5"
            title="Edit names of kids, parents & family"
          >
            <app-icon name="users" iconClass="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span class="hidden sm:inline">Family Names</span>
          </button>

          <!-- Grandparent Accessibility Mode Toggle -->
          <button
            type="button"
            (click)="toggleGrandparentMode.emit()"
            [title]="grandparentMode() ? 'Switch to Standard View' : 'Switch to Easy Large-Text View for Grandparents & Kids'"
            class="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all border"
            [class.bg-amber-500]="grandparentMode()"
            [class.text-white]="grandparentMode()"
            [class.border-amber-600]="grandparentMode()"
            [class.shadow-sm]="grandparentMode()"
            [class.bg-slate-100]="!grandparentMode()"
            [class.dark:bg-slate-800]="!grandparentMode()"
            [class.text-slate-700]="!grandparentMode()"
            [class.dark:text-slate-200]="!grandparentMode()"
            [class.border-slate-200]="!grandparentMode()"
            [class.dark:border-slate-700]="!grandparentMode()"
            [class.hover:bg-slate-200]="!grandparentMode()"
          >
            <app-icon name="eye" iconClass="w-4 h-4" />
            <span class="hidden md:inline">
              {{ grandparentMode() ? 'Big Text ON' : 'Easy Big Text' }}
            </span>
          </button>

          <!-- Sync across phones button -->
          <button
            type="button"
            (click)="openSyncModal.emit()"
            class="p-2 sm:px-3 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition flex items-center gap-1.5"
            title="Sync with other phones & devices"
          >
            <app-icon name="smartphone" iconClass="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span class="hidden sm:inline">Sync Devices</span>
          </button>

          <!-- Export to Shared Spreadsheet -->
          <button
            type="button"
            (click)="openExportModal.emit()"
            class="p-2 sm:px-3 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 transition flex items-center gap-1.5"
            title="Export to Google Sheets or Excel"
          >
            <app-icon name="file-spreadsheet" iconClass="w-4 h-4 text-emerald-600" />
            <span class="hidden sm:inline">Spreadsheet</span>
          </button>

          <!-- Add / Scan Item Button -->
          <button
            type="button"
            (click)="openAddModal.emit()"
            class="flex items-center gap-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-lg shadow-indigo-600/30 active:scale-95 transition-all"
            [class.text-lg]="grandparentMode()"
            [class.sm:text-xl]="grandparentMode()"
            [class.py-3]="grandparentMode()"
            [class.px-6]="grandparentMode()"
            [class.text-sm]="!grandparentMode()"
            [class.sm:text-base]="!grandparentMode()"
            [class.px-3.5]="!grandparentMode()"
            [class.sm:px-5]="!grandparentMode()"
            [class.py-2]="!grandparentMode()"
            [class.sm:py-2.5]="!grandparentMode()"
          >
            <app-icon name="camera" iconClass="w-5 h-5 sm:w-6 sm:h-6 animate-pulse" />
            <span>Add / Scan</span>
          </button>
        </div>
      </div>
    </header>
  `,
})
export class NavbarComponent {
  readonly activeHousehold = input.required<Household>();
  readonly userProfile = input.required<UserProfile>();
  readonly grandparentMode = input<boolean>(false);
  readonly totalItemsCount = input<number>(0);
  readonly totalQuantity = input<number>(0);

  readonly openAddModal = output<void>();
  readonly openExportModal = output<void>();
  readonly openSyncModal = output<void>();
  readonly openManageFamily = output<void>();
  readonly openAuthHome = output<void>();
  readonly toggleGrandparentMode = output<void>();
}
