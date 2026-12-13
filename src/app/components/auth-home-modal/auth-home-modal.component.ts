import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Household, UserProfile } from '../../models/inventory.models';
import { FirebaseInventoryService } from '../../services/firebase-inventory.service';
import { AppIconComponent } from '../icon/app-icon.component';

@Component({
  selector: 'app-auth-home-modal',
  standalone: true,
  imports: [FormsModule, AppIconComponent],
  template: `
    @if (isOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto animate-fadeIn">
        <div class="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
          <!-- Header -->
          <div class="flex items-center justify-between p-4 sm:p-6 border-b border-slate-200 dark:border-slate-800">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/20 text-xl">
                {{ activeHousehold().icon || '🏡' }}
              </div>
              <div>
                <h3
                  class="font-bold text-slate-900 dark:text-white"
                  [class.text-2xl]="grandparentMode()"
                  [class.text-lg]="!grandparentMode()"
                  [class.sm:text-xl]="!grandparentMode()"
                >
                  Homes &amp; Family Profile
                </h3>
                <p class="text-xs text-slate-500">
                  Current Home: <strong class="text-indigo-600 dark:text-indigo-400">{{ activeHousehold().name }}</strong>
                  • PIN Code: <code class="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">{{ activeHousehold().accessCode }}</code>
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

          <!-- Tab Navigation -->
          <div class="flex border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3 sm:px-6 overflow-x-auto text-xs sm:text-sm">
            <button
              type="button"
              (click)="activeTab.set('switch')"
              class="py-3 px-3 font-bold border-b-2 whitespace-nowrap transition flex items-center gap-1.5"
              [class.border-indigo-600]="activeTab() === 'switch'"
              [class.text-indigo-600]="activeTab() === 'switch'"
              [class.dark:text-indigo-400]="activeTab() === 'switch'"
              [class.border-transparent]="activeTab() !== 'switch'"
              [class.text-slate-500]="activeTab() !== 'switch'"
              [class.hover:text-slate-700]="activeTab() !== 'switch'"
            >
              <app-icon name="home" iconClass="w-4 h-4" />
              <span>My Homes ({{ households().length }})</span>
            </button>
            <button
              type="button"
              (click)="activeTab.set('join')"
              class="py-3 px-3 font-bold border-b-2 whitespace-nowrap transition flex items-center gap-1.5"
              [class.border-indigo-600]="activeTab() === 'join'"
              [class.text-indigo-600]="activeTab() === 'join'"
              [class.dark:text-indigo-400]="activeTab() === 'join'"
              [class.border-transparent]="activeTab() !== 'join'"
              [class.text-slate-500]="activeTab() !== 'join'"
              [class.hover:text-slate-700]="activeTab() !== 'join'"
            >
              <app-icon name="key-round" iconClass="w-4 h-4" />
              <span>Join with Code</span>
            </button>
            <button
              type="button"
              (click)="activeTab.set('create')"
              class="py-3 px-3 font-bold border-b-2 whitespace-nowrap transition flex items-center gap-1.5"
              [class.border-indigo-600]="activeTab() === 'create'"
              [class.text-indigo-600]="activeTab() === 'create'"
              [class.dark:text-indigo-400]="activeTab() === 'create'"
              [class.border-transparent]="activeTab() !== 'create'"
              [class.text-slate-500]="activeTab() !== 'create'"
              [class.hover:text-slate-700]="activeTab() !== 'create'"
            >
              <app-icon name="plus" iconClass="w-4 h-4" />
              <span>Add New Home</span>
            </button>
            <button
              type="button"
              (click)="activeTab.set('profile')"
              class="py-3 px-3 font-bold border-b-2 whitespace-nowrap transition flex items-center gap-1.5"
              [class.border-indigo-600]="activeTab() === 'profile'"
              [class.text-indigo-600]="activeTab() === 'profile'"
              [class.dark:text-indigo-400]="activeTab() === 'profile'"
              [class.border-transparent]="activeTab() !== 'profile'"
              [class.text-slate-500]="activeTab() !== 'profile'"
              [class.hover:text-slate-700]="activeTab() !== 'profile'"
            >
              <app-icon name="user" iconClass="w-4 h-4" />
              <span>My Profile ({{ userProfile().displayName }})</span>
            </button>
          </div>

          <!-- Modal Body -->
          <div class="p-4 sm:p-6 space-y-4 max-h-[65vh] overflow-y-auto">
            <!-- TAB 1: SWITCH HOMES -->
            @if (activeTab() === 'switch') {
              <div class="space-y-3">
                <div class="text-xs text-slate-500 flex items-center justify-between">
                  <span>Select which home or property inventory to manage:</span>
                  <span class="font-semibold text-indigo-600">
                    Logged in as {{ userProfile().displayName }} ({{ userProfile().avatar }})
                  </span>
                </div>

                <div class="space-y-2.5">
                  @for (h of households(); track h.id) {
                    <div
                      (click)="pickHousehold(h)"
                      class="p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3"
                      [class.bg-indigo-50]="h.id === activeHousehold().id"
                      [class.dark:bg-indigo-950/40]="h.id === activeHousehold().id"
                      [class.border-indigo-500]="h.id === activeHousehold().id"
                      [class.shadow-sm]="h.id === activeHousehold().id"
                      [class.ring-1]="h.id === activeHousehold().id"
                      [class.ring-indigo-500]="h.id === activeHousehold().id"
                      [class.bg-slate-50]="h.id !== activeHousehold().id"
                      [class.dark:bg-slate-800/60]="h.id !== activeHousehold().id"
                      [class.border-slate-200]="h.id !== activeHousehold().id"
                      [class.dark:border-slate-700]="h.id !== activeHousehold().id"
                      [class.hover:border-indigo-300]="h.id !== activeHousehold().id"
                    >
                      <div class="flex items-center gap-3.5">
                        <span class="text-3xl p-2 rounded-2xl bg-white dark:bg-slate-700 shadow-sm">
                          {{ h.icon || '🏡' }}
                        </span>
                        <div>
                          <div class="flex items-center gap-2">
                            <span class="font-bold text-slate-900 dark:text-white text-base">
                              {{ h.name }}
                            </span>
                            @if (h.id === activeHousehold().id) {
                              <span class="px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-600 text-white">
                                Active Home
                              </span>
                            }
                          </div>
                          <div class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-2">
                            <span>Access PIN / Code:</span>
                            <code class="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                              {{ h.accessCode }}
                            </code>
                          </div>
                        </div>
                      </div>

                      <div class="flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                        <span>{{ h.id === activeHousehold().id ? 'Current' : 'Switch' }}</span>
                        <app-icon name="chevron-right" iconClass="w-4 h-4" />
                      </div>
                    </div>
                  }
                </div>

                <div class="pt-2 flex gap-2">
                  <button
                    type="button"
                    (click)="activeTab.set('create')"
                    class="flex-1 py-2.5 rounded-xl border border-dashed border-indigo-300 text-indigo-600 dark:text-indigo-400 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 transition"
                  >
                    <app-icon name="plus" iconClass="w-3.5 h-3.5" />
                    <span>Add 2nd Home (Vacation House / Apartment)</span>
                  </button>
                  <button
                    type="button"
                    (click)="activeTab.set('join')"
                    class="py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center gap-1.5 hover:bg-slate-200"
                  >
                    <app-icon name="key-round" iconClass="w-3.5 h-3.5" />
                    <span>Join with Code</span>
                  </button>
                </div>
              </div>
            }

            <!-- TAB 2: JOIN HOME WITH CODE -->
            @if (activeTab() === 'join') {
              <form (ngSubmit)="handleJoinByCode()" class="space-y-4">
                <div class="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-xs text-indigo-900 dark:text-indigo-200 flex items-start gap-2.5">
                  <app-icon name="key-round" iconClass="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                  <div>
                    <strong class="block font-bold mb-0.5">Enter Family Home Code or Password</strong>
                    Ask the family member who created the home for their unique access code or PIN (e.g., "myfamily-home" or "lakehouse-1234"). Entering it links this phone instantly.
                  </div>
                </div>

                @if (joinError()) {
                  <div class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                    {{ joinError() }}
                  </div>
                }

                <div>
                  <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Home Code / Passphrase *
                  </label>
                  <input
                    type="text"
                    name="joinCode"
                    required
                    [(ngModel)]="joinCode"
                    placeholder="e.g. main-home, myfamily-4091, beach-house"
                    class="w-full px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-base font-semibold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div class="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    (click)="activeTab.set('switch')"
                    class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-600"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    [disabled]="isJoining() || !joinCode.trim()"
                    class="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md disabled:opacity-50 flex items-center gap-1.5"
                  >
                    <app-icon name="check" iconClass="w-4 h-4" />
                    <span>{{ isJoining() ? 'Connecting...' : 'Connect to Home' }}</span>
                  </button>
                </div>
              </form>
            }

            <!-- TAB 3: CREATE NEW HOME -->
            @if (activeTab() === 'create') {
              <form (ngSubmit)="handleCreateHome()" class="space-y-4">
                <div class="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-xs text-indigo-900 dark:text-indigo-200">
                  <strong class="block font-bold mb-0.5">Setup a Separate Home or Family Space</strong>
                  Add another residence (e.g. Vacation Cabin, Rental Property, Grandparents' House, or Storage Unit). It has its own dedicated inventory, rooms, and family members.
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Property Icon
                  </label>
                  <div class="flex flex-wrap gap-2">
                    @for (icon of homeIcons; track icon) {
                      <button
                        type="button"
                        (click)="newHomeIcon = icon"
                        class="w-10 h-10 rounded-2xl flex items-center justify-center text-xl transition"
                        [class.bg-indigo-600]="newHomeIcon === icon"
                        [class.text-white]="newHomeIcon === icon"
                        [class.shadow-md]="newHomeIcon === icon"
                        [class.bg-slate-100]="newHomeIcon !== icon"
                        [class.dark:bg-slate-800]="newHomeIcon !== icon"
                        [class.border]="newHomeIcon !== icon"
                        [class.border-slate-200]="newHomeIcon !== icon"
                        [class.dark:border-slate-700]="newHomeIcon !== icon"
                        [class.hover:bg-slate-200]="newHomeIcon !== icon"
                      >
                        {{ icon }}
                      </button>
                    }
                  </div>
                </div>

                <div>
                  <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Home / Property Name *
                  </label>
                  <input
                    type="text"
                    name="newHomeName"
                    required
                    [(ngModel)]="newHomeName"
                    placeholder="e.g. Vacation Lake House, Downtown Condo, Grandpa's Cottage"
                    class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Custom Access PIN / Code (Share this with family)
                  </label>
                  <input
                    type="text"
                    name="newHomeCode"
                    [(ngModel)]="newHomeCode"
                    placeholder="Optional: leave blank to auto-generate (e.g. lakehouse-2026)"
                    class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div class="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    (click)="activeTab.set('switch')"
                    class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    [disabled]="isCreating() || !newHomeName.trim()"
                    class="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md disabled:opacity-50 flex items-center gap-1.5"
                  >
                    <app-icon name="plus" iconClass="w-4 h-4" />
                    <span>{{ isCreating() ? 'Creating...' : 'Create & Open Home' }}</span>
                  </button>
                </div>
              </form>
            }

            <!-- TAB 4: USER PROFILE -->
            @if (activeTab() === 'profile') {
              <form (ngSubmit)="handleSaveProfile()" class="space-y-4">
                <div class="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-xs text-indigo-900 dark:text-indigo-200">
                  <strong class="block font-bold mb-0.5">Your User Identity on This Device</strong>
                  Customize who is using this phone or tablet so items added from your device can default to you.
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Your Avatar Icon
                  </label>
                  <div class="flex flex-wrap gap-2">
                    @for (av of userAvatars; track av) {
                      <button
                        type="button"
                        (click)="profileAvatar = av"
                        class="w-10 h-10 rounded-2xl flex items-center justify-center text-xl transition"
                        [class.bg-indigo-600]="profileAvatar === av"
                        [class.text-white]="profileAvatar === av"
                        [class.shadow-md]="profileAvatar === av"
                        [class.bg-slate-100]="profileAvatar !== av"
                        [class.dark:bg-slate-800]="profileAvatar !== av"
                        [class.border]="profileAvatar !== av"
                        [class.border-slate-200]="profileAvatar !== av"
                        [class.dark:border-slate-700]="profileAvatar !== av"
                        [class.hover:bg-slate-200]="profileAvatar !== av"
                      >
                        {{ av }}
                      </button>
                    }
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      name="profileName"
                      required
                      [(ngModel)]="profileName"
                      placeholder="e.g. Dad, Mom, Leo, Grandma Mary"
                      class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Family Role
                    </label>
                    <select
                      name="profileRole"
                      [(ngModel)]="profileRole"
                      class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="parent">Parent / Adult</option>
                      <option value="kid">Kid / Child</option>
                      <option value="grandparent">Grandparent</option>
                      <option value="member">Family Member / Roommate</option>
                    </select>
                  </div>
                </div>

                <div class="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    (click)="activeTab.set('switch')"
                    class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    class="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md flex items-center gap-1.5"
                  >
                    <app-icon name="check" iconClass="w-4 h-4" />
                    <span>Save Profile</span>
                  </button>
                </div>
              </form>
            }
          </div>

          <!-- Footer -->
          <div class="p-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>Every home has its own private items and members.</span>
            <button
              type="button"
              (click)="closeModal.emit()"
              class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class AuthHomeModalComponent {
  private readonly inventoryService = inject(FirebaseInventoryService);

  readonly isOpen = input<boolean>(false);
  readonly userProfile = input.required<UserProfile>();
  readonly activeHousehold = input.required<Household>();
  readonly households = input<Household[]>([]);
  readonly grandparentMode = input<boolean>(false);

  readonly closeModal = output<void>();
  readonly selectHousehold = output<Household>();
  readonly addHousehold = output<Household>();
  readonly updateProfile = output<UserProfile>();

  readonly homeIcons = ['🏡', '🏖️', '🏢', '🏔️', '⛺', '🏠', '🏘️'];
  readonly userAvatars = ['👩', '👨', '👧', '👦', '👵', '👴', '🧒', '🐶', '🐱'];

  readonly activeTab = signal<'switch' | 'join' | 'create' | 'profile'>('switch');
  readonly joinError = signal<string | null>(null);
  readonly isJoining = signal(false);
  readonly isCreating = signal(false);

  joinCode = '';
  newHomeName = '';
  newHomeCode = '';
  newHomeIcon = '🏡';

  profileName = 'Parent';
  profileRole: 'kid' | 'parent' | 'grandparent' | 'member' = 'parent';
  profileAvatar = '👩';

  constructor() {
    effect(() => {
      const p = this.userProfile();
      this.profileName = p.displayName || 'Parent';
      this.profileRole = p.role || 'parent';
      this.profileAvatar = p.avatar || '👩';
    });
  }

  pickHousehold(h: Household): void {
    this.selectHousehold.emit(h);
    this.closeModal.emit();
  }

  async handleJoinByCode(): Promise<void> {
    if (!this.joinCode.trim()) return;
    this.isJoining.set(true);
    this.joinError.set(null);

    try {
      const found = await this.inventoryService.findHouseholdByCode(this.joinCode.trim());
      if (!found) {
        this.joinError.set(
          `No home found with code "${this.joinCode.trim()}". Check with family for the exact PIN/code!`
        );
        return;
      }

      this.addHousehold.emit(found);
      this.selectHousehold.emit(found);

      const profile = this.userProfile();
      const nextJoined = Array.from(new Set([...profile.joinedHomeIds, found.id]));
      const nextProfile: UserProfile = {
        ...profile,
        activeHomeId: found.id,
        joinedHomeIds: nextJoined,
      };
      this.updateProfile.emit(nextProfile);

      this.joinCode = '';
      this.activeTab.set('switch');
    } catch {
      this.joinError.set('Failed to join home. Please try again.');
    } finally {
      this.isJoining.set(false);
    }
  }

  async handleCreateHome(): Promise<void> {
    if (!this.newHomeName.trim()) return;
    this.isCreating.set(true);

    const generatedCode = (
      this.newHomeCode.trim() ||
      `${this.newHomeName.trim().toLowerCase().replace(/[^a-z0-9]/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`
    ).toLowerCase();

    const newHome: Household = {
      id: `home-${Date.now()}`,
      name: this.newHomeName.trim(),
      accessCode: generatedCode,
      icon: this.newHomeIcon,
      createdAt: new Date().toISOString(),
    };

    try {
      await this.inventoryService.saveHousehold(newHome);
      this.addHousehold.emit(newHome);
      this.selectHousehold.emit(newHome);

      const profile = this.userProfile();
      const nextJoined = Array.from(new Set([...profile.joinedHomeIds, newHome.id]));
      const nextProfile: UserProfile = {
        ...profile,
        activeHomeId: newHome.id,
        joinedHomeIds: nextJoined,
      };
      this.updateProfile.emit(nextProfile);

      this.newHomeName = '';
      this.newHomeCode = '';
      this.activeTab.set('switch');
    } catch (err) {
      console.error('Failed to create household:', err);
    } finally {
      this.isCreating.set(false);
    }
  }

  handleSaveProfile(): void {
    const updated: UserProfile = {
      ...this.userProfile(),
      displayName: this.profileName.trim(),
      role: this.profileRole,
      avatar: this.profileAvatar,
    };
    this.updateProfile.emit(updated);
    this.activeTab.set('switch');
  }
}
