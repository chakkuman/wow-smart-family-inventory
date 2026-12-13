import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FamilyMember, InventoryItem } from '../../models/inventory.models';
import {
  CATEGORY_PRESETS,
  COMMON_LOCATIONS,
  getCategoryDetails,
  getOwnerDetails,
  OWNER_PRESETS,
  speakText,
} from '../../data/presets';
import { FirebaseInventoryService } from '../../services/firebase-inventory.service';
import { AppIconComponent } from '../icon/app-icon.component';

@Component({
  selector: 'app-item-detail-modal',
  standalone: true,
  imports: [FormsModule, AppIconComponent],
  template: `
    @if (item(); as currentItem) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto animate-fadeIn">
        <div class="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
          <!-- Header Photo or Placeholder -->
          <div class="relative w-full h-56 sm:h-64 bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center">
            @if (currentItem.imageUrl) {
              <img [src]="currentItem.imageUrl" [alt]="currentItem.name" class="w-full h-full object-cover" />
            } @else {
              <div class="flex flex-col items-center justify-center text-slate-400 gap-2">
                <span class="text-6xl">{{ categoryDetails().icon }}</span>
                <span class="font-semibold text-sm">{{ categoryDetails().name }}</span>
              </div>
            }

            <button
              type="button"
              (click)="closeModal.emit()"
              class="absolute top-4 right-4 p-2 rounded-full bg-black/50 text-white hover:bg-black/70 backdrop-blur-md transition"
            >
              <app-icon name="x" iconClass="w-5 h-5" />
            </button>

            <button
              type="button"
              (click)="handleSpeak(currentItem)"
              class="absolute bottom-4 right-4 p-3 rounded-full bg-white dark:bg-slate-900 text-indigo-600 shadow-xl hover:scale-105 active:scale-95 transition"
              title="Read out loud"
            >
              <app-icon name="volume-2" iconClass="w-5 h-5" />
            </button>

            <div class="absolute bottom-4 left-4 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 dark:bg-slate-900/95 shadow-md backdrop-blur-sm border border-slate-200 dark:border-slate-700">
              <span class="text-lg">{{ ownerDetails().avatar }}</span>
              <span class="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                {{ ownerDetails().name }}
              </span>
            </div>
          </div>

          <!-- Content Details -->
          <div class="p-5 sm:p-6 space-y-4 max-h-[60vh] overflow-y-auto">
            @if (!isEditing()) {
              <div class="flex items-start justify-between gap-3">
                <div>
                  <span class="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-1">
                    <span>{{ categoryDetails().icon }}</span>
                    <span>{{ currentItem.category }}</span>
                  </span>
                  <h3
                    class="font-black text-slate-900 dark:text-white leading-tight"
                    [class.text-2xl]="grandparentMode()"
                    [class.sm:text-3xl]="grandparentMode()"
                    [class.text-xl]="!grandparentMode()"
                    [class.sm:text-2xl]="!grandparentMode()"
                  >
                    {{ currentItem.name }}
                  </h3>
                </div>

                @if (currentItem.cost && currentItem.cost > 0) {
                  <div class="text-right shrink-0">
                    <span class="text-xs text-slate-400 font-medium block">Est. Cost</span>
                    <span class="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                      \${{ currentItem.cost.toFixed(2) }}
                    </span>
                  </div>
                }
              </div>

              <!-- Exact Storage Spot -->
              <div class="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 flex items-start gap-2.5">
                <app-icon name="map-pin" iconClass="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <span class="text-xs font-bold uppercase tracking-wider text-rose-800 dark:text-rose-300 block">
                    Exact Home Storage Spot
                  </span>
                  <span
                    class="font-bold text-rose-950 dark:text-rose-100"
                    [class.text-lg]="grandparentMode()"
                    [class.sm:text-xl]="grandparentMode()"
                    [class.text-sm]="!grandparentMode()"
                    [class.sm:text-base]="!grandparentMode()"
                  >
                    {{ currentItem.location }}
                  </span>
                </div>
              </div>

              <!-- Quantity & Date -->
              <div class="grid grid-cols-2 gap-3 text-xs sm:text-sm">
                <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
                  <span class="text-slate-400 text-xs block">Quantity in House</span>
                  <span class="font-bold text-slate-900 dark:text-white text-base">
                    {{ currentItem.quantity || 1 }} pcs
                  </span>
                </div>
                <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
                  <span class="text-slate-400 text-xs block">Registered Date</span>
                  <span class="font-medium text-slate-700 dark:text-slate-300">
                    {{ formatDate(currentItem.createdAt) }}
                  </span>
                </div>
              </div>

              <!-- Tags -->
              @if (parsedTags().length > 0) {
                <div>
                  <span class="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                    Category Tags
                  </span>
                  <div class="flex flex-wrap gap-1.5">
                    @for (tag of parsedTags(); track tag) {
                      <span class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        #{{ tag }}
                      </span>
                    }
                  </div>
                </div>
              }

              <!-- Notes -->
              @if (currentItem.notes) {
                <div>
                  <span class="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Family Notes
                  </span>
                  <p class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 text-sm whitespace-pre-wrap">
                    {{ currentItem.notes }}
                  </p>
                </div>
              }
            } @else {
              <!-- Edit Mode Form -->
              <div class="space-y-4">
                <div>
                  <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Item Name
                  </label>
                  <input
                    type="text"
                    [(ngModel)]="name"
                    class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm font-semibold"
                  />
                </div>

                <div>
                  <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Owner
                  </label>
                  <select
                    [(ngModel)]="owner"
                    class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm font-semibold"
                  >
                    @for (p of members(); track p.id) {
                      <option [value]="p.name">{{ p.avatar }} {{ p.name }}</option>
                    }
                  </select>
                </div>

                <div>
                  <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Home Storage Spot (Room / Drawer)
                  </label>
                  <input
                    type="text"
                    [(ngModel)]="location"
                    class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm font-semibold mb-1"
                  />
                  <div class="flex flex-wrap gap-1 text-xs">
                    @for (loc of quickLocations; track loc) {
                      <button
                        type="button"
                        (click)="location = loc"
                        class="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px]"
                      >
                        {{ loc }}
                      </button>
                    }
                  </div>
                </div>

                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Category
                    </label>
                    <select
                      [(ngModel)]="category"
                      class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm"
                    >
                      @for (c of categoryPresets; track c.id) {
                        <option [value]="c.name">{{ c.icon }} {{ c.name }}</option>
                      }
                    </select>
                  </div>

                  <div>
                    <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Cost ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      [(ngModel)]="cost"
                      class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Notes
                  </label>
                  <textarea
                    rows="2"
                    [(ngModel)]="notes"
                    class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm"
                  ></textarea>
                </div>
              </div>
            }

            <!-- Inline Delete Confirmation -->
            @if (confirmingDelete()) {
              <div class="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 flex flex-wrap items-center justify-between gap-2 animate-fadeIn">
                <span class="text-xs font-semibold text-rose-800 dark:text-rose-200">
                  Remove "{{ currentItem.name }}" from inventory?
                </span>
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    (click)="confirmingDelete.set(false)"
                    class="px-3 py-1 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold border border-slate-200 dark:border-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    (click)="confirmDelete(currentItem)"
                    [disabled]="isDeleting()"
                    class="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                  >
                    {{ isDeleting() ? 'Removing...' : 'Yes, Remove' }}
                  </button>
                </div>
              </div>
            }

            <!-- Action Buttons -->
            <div class="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              @if (!isEditing()) {
                <button
                  type="button"
                  (click)="confirmingDelete.set(true)"
                  [disabled]="isDeleting()"
                  class="px-3.5 py-2 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition"
                >
                  <app-icon name="trash-2" iconClass="w-4 h-4" />
                  <span>Remove Item</span>
                </button>

                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    (click)="startEdit(currentItem)"
                    class="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition"
                  >
                    <app-icon name="edit-2" iconClass="w-4 h-4" />
                    <span>Edit Location / Details</span>
                  </button>
                  <button
                    type="button"
                    (click)="closeModal.emit()"
                    class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold transition"
                  >
                    Done
                  </button>
                </div>
              } @else {
                <div class="flex items-center justify-end gap-2 w-full">
                  <button
                    type="button"
                    (click)="isEditing.set(false)"
                    class="px-4 py-2 rounded-xl text-slate-600 text-xs sm:text-sm font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    (click)="handleSave(currentItem)"
                    [disabled]="isSaving()"
                    class="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-md"
                  >
                    <app-icon name="check" iconClass="w-4 h-4" />
                    <span>{{ isSaving() ? 'Saving...' : 'Save Changes' }}</span>
                  </button>
                </div>
              }
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class ItemDetailModalComponent {
  private readonly inventoryService = inject(FirebaseInventoryService);

  readonly item = input<InventoryItem | null>(null);
  readonly members = input<FamilyMember[]>(OWNER_PRESETS);
  readonly grandparentMode = input<boolean>(false);

  readonly closeModal = output<void>();
  readonly itemUpdated = output<InventoryItem>();

  readonly categoryPresets = CATEGORY_PRESETS;
  readonly quickLocations = COMMON_LOCATIONS.slice(0, 4);

  readonly isEditing = signal(false);
  readonly isSaving = signal(false);
  readonly isDeleting = signal(false);
  readonly confirmingDelete = signal(false);

  name = '';
  owner = '';
  category = '';
  location = '';
  cost = '';
  quantity = 1;
  notes = '';
  tags = '';

  readonly ownerDetails = computed(() => {
    const it = this.item();
    return getOwnerDetails(it?.owner || '', this.members());
  });

  readonly categoryDetails = computed(() => {
    const it = this.item();
    return getCategoryDetails(it?.category || '');
  });

  readonly parsedTags = computed(() =>
    (this.item()?.tags || '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
  );

  constructor() {
    effect(() => {
      const it = this.item();
      this.isEditing.set(false);
      this.confirmingDelete.set(false);
      if (it) {
        this.syncFields(it);
      }
    });
  }

  private syncFields(it: InventoryItem): void {
    this.name = it.name;
    this.owner = it.owner;
    this.category = it.category;
    this.location = it.location;
    this.cost = it.cost ? String(it.cost) : '';
    this.quantity = it.quantity || 1;
    this.notes = it.notes || '';
    this.tags = it.tags || '';
  }

  formatDate(dateStr?: string): string {
    return dateStr ? new Date(dateStr).toLocaleDateString() : 'Recent';
  }

  startEdit(it: InventoryItem): void {
    this.syncFields(it);
    this.confirmingDelete.set(false);
    this.isEditing.set(true);
  }

  handleSpeak(it: InventoryItem): void {
    const costText = it.cost ? `valued at ${it.cost} dollars` : '';
    const textToSpeak = `${it.name}. Owned by ${this.ownerDetails().name}. Stored in ${it.location}. Quantity: ${it.quantity || 1}. ${it.notes ? `Notes: ${it.notes}` : ''} ${costText}`;
    speakText(textToSpeak);
  }

  async handleSave(it: InventoryItem): Promise<void> {
    this.isSaving.set(true);
    try {
      const updatedItem: InventoryItem = {
        ...it,
        name: this.name.trim(),
        owner: this.owner.trim(),
        category: this.category.trim(),
        location: this.location.trim(),
        cost: this.cost ? parseFloat(String(this.cost)) : 0,
        quantity: Number(this.quantity) > 0 ? Number(this.quantity) : 1,
        notes: this.notes.trim(),
        tags: this.tags.trim(),
        updatedAt: new Date().toISOString(),
      };
      await this.inventoryService.saveInventoryItem(updatedItem);
      this.itemUpdated.emit(updatedItem);
      this.isEditing.set(false);
    } catch (err) {
      console.error('Failed to update item:', err);
    } finally {
      this.isSaving.set(false);
    }
  }

  async confirmDelete(it: InventoryItem): Promise<void> {
    this.isDeleting.set(true);
    try {
      await this.inventoryService.deleteInventoryItem(it.id);
      this.confirmingDelete.set(false);
      this.closeModal.emit();
    } catch (err) {
      console.error('Failed to delete item:', err);
    } finally {
      this.isDeleting.set(false);
    }
  }
}
