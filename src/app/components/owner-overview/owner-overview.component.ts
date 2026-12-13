import { Component, computed, input, output } from '@angular/core';
import { FamilyMember, InventoryItem } from '../../models/inventory.models';
import { AppIconComponent } from '../icon/app-icon.component';

@Component({
  selector: 'app-owner-overview',
  standalone: true,
  imports: [AppIconComponent],
  template: `
    <div class="w-full space-y-3">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <h3
            class="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2"
            [class.text-xl]="grandparentMode()"
            [class.sm:text-2xl]="grandparentMode()"
            [class.text-sm]="!grandparentMode()"
            [class.sm:text-base]="!grandparentMode()"
          >
            <app-icon name="users" iconClass="w-5 h-5 text-indigo-600" />
            Who Owns What
          </h3>
          <button
            type="button"
            (click)="openManageFamily.emit()"
            class="flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 border border-indigo-200 dark:border-indigo-800 transition"
            title="Edit names of kids, parents, grandparents or add members"
          >
            <app-icon name="edit-3" iconClass="w-3.5 h-3.5" />
            <span>Edit Names</span>
          </button>
        </div>
        <span class="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Total value: \${{ totalHouseCost().toFixed(0) }}
        </span>
      </div>

      <!-- Horizontal Owner Cards -->
      <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2.5">
        <!-- All Items Card -->
        <button
          type="button"
          (click)="selectOwner.emit(null)"
          class="p-3 rounded-2xl border text-left transition-all relative overflow-hidden flex flex-col justify-between"
          [class.bg-indigo-600]="selectedOwner() === null"
          [class.text-white]="selectedOwner() === null"
          [class.border-indigo-600]="selectedOwner() === null"
          [class.shadow-md]="selectedOwner() === null"
          [class.shadow-indigo-600/20]="selectedOwner() === null"
          [class.scale-[1.02]]="selectedOwner() === null"
          [class.bg-white]="selectedOwner() !== null"
          [class.dark:bg-slate-900]="selectedOwner() !== null"
          [class.border-slate-200]="selectedOwner() !== null"
          [class.dark:border-slate-800]="selectedOwner() !== null"
          [class.text-slate-800]="selectedOwner() !== null"
          [class.dark:text-slate-200]="selectedOwner() !== null"
          [class.hover:border-indigo-300]="selectedOwner() !== null"
          [class.dark:hover:border-indigo-700]="selectedOwner() !== null"
        >
          <div class="flex items-center justify-between gap-1 mb-2">
            <span class="text-2xl">✨</span>
            <span
              class="px-2 py-0.5 rounded-full text-xs font-bold"
              [class.bg-white/20]="selectedOwner() === null"
              [class.text-white]="selectedOwner() === null"
              [class.bg-slate-100]="selectedOwner() !== null"
              [class.dark:bg-slate-800]="selectedOwner() !== null"
              [class.text-slate-700]="selectedOwner() !== null"
              [class.dark:text-slate-300]="selectedOwner() !== null"
            >
              {{ items().length }} items
            </span>
          </div>
          <div>
            <div
              class="font-bold leading-tight"
              [class.text-lg]="grandparentMode()"
              [class.text-sm]="!grandparentMode()"
            >
              All Family
            </div>
            <div
              class="text-xs mt-0.5"
              [class.text-indigo-100]="selectedOwner() === null"
              [class.text-slate-500]="selectedOwner() !== null"
              [class.dark:text-slate-400]="selectedOwner() !== null"
            >
              Everything ({{ totalPieces() }} pcs)
            </div>
          </div>
        </button>

        <!-- Individual Owner Cards -->
        @for (card of memberCards(); track card.member.id) {
          <button
            type="button"
            (click)="selectOwner.emit(card.isSelected ? null : card.member.name)"
            class="p-3 rounded-2xl border text-left transition-all relative overflow-hidden flex flex-col justify-between"
            [class.bg-indigo-600]="card.isSelected"
            [class.text-white]="card.isSelected"
            [class.border-indigo-600]="card.isSelected"
            [class.shadow-md]="card.isSelected"
            [class.shadow-indigo-600/20]="card.isSelected"
            [class.scale-[1.02]]="card.isSelected"
            [class.bg-white]="!card.isSelected"
            [class.dark:bg-slate-900]="!card.isSelected"
            [class.border-slate-200]="!card.isSelected"
            [class.dark:border-slate-800]="!card.isSelected"
            [class.text-slate-800]="!card.isSelected"
            [class.dark:text-slate-200]="!card.isSelected"
            [class.hover:border-indigo-300]="!card.isSelected"
            [class.dark:hover:border-indigo-700]="!card.isSelected"
          >
            <div class="flex items-center justify-between gap-1 mb-2">
              <span class="text-2xl" role="img" [attr.aria-label]="card.member.name">
                {{ card.member.avatar }}
              </span>
              <span
                class="px-2 py-0.5 rounded-full text-xs font-bold"
                [class.bg-white/20]="card.isSelected"
                [class.text-white]="card.isSelected"
                [class.bg-slate-100]="!card.isSelected"
                [class.dark:bg-slate-800]="!card.isSelected"
                [class.text-slate-700]="!card.isSelected"
                [class.dark:text-slate-300]="!card.isSelected"
              >
                {{ card.count }}
              </span>
            </div>
            <div>
              <div
                class="font-bold leading-tight truncate"
                [class.text-lg]="grandparentMode()"
                [class.text-sm]="!grandparentMode()"
              >
                {{ card.member.shortLabel }}
              </div>
              <div
                class="text-xs mt-0.5 flex items-center justify-between"
                [class.text-indigo-100]="card.isSelected"
                [class.text-slate-500]="!card.isSelected"
                [class.dark:text-slate-400]="!card.isSelected"
              >
                <span>{{ card.quantity }} pcs</span>
                @if (card.totalCost > 0) {
                  <span>\${{ card.totalCost.toFixed(0) }}</span>
                }
              </div>
            </div>
          </button>
        }
      </div>
    </div>
  `,
})
export class OwnerOverviewComponent {
  readonly items = input<InventoryItem[]>([]);
  readonly members = input<FamilyMember[]>([]);
  readonly selectedOwner = input<string | null>(null);
  readonly grandparentMode = input<boolean>(false);

  readonly selectOwner = output<string | null>();
  readonly openManageFamily = output<void>();

  readonly totalHouseCost = computed(() =>
    this.items().reduce(
      (acc, i) => acc + (typeof i.cost === 'number' ? i.cost * (i.quantity || 1) : 0),
      0
    )
  );

  readonly totalPieces = computed(() =>
    this.items().reduce((acc, i) => acc + (i.quantity || 1), 0)
  );

  readonly memberCards = computed(() => {
    const allItems = this.items();
    const sel = this.selectedOwner();

    return this.members().map((member) => {
      const ownerItems = allItems.filter(
        (item) =>
          item.owner.toLowerCase() === member.name.toLowerCase() ||
          item.owner.toLowerCase() === member.shortLabel.toLowerCase() ||
          item.owner.toLowerCase().includes(member.shortLabel.toLowerCase())
      );
      const count = ownerItems.length;
      const quantity = ownerItems.reduce((acc, i) => acc + (i.quantity || 1), 0);
      const totalCost = ownerItems.reduce(
        (acc, i) => acc + (typeof i.cost === 'number' ? i.cost * (i.quantity || 1) : 0),
        0
      );
      const isSelected = sel === member.name || sel === member.shortLabel;

      return { member, count, quantity, totalCost, isSelected };
    });
  });
}
