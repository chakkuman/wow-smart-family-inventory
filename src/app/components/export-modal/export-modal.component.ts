import { Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FamilyMember, InventoryItem } from '../../models/inventory.models';
import { copyForGoogleSheets, exportToCSV, OWNER_PRESETS } from '../../data/presets';
import { AppIconComponent } from '../icon/app-icon.component';

@Component({
  selector: 'app-export-modal',
  standalone: true,
  imports: [FormsModule, AppIconComponent],
  template: `
    @if (isOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto animate-fadeIn">
        <div class="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
          <!-- Header -->
          <div class="flex items-center justify-between p-4 sm:p-6 border-b border-slate-200 dark:border-slate-800">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md">
                <app-icon name="file-spreadsheet" iconClass="w-5 h-5" />
              </div>
              <div>
                <h3 class="font-bold text-slate-900 dark:text-white text-lg sm:text-xl">
                  Export Shared Spreadsheet
                </h3>
                <p class="text-xs text-slate-500">
                  Generate clean spreadsheet for Google Sheets, Excel, or family budgeting
                </p>
              </div>
            </div>
            <button
              type="button"
              (click)="closeModal.emit()"
              class="p-2 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <app-icon name="x" iconClass="w-5 h-5" />
            </button>
          </div>

          <!-- Content -->
          <div class="p-4 sm:p-6 space-y-5 max-h-[75vh] overflow-y-auto">
            <!-- Owner Filter Selector -->
            <div class="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
              <div class="flex items-center gap-2">
                <app-icon name="filter" iconClass="w-4 h-4 text-slate-500" />
                <span class="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Filter by Owner:
                </span>
                <select
                  [ngModel]="selectedOwnerFilter()"
                  (ngModelChange)="selectedOwnerFilter.set($event)"
                  class="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="all">🌟 Entire Household (All Items)</option>
                  @for (p of members(); track p.id) {
                    <option [value]="p.shortLabel">{{ p.avatar }} {{ p.name }}</option>
                  }
                </select>
              </div>

              <div class="flex items-center gap-3 text-xs sm:text-sm font-medium">
                <span class="text-slate-600 dark:text-slate-300">
                  <strong>{{ filteredItems().length }}</strong> items ({{ totalFilteredQty() }} pcs)
                </span>
                <span class="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 font-bold">
                  Value: \${{ totalValue().toFixed(2) }}
                </span>
              </div>
            </div>

            <!-- Quick Action Buttons -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                (click)="handleDownload()"
                class="py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 active:scale-95 transition"
              >
                <app-icon name="download" iconClass="w-4 h-4" />
                <span>Download CSV File (.csv)</span>
              </button>

              <button
                type="button"
                (click)="handleCopy()"
                class="py-3 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold flex items-center justify-center gap-2 border border-slate-200 dark:border-slate-700 active:scale-95 transition"
              >
                @if (copied()) {
                  <app-icon name="check" iconClass="w-4 h-4 text-emerald-600" />
                  <span class="text-emerald-700 dark:text-emerald-400 font-bold">
                    Copied! Paste into Google Sheets
                  </span>
                } @else {
                  <app-icon name="copy" iconClass="w-4 h-4 text-slate-600" />
                  <span>Copy Table for Google Sheets</span>
                }
              </button>
            </div>

            <!-- Table Preview -->
            <div class="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
              <div class="bg-slate-100 dark:bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                Spreadsheet Preview ({{ filteredItems().length }} rows)
              </div>
              <div class="max-h-64 overflow-x-auto overflow-y-auto">
                <table class="w-full text-left text-xs">
                  <thead class="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 sticky top-0 font-bold text-slate-700 dark:text-slate-300">
                    <tr>
                      <th class="p-2.5">Item Name</th>
                      <th class="p-2.5">Owner</th>
                      <th class="p-2.5">Category</th>
                      <th class="p-2.5">Home Storage Location</th>
                      <th class="p-2.5 text-center">Qty</th>
                      <th class="p-2.5 text-right">Cost</th>
                      <th class="p-2.5">Notes</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                    @for (item of filteredItems(); track item.id) {
                      <tr class="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                        <td class="p-2.5 font-semibold text-slate-900 dark:text-white">{{ item.name }}</td>
                        <td class="p-2.5 whitespace-nowrap">{{ item.owner }}</td>
                        <td class="p-2.5 whitespace-nowrap">{{ item.category }}</td>
                        <td class="p-2.5 font-medium text-rose-700 dark:text-rose-300">{{ item.location }}</td>
                        <td class="p-2.5 text-center">{{ item.quantity || 1 }}</td>
                        <td class="p-2.5 text-right font-medium">
                          {{ item.cost && item.cost > 0 ? ('$' + item.cost.toFixed(2)) : '-' }}
                        </td>
                        <td class="p-2.5 truncate max-w-xs">{{ item.notes || '-' }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class ExportModalComponent {
  readonly isOpen = input<boolean>(false);
  readonly items = input<InventoryItem[]>([]);
  readonly members = input<FamilyMember[]>(OWNER_PRESETS);

  readonly closeModal = output<void>();

  readonly selectedOwnerFilter = signal<string>('all');
  readonly copied = signal(false);

  readonly filteredItems = computed(() => {
    const filter = this.selectedOwnerFilter();
    return this.items().filter((item) => {
      if (filter === 'all') return true;
      return (
        item.owner.toLowerCase() === filter.toLowerCase() ||
        item.owner.toLowerCase().includes(filter.toLowerCase())
      );
    });
  });

  readonly totalFilteredQty = computed(() =>
    this.filteredItems().reduce((acc, i) => acc + (i.quantity || 1), 0)
  );

  readonly totalValue = computed(() =>
    this.filteredItems().reduce(
      (acc, i) => acc + (typeof i.cost === 'number' ? i.cost * (i.quantity || 1) : 0),
      0
    )
  );

  handleDownload(): void {
    const filter = this.selectedOwnerFilter();
    const filename =
      filter === 'all'
        ? `family-inventory-all-${new Date().toISOString().slice(0, 10)}.csv`
        : `inventory-${filter.toLowerCase().replace(/\s+/g, '-')}-${new Date().toISOString().slice(0, 10)}.csv`;
    exportToCSV(this.filteredItems(), filename);
  }

  async handleCopy(): Promise<void> {
    const success = await copyForGoogleSheets(this.filteredItems());
    if (success) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2500);
    }
  }
}
