import { Component, inject, signal } from '@angular/core';
import { InventoryItem } from './models/inventory.models';
import { FirebaseInventoryService } from './services/firebase-inventory.service';
import { NavbarComponent } from './components/navbar/navbar.component';
import { SmartSearchBarComponent } from './components/smart-search-bar/smart-search-bar.component';
import { OwnerOverviewComponent } from './components/owner-overview/owner-overview.component';
import { FolderNavigationComponent } from './components/folder-navigation/folder-navigation.component';
import { ItemCardComponent } from './components/item-card/item-card.component';
import { ItemCaptureModalComponent } from './components/item-capture-modal/item-capture-modal.component';
import { ItemDetailModalComponent } from './components/item-detail-modal/item-detail-modal.component';
import { ManageFamilyModalComponent } from './components/manage-family-modal/manage-family-modal.component';
import { AuthHomeModalComponent } from './components/auth-home-modal/auth-home-modal.component';
import { ExportModalComponent } from './components/export-modal/export-modal.component';
import { MultiDeviceSyncModalComponent } from './components/multi-device-sync-modal/multi-device-sync-modal.component';
import { AppIconComponent } from './components/icon/app-icon.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    NavbarComponent,
    SmartSearchBarComponent,
    OwnerOverviewComponent,
    FolderNavigationComponent,
    ItemCardComponent,
    ItemCaptureModalComponent,
    ItemDetailModalComponent,
    ManageFamilyModalComponent,
    AuthHomeModalComponent,
    ExportModalComponent,
    MultiDeviceSyncModalComponent,
    AppIconComponent,
  ],
  template: `
    <div
      class="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-all pb-24 sm:pb-12"
      [class.text-lg]="store.grandparentMode()"
      [class.text-sm]="!store.grandparentMode()"
      [class.sm:text-base]="!store.grandparentMode()"
    >
      <!-- Top Navigation -->
      <app-navbar
        [activeHousehold]="store.activeHousehold()"
        [userProfile]="store.userProfile()"
        [grandparentMode]="store.grandparentMode()"
        [totalItemsCount]="store.items().length"
        [totalQuantity]="store.totalQuantity()"
        (openAddModal)="isAddModalOpen.set(true)"
        (openExportModal)="isExportModalOpen.set(true)"
        (openSyncModal)="isSyncModalOpen.set(true)"
        (openManageFamily)="isManageFamilyOpen.set(true)"
        (openAuthHome)="isAuthHomeOpen.set(true)"
        (toggleGrandparentMode)="store.toggleGrandparentMode()"
      />

      <!-- Main Content Area -->
      <main class="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 sm:space-y-8">
        <!-- Multi-Home Quick Switch Bar -->
        <div class="flex flex-wrap items-center justify-between gap-3 p-3 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div class="flex items-center gap-2.5">
            <span class="text-2xl p-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60">
              {{ store.activeHousehold().icon || '🏡' }}
            </span>
            <div>
              <div class="flex items-center gap-2">
                <span class="font-bold text-slate-900 dark:text-white text-sm sm:text-base">
                  Managing: {{ store.activeHousehold().name }}
                </span>
                <span class="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  PIN: {{ store.activeHousehold().accessCode }}
                </span>
              </div>
              <p class="text-xs text-slate-500">
                User: <strong>{{ store.userProfile().displayName }}</strong> ({{ store.userProfile().avatar }} {{ store.userProfile().role }}) •
                {{ store.households().length }} {{ store.households().length === 1 ? 'home' : 'homes' }} configured
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <button
              type="button"
              (click)="isAuthHomeOpen.set(true)"
              class="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center gap-1.5 transition border border-indigo-200 dark:border-indigo-800"
            >
              <app-icon name="home" iconClass="w-3.5 h-3.5" />
              <span>Switch / Add Home</span>
            </button>
          </div>
        </div>

        <!-- Search & Duplicate Check Section -->
        <app-smart-search-bar
          [searchQuery]="store.searchQuery()"
          [items]="store.items()"
          [matchingCount]="store.filteredItems().length"
          [totalQuantity]="store.filteredQuantity()"
          [grandparentMode]="store.grandparentMode()"
          (searchChange)="store.searchQuery.set($event)"
        />

        <!-- Who Owns What (Family Member Horizontal Bar) -->
        <app-owner-overview
          [items]="store.items()"
          [members]="store.members()"
          [selectedOwner]="store.selectedOwner()"
          [grandparentMode]="store.grandparentMode()"
          (selectOwner)="store.selectedOwner.set($event)"
          (openManageFamily)="isManageFamilyOpen.set(true)"
        />

        <!-- Folder Organization (Category / Home Location / Tags) -->
        <app-folder-navigation
          [items]="store.items()"
          [folderMode]="store.folderMode()"
          [selectedFolder]="store.selectedFolder()"
          [grandparentMode]="store.grandparentMode()"
          (folderModeChange)="store.folderMode.set($event)"
          (selectFolder)="store.selectedFolder.set($event)"
        />

        <!-- Active Filter Indicators -->
        @if (store.selectedOwner() || store.selectedFolder() || store.searchQuery()) {
          <div class="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/80">
            <div class="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-indigo-900 dark:text-indigo-200 font-semibold">
              <span>Filtering by:</span>
              @if (store.selectedOwner()) {
                <span class="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold">
                  Owner: {{ store.selectedOwner() }}
                </span>
              }
              @if (store.selectedFolder()) {
                <span class="px-2.5 py-1 rounded-lg bg-purple-600 text-white font-bold">
                  Folder: {{ store.selectedFolder() }}
                </span>
              }
              @if (store.searchQuery()) {
                <span class="px-2.5 py-1 rounded-lg bg-slate-800 text-white font-bold">
                  "{{ store.searchQuery() }}"
                </span>
              }
            </div>

            <button
              type="button"
              (click)="store.clearAllFilters()"
              class="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Clear all filters
            </button>
          </div>
        }

        <!-- Items Grid View -->
        @if (store.filteredItems().length > 0) {
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            @for (item of store.filteredItems(); track item.id) {
              <app-item-card
                [item]="item"
                [members]="store.members()"
                [grandparentMode]="store.grandparentMode()"
                (cardClick)="selectedItemForDetails.set(item)"
              />
            }
          </div>
        } @else {
          <div class="p-8 sm:p-12 rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 text-center space-y-4">
            <div class="w-16 h-16 rounded-3xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 mx-auto flex items-center justify-center">
              <app-icon name="search" iconClass="w-8 h-8" />
            </div>
            <div class="space-y-1">
              <h4 class="font-bold text-slate-800 dark:text-slate-100 text-lg">
                No matching items in {{ store.activeHousehold().name }}
              </h4>
              <p class="text-slate-500 text-xs sm:text-sm max-w-md mx-auto">
                Try searching for a different item name, check all owners, or take a quick photo of
                an item to add it to this home!
              </p>
            </div>
            <button
              type="button"
              (click)="isAddModalOpen.set(true)"
              class="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-700 transition"
            >
              Take Photo to Add Item
            </button>
          </div>
        }
      </main>

      <!-- Mobile Floating Action Bottom Bar -->
      <div class="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 p-3 flex items-center justify-around">
        <button
          type="button"
          (click)="isAuthHomeOpen.set(true)"
          class="flex flex-col items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-indigo-600 text-xs font-semibold"
        >
          <app-icon name="home" iconClass="w-5 h-5" />
          <span>Homes</span>
        </button>

        <button
          type="button"
          (click)="isAddModalOpen.set(true)"
          class="relative -top-5 w-14 h-14 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-xl shadow-indigo-600/40 border-4 border-slate-50 dark:border-slate-950 active:scale-95 transition"
        >
          <app-icon name="camera" iconClass="w-6 h-6 animate-pulse" />
        </button>

        <button
          type="button"
          (click)="isManageFamilyOpen.set(true)"
          class="flex flex-col items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-indigo-600 text-xs font-semibold"
        >
          <app-icon name="users" iconClass="w-5 h-5" />
          <span>Family</span>
        </button>

        <button
          type="button"
          (click)="isExportModalOpen.set(true)"
          class="flex flex-col items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-emerald-600 text-xs font-semibold"
        >
          <app-icon name="file-spreadsheet" iconClass="w-5 h-5" />
          <span>Export</span>
        </button>
      </div>

      <!-- Modals -->
      <app-auth-home-modal
        [isOpen]="isAuthHomeOpen()"
        [userProfile]="store.userProfile()"
        [activeHousehold]="store.activeHousehold()"
        [households]="store.households()"
        [grandparentMode]="store.grandparentMode()"
        (closeModal)="isAuthHomeOpen.set(false)"
        (selectHousehold)="store.selectHousehold($event)"
        (addHousehold)="store.addOrUpdateHouseholdInList($event)"
        (updateProfile)="store.updateUserProfileState($event)"
      />

      <app-item-capture-modal
        [isOpen]="isAddModalOpen()"
        [homeId]="store.activeHousehold().id"
        [existingItems]="store.items()"
        [members]="store.members()"
        [grandparentMode]="store.grandparentMode()"
        (closeModal)="isAddModalOpen.set(false)"
      />

      <app-item-detail-modal
        [item]="selectedItemForDetails()"
        [members]="store.members()"
        [grandparentMode]="store.grandparentMode()"
        (closeModal)="selectedItemForDetails.set(null)"
        (itemUpdated)="selectedItemForDetails.set($event)"
      />

      <app-manage-family-modal
        [isOpen]="isManageFamilyOpen()"
        [homeId]="store.activeHousehold().id"
        [members]="store.members()"
        [items]="store.items()"
        [grandparentMode]="store.grandparentMode()"
        (closeModal)="isManageFamilyOpen.set(false)"
      />

      <app-export-modal
        [isOpen]="isExportModalOpen()"
        [items]="store.items()"
        [members]="store.members()"
        (closeModal)="isExportModalOpen.set(false)"
      />

      <app-multi-device-sync-modal
        [isOpen]="isSyncModalOpen()"
        [itemsCount]="store.items().length"
        (closeModal)="isSyncModalOpen.set(false)"
      />
    </div>
  `,
})
export class AppComponent {
  readonly store = inject(FirebaseInventoryService);

  readonly isAddModalOpen = signal(false);
  readonly isExportModalOpen = signal(false);
  readonly isSyncModalOpen = signal(false);
  readonly isManageFamilyOpen = signal(false);
  readonly isAuthHomeOpen = signal(false);
  readonly selectedItemForDetails = signal<InventoryItem | null>(null);
}
