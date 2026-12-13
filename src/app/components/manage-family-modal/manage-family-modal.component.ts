import { Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FamilyMember, InventoryItem } from '../../models/inventory.models';
import { FirebaseInventoryService } from '../../services/firebase-inventory.service';
import { AppIconComponent } from '../icon/app-icon.component';

@Component({
  selector: 'app-manage-family-modal',
  standalone: true,
  imports: [FormsModule, AppIconComponent],
  template: `
    @if (isOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto animate-fadeIn">
        <div class="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
          <!-- Header -->
          <div class="flex items-center justify-between p-4 sm:p-6 border-b border-slate-200 dark:border-slate-800">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/20">
                <app-icon name="users" iconClass="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div>
                <h3
                  class="font-bold text-slate-900 dark:text-white"
                  [class.text-2xl]="grandparentMode()"
                  [class.text-lg]="!grandparentMode()"
                  [class.sm:text-xl]="!grandparentMode()"
                >
                  Edit Family Members
                </h3>
                <p class="text-xs text-slate-500 dark:text-slate-400">
                  Rename kids, parents, grandparents, pets, or add members for this home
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

          <!-- Notice on auto-updating items -->
          @if (renameItemsCountNotice()) {
            <div class="mx-4 sm:mx-6 mt-4 p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 text-amber-900 dark:text-amber-200 text-xs sm:text-sm flex items-start gap-2">
              <app-icon name="shield-alert" iconClass="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{{ renameItemsCountNotice() }}</span>
            </div>
          }

          <!-- Member List -->
          <div class="p-4 sm:p-6 space-y-3.5 max-h-[60vh] overflow-y-auto">
            @for (member of members(); track member.id) {
              <div class="p-3.5 sm:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-3 transition">
                @if (editingId() !== member.id) {
                  <div class="flex items-center justify-between gap-3">
                    <div class="flex items-center gap-3">
                      <span class="text-3xl p-1.5 rounded-2xl bg-white dark:bg-slate-700 shadow-sm">
                        {{ member.avatar }}
                      </span>
                      <div>
                        <div class="flex items-center gap-2">
                          <h4 class="font-bold text-slate-900 dark:text-white text-sm sm:text-base">
                            {{ member.name }}
                          </h4>
                          <span class="text-xs px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-medium capitalize">
                            {{ member.role }}
                          </span>
                        </div>
                        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Short label: <span class="font-semibold text-slate-700 dark:text-slate-300">{{ member.shortLabel }}</span>
                          • {{ getMemberItemCount(member.name) }} {{ getMemberItemCount(member.name) === 1 ? 'item' : 'items' }} owned
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      (click)="startEditing(member)"
                      class="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs flex items-center gap-1.5 transition shadow-xs"
                    >
                      <app-icon name="edit-2" iconClass="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      <span>Rename</span>
                    </button>
                  </div>
                } @else {
                  <!-- Inline Edit Form -->
                  <div class="space-y-3 pt-1">
                    <div class="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                      <app-icon name="edit-2" iconClass="w-3.5 h-3.5" /> Editing: {{ member.name }}
                    </div>

                    <div>
                      <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Emoji Avatar
                      </label>
                      <div class="flex flex-wrap gap-1.5">
                        @for (emoji of emojiOptions; track emoji) {
                          <button
                            type="button"
                            (click)="editAvatar = emoji"
                            class="w-9 h-9 rounded-xl flex items-center justify-center text-lg transition"
                            [class.bg-indigo-600]="editAvatar === emoji"
                            [class.text-white]="editAvatar === emoji"
                            [class.shadow-md]="editAvatar === emoji"
                            [class.bg-white]="editAvatar !== emoji"
                            [class.dark:bg-slate-700]="editAvatar !== emoji"
                            [class.border]="editAvatar !== emoji"
                            [class.border-slate-200]="editAvatar !== emoji"
                            [class.dark:border-slate-600]="editAvatar !== emoji"
                            [class.hover:bg-slate-100]="editAvatar !== emoji"
                          >
                            {{ emoji }}
                          </button>
                        }
                      </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Full Name (e.g. Leo (Kid 1) or Alexander) *
                        </label>
                        <input
                          type="text"
                          required
                          [(ngModel)]="editName"
                          class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                      <div>
                        <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Short Button Label (e.g. Leo) *
                        </label>
                        <input
                          type="text"
                          required
                          [(ngModel)]="editShortLabel"
                          class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    </div>

                    <div class="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        (click)="cancelEditing()"
                        class="px-3.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold text-xs hover:bg-slate-100"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        [disabled]="isSaving() || !editName.trim()"
                        (click)="handleSaveEdit(member)"
                        class="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1 shadow-sm disabled:opacity-50"
                      >
                        <app-icon name="check" iconClass="w-3.5 h-3.5" />
                        <span>{{ isSaving() ? 'Saving...' : 'Save Changes' }}</span>
                      </button>
                    </div>
                  </div>
                }
              </div>
            }

            <!-- Add New Member Section -->
            @if (!isAddingNew()) {
              <button
                type="button"
                (click)="isAddingNew.set(true)"
                class="w-full py-3 rounded-2xl border-2 border-dashed border-indigo-300 dark:border-indigo-800 hover:border-indigo-500 text-indigo-600 dark:text-indigo-400 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/20 transition"
              >
                <app-icon name="plus" iconClass="w-4 h-4" />
                <span>Add Another Family Member (e.g. Kid 3, Pet, Baby, Roommate)</span>
              </button>
            } @else {
              <form
                (ngSubmit)="handleAddNewMember()"
                class="p-4 rounded-2xl border-2 border-indigo-500 bg-indigo-50/30 dark:bg-indigo-950/20 space-y-3 animate-fadeIn"
              >
                <div class="flex items-center justify-between">
                  <h4 class="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-1.5">
                    <app-icon name="sparkles" iconClass="w-4 h-4 text-indigo-600" />
                    <span>New Family Member</span>
                  </h4>
                  <button
                    type="button"
                    (click)="isAddingNew.set(false)"
                    class="p-1 text-slate-400 hover:text-slate-600"
                  >
                    <app-icon name="x" iconClass="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Choose Avatar Emoji
                  </label>
                  <div class="flex flex-wrap gap-1.5">
                    @for (emoji of emojiOptions; track emoji) {
                      <button
                        type="button"
                        (click)="newAvatar = emoji"
                        class="w-9 h-9 rounded-xl flex items-center justify-center text-lg transition"
                        [class.bg-indigo-600]="newAvatar === emoji"
                        [class.text-white]="newAvatar === emoji"
                        [class.shadow-md]="newAvatar === emoji"
                        [class.bg-white]="newAvatar !== emoji"
                        [class.dark:bg-slate-700]="newAvatar !== emoji"
                        [class.border]="newAvatar !== emoji"
                        [class.border-slate-200]="newAvatar !== emoji"
                        [class.dark:border-slate-600]="newAvatar !== emoji"
                        [class.hover:bg-slate-100]="newAvatar !== emoji"
                      >
                        {{ emoji }}
                      </button>
                    }
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      name="newName"
                      required
                      [(ngModel)]="newName"
                      placeholder="e.g. Charlie (Baby)"
                      class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Short Label *
                    </label>
                    <input
                      type="text"
                      name="newShortLabel"
                      required
                      [(ngModel)]="newShortLabel"
                      placeholder="e.g. Charlie"
                      class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Role
                    </label>
                    <select
                      name="newRole"
                      [(ngModel)]="newRole"
                      class="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="kid">Kid / Child</option>
                      <option value="parent">Parent</option>
                      <option value="grandparent">Grandparent</option>
                      <option value="common">Common / Pet / Other</option>
                    </select>
                  </div>
                </div>

                <div class="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    (click)="isAddingNew.set(false)"
                    class="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    [disabled]="isSaving() || !newName.trim()"
                    class="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1 shadow-sm disabled:opacity-50"
                  >
                    <app-icon name="plus" iconClass="w-3.5 h-3.5" />
                    <span>{{ isSaving() ? 'Adding...' : 'Add Member' }}</span>
                  </button>
                </div>
              </form>
            }
          </div>

          <!-- Footer -->
          <div class="p-4 sm:p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between">
            <p class="text-xs text-slate-500 dark:text-slate-400">
              Names are synchronized across all devices in real-time.
            </p>
            <button
              type="button"
              (click)="closeModal.emit()"
              class="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm shadow-sm transition"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ManageFamilyModalComponent {
  private readonly inventoryService = inject(FirebaseInventoryService);

  readonly isOpen = input<boolean>(false);
  readonly homeId = input<string>('default-home');
  readonly members = input<FamilyMember[]>([]);
  readonly items = input<InventoryItem[]>([]);
  readonly grandparentMode = input<boolean>(false);

  readonly closeModal = output<void>();

  readonly emojiOptions = ['👦', '👧', '👨', '👩', '👵👴', '👵', '👴', '🧒', '👶', '🧑', '🏠', '🐾', '🐱', '🐶'];

  readonly editingId = signal<string | null>(null);
  readonly isSaving = signal(false);
  readonly renameItemsCountNotice = signal<string | null>(null);
  readonly isAddingNew = signal(false);

  editName = '';
  editShortLabel = '';
  editAvatar = '👤';

  newName = '';
  newShortLabel = '';
  newAvatar = '🧒';
  newRole: 'kid' | 'parent' | 'grandparent' | 'common' = 'kid';

  getMemberItemCount(name: string): number {
    return this.items().filter((it) => it.owner.toLowerCase() === name.toLowerCase()).length;
  }

  startEditing(member: FamilyMember): void {
    this.editingId.set(member.id);
    this.editName = member.name;
    this.editShortLabel = member.shortLabel || member.name;
    this.editAvatar = member.avatar || '👤';
    this.renameItemsCountNotice.set(null);

    const existingCount = this.getMemberItemCount(member.name);
    if (existingCount > 0) {
      this.renameItemsCountNotice.set(
        `Note: ${existingCount} items are currently assigned to "${member.name}". Renaming will automatically update all ${existingCount} items!`
      );
    }
  }

  cancelEditing(): void {
    this.editingId.set(null);
    this.renameItemsCountNotice.set(null);
  }

  async handleSaveEdit(member: FamilyMember): Promise<void> {
    if (!this.editName.trim()) return;
    this.isSaving.set(true);
    try {
      const oldName = member.name;
      const updated: FamilyMember = {
        ...member,
        homeId: this.homeId(),
        name: this.editName.trim(),
        shortLabel: this.editShortLabel.trim() || this.editName.trim(),
        avatar: this.editAvatar,
      };

      await this.inventoryService.saveFamilyMember(updated, this.homeId());

      if (oldName.trim().toLowerCase() !== this.editName.trim().toLowerCase()) {
        await this.inventoryService.updateOwnerNameInAllItems(
          oldName.trim(),
          this.editName.trim(),
          this.items()
        );
      }

      this.editingId.set(null);
      this.renameItemsCountNotice.set(null);
    } catch (err) {
      console.error('Failed to update family member:', err);
    } finally {
      this.isSaving.set(false);
    }
  }

  async handleAddNewMember(): Promise<void> {
    if (!this.newName.trim()) return;
    this.isSaving.set(true);

    const newMember: FamilyMember = {
      id: `member-${Date.now()}`,
      homeId: this.homeId(),
      name: this.newName.trim(),
      shortLabel: this.newShortLabel.trim() || this.newName.trim(),
      role: this.newRole,
      avatar: this.newAvatar,
      badgeBg:
        this.newRole === 'kid'
          ? 'bg-blue-100 dark:bg-blue-950/60'
          : this.newRole === 'parent'
            ? 'bg-indigo-100 dark:bg-indigo-950/60'
            : this.newRole === 'grandparent'
              ? 'bg-emerald-100 dark:bg-emerald-950/60'
              : 'bg-purple-100 dark:bg-purple-950/60',
      badgeText:
        this.newRole === 'kid'
          ? 'text-blue-800 dark:text-blue-200'
          : this.newRole === 'parent'
            ? 'text-indigo-800 dark:text-indigo-200'
            : this.newRole === 'grandparent'
              ? 'text-emerald-800 dark:text-emerald-200'
              : 'text-purple-800 dark:text-purple-200',
      accentBorder:
        this.newRole === 'kid'
          ? 'border-blue-400'
          : this.newRole === 'parent'
            ? 'border-indigo-400'
            : this.newRole === 'grandparent'
              ? 'border-emerald-400'
              : 'border-purple-400',
    };

    try {
      await this.inventoryService.saveFamilyMember(newMember, this.homeId());
      this.newName = '';
      this.newShortLabel = '';
      this.isAddingNew.set(false);
    } catch (err) {
      console.error('Failed to create new family member:', err);
    } finally {
      this.isSaving.set(false);
    }
  }
}
