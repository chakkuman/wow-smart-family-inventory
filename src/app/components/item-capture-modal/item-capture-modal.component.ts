import {
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  OnDestroy,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import confetti from 'canvas-confetti';
import {
  AiIdentifiedItem,
  AiItemSizeTier,
  FamilyMember,
  InventoryItem,
} from '../../models/inventory.models';
import { CATEGORY_PRESETS, OWNER_PRESETS, speakText } from '../../data/presets';
import { FirebaseInventoryService } from '../../services/firebase-inventory.service';
import { AppIconComponent } from '../icon/app-icon.component';

interface DraftCapturedItem {
  uid: string;
  selected: boolean;
  expanded: boolean;
  priorityRank: number;
  sizeTier: AiItemSizeTier;
  box2d?: [number, number, number, number];
  croppedImageUrl?: string;
  duplicateWarning?: string;
  name: string;
  owner: string;
  category: string;
  location: string;
  cost: string;
  quantity: number;
  tags: string;
  notes: string;
}

@Component({
  selector: 'app-item-capture-modal',
  standalone: true,
  imports: [FormsModule, AppIconComponent],
  template: `
    @if (isOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto animate-fadeIn">
        <div
          class="relative w-full bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6 transition-all"
          [class.max-w-3xl]="draftItems().length > 1"
          [class.max-w-2xl]="draftItems().length <= 1"
        >
          <!-- Header -->
          <div class="flex items-center justify-between p-4 sm:p-6 border-b border-slate-200 dark:border-slate-800">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/20">
                <app-icon name="camera" iconClass="w-5 h-5" />
              </div>
              <div>
                <h3
                  class="font-bold text-slate-900 dark:text-white"
                  [class.text-2xl]="grandparentMode()"
                  [class.text-lg]="!grandparentMode()"
                  [class.sm:text-xl]="!grandparentMode()"
                >
                  Add Stuff with AI Vision
                </h3>
                <p class="text-xs text-slate-500 dark:text-slate-400">
                  Snap or upload a photo — AI detects single or multiple items, fills details &amp; checks duplicates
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

          <!-- Modal Body -->
          <form (ngSubmit)="handleSaveItems()" class="p-4 sm:p-6 space-y-5 max-h-[80vh] overflow-y-auto">
            <!-- Top Camera / Image Picker Section -->
            <div class="space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Photo Input
                </span>
                <div class="flex gap-2">
                  <button
                    type="button"
                    (click)="startCamera()"
                    class="px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
                    [class.bg-indigo-600]="mode() === 'camera'"
                    [class.text-white]="mode() === 'camera'"
                    [class.shadow-sm]="mode() === 'camera'"
                    [class.bg-slate-100]="mode() !== 'camera'"
                    [class.dark:bg-slate-800]="mode() !== 'camera'"
                    [class.text-slate-700]="mode() !== 'camera'"
                    [class.dark:text-slate-300]="mode() !== 'camera'"
                  >
                    <app-icon name="camera" iconClass="w-3.5 h-3.5" />
                    <span>Use Camera</span>
                  </button>
                  <button
                    type="button"
                    (click)="triggerFilePicker()"
                    class="px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
                    [class.bg-indigo-600]="mode() === 'upload' && !imagePreview()"
                    [class.text-white]="mode() === 'upload' && !imagePreview()"
                    [class.shadow-sm]="mode() === 'upload' && !imagePreview()"
                    [class.bg-slate-100]="!(mode() === 'upload' && !imagePreview())"
                    [class.dark:bg-slate-800]="!(mode() === 'upload' && !imagePreview())"
                    [class.text-slate-700]="!(mode() === 'upload' && !imagePreview())"
                    [class.dark:text-slate-300]="!(mode() === 'upload' && !imagePreview())"
                  >
                    <app-icon name="upload" iconClass="w-3.5 h-3.5" />
                    <span>Upload Photo</span>
                  </button>
                </div>
              </div>

              <input
                #fileInput
                type="file"
                accept="image/*"
                capture="environment"
                (change)="handleFileUpload($event)"
                class="hidden"
              />

              @if (mode() === 'camera' && !imagePreview()) {
                <div class="relative w-full h-64 sm:h-72 bg-black rounded-2xl overflow-hidden flex items-center justify-center">
                  <video
                    #videoElement
                    autoplay
                    playsinline
                    muted
                    class="w-full h-full object-cover"
                  ></video>
                  <div class="absolute bottom-4 inset-x-0 flex justify-center">
                    <button
                      type="button"
                      (click)="capturePhotoFromVideo()"
                      class="w-16 h-16 rounded-full bg-white border-4 border-indigo-600 flex items-center justify-center shadow-2xl hover:scale-105 active:scale-95 transition"
                    >
                      <div class="w-12 h-12 rounded-full bg-indigo-600"></div>
                    </button>
                  </div>
                </div>
              }

              @if (imagePreview(); as preview) {
                <div class="relative w-full min-h-48 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2 flex items-center justify-center">
                  @if (previewLoadError()) {
                    <div class="py-8 px-4 text-center space-y-2">
                      <div class="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 mx-auto flex items-center justify-center">
                        <app-icon name="camera" iconClass="w-6 h-6" />
                      </div>
                      <p class="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200">
                        Photo attached (format cannot preview directly in this browser, e.g. HEIC)
                      </p>
                      <p class="text-xs text-slate-500">AI vision can still analyze it.</p>
                    </div>
                  } @else {
                    <div class="relative inline-block max-w-full">
                      <img
                        [src]="preview"
                        alt="Captured"
                        (error)="previewLoadError.set(true)"
                        class="max-h-64 sm:max-h-72 w-auto h-auto block rounded-xl"
                      />

                      <!-- Interactive Bounding Box Overlays -->
                      @if (!isAnalyzing() && hasAnyBoundingBox()) {
                        <div class="absolute inset-0 pointer-events-none">
                          @for (item of draftItems(); track item.uid; let idx = $index) {
                            @if (item.box2d; as box) {
                              <button
                                type="button"
                                (click)="focusDraftItem(item.uid)"
                                class="pointer-events-auto absolute rounded-lg border-2 transition-all duration-150 focus:outline-none"
                                [style.top.%]="box[0] / 10"
                                [style.left.%]="box[1] / 10"
                                [style.height.%]="(box[2] - box[0]) / 10"
                                [style.width.%]="(box[3] - box[1]) / 10"
                                [class.border-indigo-400]="activeDraftUid() === item.uid"
                                [class.bg-indigo-500/20]="activeDraftUid() === item.uid"
                                [class.ring-2]="activeDraftUid() === item.uid"
                                [class.ring-white/80]="activeDraftUid() === item.uid"
                                [class.z-20]="activeDraftUid() === item.uid"
                                [class.border-emerald-400/80]="activeDraftUid() !== item.uid && item.selected"
                                [class.bg-emerald-500/5]="activeDraftUid() !== item.uid && item.selected"
                                [class.border-slate-400/50]="!item.selected"
                                [class.border-dashed]="!item.selected"
                                [class.opacity-45]="!item.selected"
                                [title]="'#' + (idx + 1) + ' ' + (item.name || 'Item')"
                              >
                                <span
                                  class="absolute -top-2.5 -left-2.5 min-w-6 h-6 px-1.5 rounded-full text-[11px] font-extrabold flex items-center justify-center shadow-md border border-white/80 transition-transform"
                                  [class.bg-indigo-600]="activeDraftUid() === item.uid"
                                  [class.text-white]="activeDraftUid() === item.uid || item.selected"
                                  [class.scale-110]="activeDraftUid() === item.uid"
                                  [class.bg-emerald-600]="activeDraftUid() !== item.uid && item.selected"
                                  [class.bg-slate-600]="!item.selected"
                                  [class.text-slate-200]="!item.selected"
                                >
                                  {{ idx + 1 }}
                                </span>
                              </button>
                            }
                          }
                        </div>
                      }
                    </div>
                  }

                  @if (isAnalyzing()) {
                    <div class="absolute inset-0 bg-indigo-900/65 backdrop-blur-xs flex flex-col items-center justify-center text-white space-y-2 z-30 p-4 text-center">
                      <app-icon name="loader-2" iconClass="w-8 h-8 animate-spin text-white" />
                      <span class="text-sm font-semibold tracking-wide">
                        AI is scanning all items in this photo by size &amp; priority...
                      </span>
                    </div>
                  }

                  <div class="absolute top-3 right-3 z-30 flex items-center gap-1.5">
                    @if (!isAnalyzing()) {
                      <button
                        type="button"
                        (click)="retryAiScan()"
                        class="px-2.5 py-1 rounded-full bg-indigo-600/90 text-white hover:bg-indigo-600 text-[11px] font-bold shadow-md flex items-center gap-1 transition"
                        title="Re-run AI scan on this photo"
                      >
                        <app-icon name="sparkles" iconClass="w-3.5 h-3.5" />
                        <span>Rescan</span>
                      </button>
                    }
                    <button
                      type="button"
                      (click)="retakePhoto()"
                      class="p-1.5 rounded-full bg-black/60 text-white hover:bg-black transition"
                      title="Retake photo"
                    >
                      <app-icon name="refresh-cw" iconClass="w-4 h-4" />
                    </button>
                  </div>
                </div>
              }

              @if (cameraError()) {
                <p class="text-xs text-rose-500 font-medium">{{ cameraError() }}</p>
              }
            </div>

            <!-- AI Notice Banner -->
            @if (aiNotice()) {
              <div class="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200 text-xs flex items-center justify-between gap-3">
                <div class="flex items-center gap-2 min-w-0">
                  <app-icon name="sparkles" iconClass="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>{{ aiNotice() }}</span>
                </div>
                @if (imagePreview() && !isAnalyzing()) {
                  <button
                    type="button"
                    (click)="retryAiScan()"
                    class="px-3 py-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shrink-0 transition"
                  >
                    Retry
                  </button>
                }
              </div>
            }

            <!-- Multi-Item Summary & Bulk Toolbar -->
            @if (draftItems().length > 1) {
              <div class="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-indigo-50 via-purple-50 to-sky-50 dark:from-indigo-950/50 dark:via-purple-950/40 dark:to-sky-950/40 border border-indigo-200/80 dark:border-indigo-800/80 space-y-3 animate-fadeIn">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-start gap-2.5">
                    <div class="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                      <app-icon name="layers" iconClass="w-4 h-4" />
                    </div>
                    <div>
                      <div class="flex items-center gap-2 flex-wrap">
                        <span class="font-bold text-sm text-slate-900 dark:text-white">
                          {{ draftItems().length }} Items Ready to Import
                        </span>
                        <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-600 text-white">
                          {{ selectedItemsCount() }} of {{ draftItems().length }} selected
                        </span>
                      </div>
                      <p class="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                        {{ sceneSummary() || 'Ordered by size & priority (#1 largest/primary first). Uncheck anything you do not want to import.' }}
                      </p>
                    </div>
                  </div>

                  <div class="flex items-center gap-2">
                    @if (hasAnyCroppedThumbnail()) {
                      <button
                        type="button"
                        (click)="toggleUseCroppedImages()"
                        class="px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition"
                        [class.bg-indigo-600]="useCroppedImages()"
                        [class.text-white]="useCroppedImages()"
                        [class.border-indigo-600]="useCroppedImages()"
                        [class.bg-white]="!useCroppedImages()"
                        [class.dark:bg-slate-800]="!useCroppedImages()"
                        [class.text-slate-700]="!useCroppedImages()"
                        [class.dark:text-slate-200]="!useCroppedImages()"
                        [class.border-slate-300]="!useCroppedImages()"
                        [class.dark:border-slate-700]="!useCroppedImages()"
                        title="Use cropped item thumbnails vs full photo"
                      >
                        <app-icon name="crop" iconClass="w-3.5 h-3.5" />
                        <span>{{ useCroppedImages() ? 'Cropped Photos' : 'Full Photo' }}</span>
                      </button>
                    }

                    <button
                      type="button"
                      (click)="toggleSelectAll()"
                      class="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
                    >
                      {{ allSelected() ? 'Deselect All' : 'Select All' }}
                    </button>
                  </div>
                </div>

                <!-- Bulk Apply Owner / Room -->
                <div class="pt-2.5 border-t border-indigo-200/70 dark:border-indigo-800/60 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <div class="sm:col-span-5">
                    <select
                      name="bulkOwner"
                      [ngModel]="bulkOwner()"
                      (ngModelChange)="bulkOwner.set($event)"
                      class="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                    >
                      <option value="">Keep suggested owners</option>
                      @for (member of members(); track member.id) {
                        <option [value]="member.name">Owner: {{ member.avatar }} {{ member.shortLabel }}</option>
                      }
                    </select>
                  </div>
                  <div class="sm:col-span-5">
                    <input
                      type="text"
                      name="bulkLocation"
                      [ngModel]="bulkLocation()"
                      (ngModelChange)="bulkLocation.set($event)"
                      placeholder="Shared room/spot for all selected (optional)"
                      class="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                    />
                  </div>
                  <div class="sm:col-span-2">
                    <button
                      type="button"
                      [disabled]="!bulkOwner() && !bulkLocation().trim()"
                      (click)="applyBulkToSelected()"
                      class="w-full px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-bold text-xs transition"
                    >
                      Apply All
                    </button>
                  </div>
                </div>
              </div>
            }

            <!-- Error Banner -->
            @if (saveError()) {
              <div class="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-medium flex items-center gap-2">
                <app-icon name="alert-circle" iconClass="w-4 h-4 shrink-0" />
                <span>{{ saveError() }}</span>
              </div>
            }

            <!-- One-by-One Ordered Item Cards -->
            <div class="space-y-4">
              @for (item of draftItems(); track item.uid; let idx = $index) {
                <div
                  [id]="'draft-card-' + item.uid"
                  (click)="activeDraftUid.set(item.uid)"
                  class="rounded-2xl border transition-all duration-150 overflow-hidden"
                  [class.border-indigo-400]="draftItems().length > 1 && activeDraftUid() === item.uid && item.selected"
                  [class.ring-2]="draftItems().length > 1 && activeDraftUid() === item.uid && item.selected"
                  [class.ring-indigo-500/20]="draftItems().length > 1 && activeDraftUid() === item.uid && item.selected"
                  [class.border-slate-200]="!(draftItems().length > 1 && activeDraftUid() === item.uid)"
                  [class.dark:border-slate-700]="!(draftItems().length > 1 && activeDraftUid() === item.uid)"
                  [class.bg-white]="item.selected"
                  [class.dark:bg-slate-900]="item.selected"
                  [class.bg-slate-50]="!item.selected"
                  [class.dark:bg-slate-950/50]="!item.selected"
                  [class.opacity-65]="!item.selected"
                >
                  <!-- Multi-item Card Header -->
                  @if (draftItems().length > 1) {
                    <div class="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-2">
                      <div class="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          [name]="'selected-' + item.uid"
                          [(ngModel)]="item.selected"
                          (ngModelChange)="touchDrafts()"
                          (click)="$event.stopPropagation()"
                          class="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
                        />

                        @if (getItemThumbnail(item); as thumb) {
                          <img
                            [src]="thumb"
                            [alt]="item.name || 'Item'"
                            class="w-10 h-10 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0 bg-white"
                          />
                        }

                        <div class="min-w-0">
                          <div class="flex items-center gap-1.5 flex-wrap">
                            <span class="px-1.5 py-0.5 rounded-md text-[10px] font-extrabold bg-indigo-600 text-white">
                              #{{ idx + 1 }}
                            </span>
                            <span
                              class="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide"
                              [class.bg-amber-100]="item.sizeTier === 'large'"
                              [class.text-amber-800]="item.sizeTier === 'large'"
                              [class.dark:bg-amber-950/60]="item.sizeTier === 'large'"
                              [class.dark:text-amber-300]="item.sizeTier === 'large'"
                              [class.bg-sky-100]="item.sizeTier === 'medium'"
                              [class.text-sky-800]="item.sizeTier === 'medium'"
                              [class.dark:bg-sky-950/60]="item.sizeTier === 'medium'"
                              [class.dark:text-sky-300]="item.sizeTier === 'medium'"
                              [class.bg-slate-200]="item.sizeTier === 'small'"
                              [class.text-slate-700]="item.sizeTier === 'small'"
                              [class.dark:bg-slate-700]="item.sizeTier === 'small'"
                              [class.dark:text-slate-300]="item.sizeTier === 'small'"
                            >
                              {{ sizeTierLabel(item.sizeTier, idx) }}
                            </span>

                            @if (item.duplicateWarning) {
                              <span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-400/40">
                                Possible Duplicate
                              </span>
                            }
                          </div>

                          <p class="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5">
                            {{ item.name || 'Unnamed Item' }}
                          </p>
                        </div>
                      </div>

                      <div class="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          (click)="toggleExpanded(item); $event.stopPropagation()"
                          class="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition"
                          [title]="item.expanded ? 'Collapse details' : 'Expand details'"
                        >
                          <app-icon
                            [name]="item.expanded ? 'chevron-down' : 'chevron-right'"
                            iconClass="w-4 h-4"
                          />
                        </button>
                        <button
                          type="button"
                          (click)="removeDraftItem(item.uid); $event.stopPropagation()"
                          class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition"
                          title="Remove item from list"
                        >
                          <app-icon name="trash-2" iconClass="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  }

                  <!-- Item Fields -->
                  @if (item.expanded || draftItems().length === 1) {
                    <div class="p-3.5 sm:p-4 space-y-4">
                      <!-- Per-Item Duplicate Warning -->
                      @if (item.duplicateWarning) {
                        <div class="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800/80 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2">
                          <app-icon name="alert-circle" iconClass="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <div>
                            <strong class="font-bold">Existing Item Warning:</strong>
                            {{ item.duplicateWarning }}
                          </div>
                        </div>
                      }

                      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div class="sm:col-span-2">
                          <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                            Item Name *
                          </label>
                          <input
                            type="text"
                            [name]="'itemName-' + item.uid"
                            [required]="item.selected"
                            [(ngModel)]="item.name"
                            (ngModelChange)="touchDrafts()"
                            placeholder="e.g. Blue Lego Spaceship, Mom's Hairdryer, Dad's Drill"
                            class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm font-semibold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                          />
                        </div>

                        <div class="sm:col-span-2">
                          <label class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1.5">
                            <app-icon name="user" iconClass="w-3.5 h-3.5" /> Who Owns This? *
                          </label>
                          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            @for (member of members(); track member.id) {
                              <button
                                type="button"
                                (click)="setDraftOwner(item, member.name)"
                                class="p-2 rounded-xl border text-left flex items-center gap-2 transition"
                                [class.bg-indigo-600]="isOwnerSelected(item, member)"
                                [class.text-white]="isOwnerSelected(item, member)"
                                [class.border-indigo-600]="isOwnerSelected(item, member)"
                                [class.shadow-sm]="isOwnerSelected(item, member)"
                                [class.font-bold]="isOwnerSelected(item, member)"
                                [class.bg-white]="!isOwnerSelected(item, member)"
                                [class.dark:bg-slate-800]="!isOwnerSelected(item, member)"
                                [class.border-slate-200]="!isOwnerSelected(item, member)"
                                [class.dark:border-slate-700]="!isOwnerSelected(item, member)"
                                [class.text-slate-800]="!isOwnerSelected(item, member)"
                                [class.dark:text-slate-200]="!isOwnerSelected(item, member)"
                                [class.hover:bg-slate-50]="!isOwnerSelected(item, member)"
                              >
                                <span class="text-base">{{ member.avatar }}</span>
                                <span class="text-xs truncate">{{ member.shortLabel }}</span>
                              </button>
                            }
                          </div>
                        </div>

                        <div>
                          <label class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5">
                            <app-icon name="folder" iconClass="w-3.5 h-3.5" /> Category Folder *
                          </label>
                          <select
                            [name]="'category-' + item.uid"
                            [(ngModel)]="item.category"
                            (ngModelChange)="touchDrafts()"
                            class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                          >
                            @for (cat of categoryPresets; track cat.id) {
                              <option [value]="cat.name">{{ cat.icon }} {{ cat.name }}</option>
                            }
                          </select>
                        </div>

                        <div>
                          <label class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5">
                            <app-icon name="map-pin" iconClass="w-3.5 h-3.5" /> Home Storage Spot *
                          </label>
                          <input
                            type="text"
                            [name]="'location-' + item.uid"
                            [required]="item.selected"
                            [(ngModel)]="item.location"
                            (ngModelChange)="touchDrafts()"
                            placeholder="e.g. Kid's Bedroom Closet, Top Pantry Shelf"
                            class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>

                        <div>
                          <label class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5">
                            <app-icon name="dollar-sign" iconClass="w-3.5 h-3.5" /> Estimated Cost ($)
                          </label>
                          <input
                            type="number"
                            [name]="'cost-' + item.uid"
                            step="0.01"
                            min="0"
                            [(ngModel)]="item.cost"
                            (ngModelChange)="touchDrafts()"
                            placeholder="0.00"
                            class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>

                        <div>
                          <label class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5">
                            <app-icon name="layers" iconClass="w-3.5 h-3.5" /> Quantity / Count
                          </label>
                          <input
                            type="number"
                            [name]="'quantity-' + item.uid"
                            min="1"
                            [(ngModel)]="item.quantity"
                            (ngModelChange)="touchDrafts()"
                            class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>

                        <div class="sm:col-span-2">
                          <label class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5">
                            <app-icon name="tag" iconClass="w-3.5 h-3.5" /> Tags (comma separated)
                          </label>
                          <input
                            type="text"
                            [name]="'tags-' + item.uid"
                            [(ngModel)]="item.tags"
                            (ngModelChange)="touchDrafts()"
                            placeholder="e.g. batteries needed, plastic, summer, waterproof"
                            class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                          />
                          @if (parseTagList(item.tags).length > 0) {
                            <div class="flex flex-wrap gap-1.5 mt-1.5">
                              @for (tag of parseTagList(item.tags); track tag) {
                                <span class="px-2 py-0.5 rounded-md text-[11px] font-medium bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60">
                                  #{{ tag }}
                                </span>
                              }
                            </div>
                          }
                        </div>

                        <div class="sm:col-span-2">
                          <label class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5">
                            <app-icon name="file-text" iconClass="w-3.5 h-3.5" /> Additional Notes
                          </label>
                          <textarea
                            [name]="'notes-' + item.uid"
                            rows="2"
                            [(ngModel)]="item.notes"
                            (ngModelChange)="touchDrafts()"
                            placeholder="Special care instructions, which kid borrowed it last, warranty info, etc."
                            class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                          ></textarea>
                        </div>
                      </div>
                    </div>
                  }
                </div>
              }
            </div>

            <!-- Add Another Item Manually -->
            <div class="flex justify-center">
              <button
                type="button"
                (click)="addBlankDraftItem()"
                class="px-4 py-2 rounded-xl border border-dashed border-indigo-300 dark:border-indigo-700 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-xs font-bold flex items-center gap-1.5 transition"
              >
                <app-icon name="plus" iconClass="w-4 h-4" />
                <span>Add Another Item{{ imagePreview() ? ' from This Photo' : '' }}</span>
              </button>
            </div>

            <!-- Action Buttons -->
            <div class="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div class="text-xs text-slate-500 dark:text-slate-400">
                @if (draftItems().length > 1) {
                  <span>{{ validSelectedCount() }} item{{ validSelectedCount() === 1 ? '' : 's' }} ready to save</span>
                }
              </div>

              <div class="flex items-center gap-3">
                <button
                  type="button"
                  (click)="closeModal.emit()"
                  class="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs sm:text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  [disabled]="isSaving() || isAnalyzing() || validSelectedCount() === 0"
                  class="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs sm:text-sm shadow-md active:scale-95 transition flex items-center gap-2"
                >
                  @if (isSaving()) {
                    <app-icon name="loader-2" iconClass="w-4 h-4 animate-spin" />
                    <span>{{ savingStatusText() || 'Saving...' }}</span>
                  } @else {
                    <app-icon name="check-circle-2" iconClass="w-4 h-4" />
                    @if (draftItems().length > 1) {
                      <span>Import {{ validSelectedCount() }} Item{{ validSelectedCount() === 1 ? '' : 's' }}</span>
                    } @else {
                      <span>Save to Inventory</span>
                    }
                  }
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    }
  `,
})
export class ItemCaptureModalComponent implements OnDestroy {
  private readonly inventoryService = inject(FirebaseInventoryService);

  readonly isOpen = input<boolean>(false);
  readonly homeId = input<string>('default-home');
  readonly existingItems = input<InventoryItem[]>([]);
  readonly members = input<FamilyMember[]>(OWNER_PRESETS);
  readonly grandparentMode = input<boolean>(false);

  readonly closeModal = output<void>();
  readonly itemAdded = output<void>();

  readonly fileInput = viewChild<ElementRef<HTMLInputElement>>('fileInput');
  readonly videoElement = viewChild<ElementRef<HTMLVideoElement>>('videoElement');

  readonly categoryPresets = CATEGORY_PRESETS;
  readonly mode = signal<'camera' | 'upload'>('upload');
  readonly imagePreview = signal<string | null>(null);
  readonly previewLoadError = signal(false);
  readonly isAnalyzing = signal(false);
  readonly isSaving = signal(false);
  readonly savingStatusText = signal<string | null>(null);
  readonly saveError = signal<string | null>(null);
  readonly aiNotice = signal<string | null>(null);
  readonly sceneSummary = signal<string | null>(null);
  readonly cameraError = signal<string | null>(null);

  readonly draftItems = signal<DraftCapturedItem[]>([this.createEmptyDraft(1)]);
  readonly draftVersion = signal(0);
  readonly activeDraftUid = signal<string | null>(null);
  readonly useCroppedImages = signal(true);
  readonly bulkOwner = signal('');
  readonly bulkLocation = signal('');

  readonly selectedItemsCount = computed(() => {
    this.draftVersion();
    return this.draftItems().filter((d) => d.selected).length;
  });

  readonly validSelectedCount = computed(() => {
    this.draftVersion();
    return this.draftItems().filter((d) => d.selected && d.name.trim().length > 0).length;
  });

  readonly allSelected = computed(() => {
    this.draftVersion();
    const items = this.draftItems();
    return items.length > 0 && items.every((d) => d.selected);
  });

  readonly hasAnyBoundingBox = computed(() => {
    this.draftVersion();
    return this.draftItems().some((d) => Boolean(d.box2d));
  });

  readonly hasAnyCroppedThumbnail = computed(() => {
    this.draftVersion();
    return this.draftItems().some((d) => Boolean(d.croppedImageUrl));
  });

  private cameraStream: MediaStream | null = null;
  private uidCounter = 0;

  constructor() {
    effect(() => {
      if (!this.isOpen()) {
        this.stopCamera();
        this.resetForm();
      }
    });
  }

  ngOnDestroy(): void {
    this.stopCamera();
  }

  private nextUid(): string {
    this.uidCounter += 1;
    return `draft-${Date.now()}-${this.uidCounter}`;
  }

  private createEmptyDraft(rank: number, overrides?: Partial<DraftCapturedItem>): DraftCapturedItem {
    return {
      uid: this.nextUid(),
      selected: true,
      expanded: true,
      priorityRank: rank,
      sizeTier: rank === 1 ? 'large' : rank <= 3 ? 'medium' : 'small',
      name: '',
      owner: this.members()[0]?.name || OWNER_PRESETS[0].name,
      category: 'Toys & Games',
      location: 'Living Room - TV Media Console',
      cost: '',
      quantity: 1,
      tags: '',
      notes: '',
      ...overrides,
    };
  }

  touchDrafts(): void {
    this.draftVersion.update((v) => v + 1);
  }

  isOwnerSelected(item: DraftCapturedItem, member: FamilyMember): boolean {
    const o = item.owner.toLowerCase();
    return o === member.name.toLowerCase() || o === member.shortLabel.toLowerCase();
  }

  setDraftOwner(item: DraftCapturedItem, ownerName: string): void {
    item.owner = ownerName;
    this.touchDrafts();
  }

  toggleExpanded(item: DraftCapturedItem): void {
    item.expanded = !item.expanded;
    this.touchDrafts();
  }

  toggleSelectAll(): void {
    const next = !this.allSelected();
    for (const item of this.draftItems()) {
      item.selected = next;
    }
    this.touchDrafts();
  }

  toggleUseCroppedImages(): void {
    this.useCroppedImages.update((v) => !v);
  }

  applyBulkToSelected(): void {
    const nextOwner = this.bulkOwner().trim();
    const nextLoc = this.bulkLocation().trim();
    if (!nextOwner && !nextLoc) return;

    for (const item of this.draftItems()) {
      if (!item.selected) continue;
      if (nextOwner) item.owner = nextOwner;
      if (nextLoc) item.location = nextLoc;
    }
    this.touchDrafts();
  }

  focusDraftItem(uid: string): void {
    this.activeDraftUid.set(uid);
    const target = this.draftItems().find((d) => d.uid === uid);
    if (target && !target.expanded) {
      target.expanded = true;
      this.touchDrafts();
    }
    setTimeout(() => {
      document.getElementById(`draft-card-${uid}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    });
  }

  addBlankDraftItem(): void {
    const nextRank = this.draftItems().length + 1;
    const newItem = this.createEmptyDraft(nextRank);
    this.draftItems.update((prev) => [...prev, newItem]);
    this.activeDraftUid.set(newItem.uid);
    this.touchDrafts();
    setTimeout(() => {
      document.getElementById(`draft-card-${newItem.uid}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    });
  }

  removeDraftItem(uid: string): void {
    this.draftItems.update((prev) => {
      const remaining = prev.filter((d) => d.uid !== uid);
      return remaining.length > 0 ? remaining : [this.createEmptyDraft(1)];
    });
    if (this.activeDraftUid() === uid) {
      this.activeDraftUid.set(this.draftItems()[0]?.uid || null);
    }
    this.touchDrafts();
  }

  getItemThumbnail(item: DraftCapturedItem): string | null {
    if (this.useCroppedImages() && item.croppedImageUrl) {
      return item.croppedImageUrl;
    }
    return this.imagePreview();
  }

  sizeTierLabel(tier: AiItemSizeTier, index: number): string {
    if (index === 0 && tier === 'large') return 'Primary / Largest';
    if (tier === 'large') return 'Large';
    if (tier === 'medium') return 'Medium';
    return 'Small';
  }

  parseTagList(tagsStr: string): string[] {
    return (tagsStr || '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
  }

  private stopCamera(): void {
    if (this.cameraStream) {
      this.cameraStream.getTracks().forEach((track) => track.stop());
      this.cameraStream = null;
    }
  }

  async startCamera(): Promise<void> {
    this.stopCamera();
    this.cameraError.set(null);
    this.mode.set('camera');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      this.cameraStream = stream;
      setTimeout(() => {
        const videoEl = this.videoElement()?.nativeElement;
        if (videoEl) {
          videoEl.srcObject = stream;
        }
      });
    } catch (err) {
      console.warn('Camera permission denied or unavailable:', err);
      this.cameraError.set('Camera access unavailable. You can upload an image instead.');
      this.mode.set('upload');
    }
  }

  triggerFilePicker(): void {
    this.stopCamera();
    this.mode.set('upload');
    this.fileInput()?.nativeElement.click();
  }

  async capturePhotoFromVideo(): Promise<void> {
    const video = this.videoElement()?.nativeElement;
    if (!video) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const rawDataUrl = canvas.toDataURL('image/jpeg', 0.85);
    const optimized = await this.resizeDataUrl(rawDataUrl, 1280, 0.84);

    this.imagePreview.set(optimized);
    this.stopCamera();
    await this.analyzeImageWithAI(optimized);
  }

  handleFileUpload(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      let rawDataUrl = reader.result as string;
      const lowerName = file.name.toLowerCase();
      if (rawDataUrl.startsWith('data:application/octet-stream;base64,')) {
        const inferredMime =
          file.type && file.type.startsWith('image/')
            ? file.type
            : lowerName.endsWith('.heic')
              ? 'image/heic'
              : lowerName.endsWith('.heif')
                ? 'image/heif'
                : 'image/jpeg';
        rawDataUrl = rawDataUrl.replace(
          /^data:application\/octet-stream;base64,/,
          `data:${inferredMime};base64,`
        );
      }

      this.previewLoadError.set(false);
      const optimized = await this.resizeDataUrl(rawDataUrl, 1280, 0.84);
      this.imagePreview.set(optimized);
      await this.analyzeImageWithAI(optimized);
    };
    reader.onerror = () => {
      this.cameraError.set('Could not read the selected photo file. Please try another image.');
    };
    reader.readAsDataURL(file);
    inputEl.value = '';
  }

  async retryAiScan(): Promise<void> {
    const preview = this.imagePreview();
    if (!preview || this.isAnalyzing()) return;
    await this.analyzeImageWithAI(preview);
  }

  retakePhoto(): void {
    this.imagePreview.set(null);
    this.previewLoadError.set(false);
    this.aiNotice.set(null);
    this.sceneSummary.set(null);
    this.saveError.set(null);
    const empty = this.createEmptyDraft(1);
    this.draftItems.set([empty]);
    this.activeDraftUid.set(empty.uid);
    this.mode.set('upload');
    this.touchDrafts();
  }

  private resizeDataUrl(dataUrl: string, maxDim = 1280, quality = 0.84): Promise<string> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          resolve(dataUrl);
          return;
        }
        const scale = Math.min(1, maxDim / Math.max(w, h));
        const targetW = Math.max(1, Math.round(w * scale));
        const targetH = Math.max(1, Math.round(h * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  private cropItemThumbnail(
    dataUrl: string,
    box2d: [number, number, number, number],
    maxDim = 600,
    quality = 0.8
  ): Promise<string | undefined> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          resolve(undefined);
          return;
        }

        const [ymin, xmin, ymax, xmax] = box2d;
        const padY = Math.round((ymax - ymin) * 0.08);
        const padX = Math.round((xmax - xmin) * 0.08);

        const y1 = Math.max(0, Math.floor(((ymin - padY) / 1000) * h));
        const x1 = Math.max(0, Math.floor(((xmin - padX) / 1000) * w));
        const y2 = Math.min(h, Math.ceil(((ymax + padY) / 1000) * h));
        const x2 = Math.min(w, Math.ceil(((xmax + padX) / 1000) * w));

        const cropW = x2 - x1;
        const cropH = y2 - y1;
        if (cropW < 16 || cropH < 16) {
          resolve(undefined);
          return;
        }

        const scale = Math.min(1, maxDim / Math.max(cropW, cropH));
        const outW = Math.max(1, Math.round(cropW * scale));
        const outH = Math.max(1, Math.round(cropH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(undefined);
          return;
        }
        ctx.drawImage(img, x1, y1, cropW, cropH, 0, 0, outW, outH);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(undefined);
      img.src = dataUrl;
    });
  }

  private parseBox2d(box?: number[]): [number, number, number, number] | undefined {
    if (!Array.isArray(box) || box.length !== 4) return undefined;
    const nums = box.map((n) => Number(n));
    if (nums.some((n) => !Number.isFinite(n))) return undefined;
    const clamp = (v: number) => Math.max(0, Math.min(1000, v));
    const ymin = clamp(nums[0]);
    const xmin = clamp(nums[1]);
    const ymax = clamp(nums[2]);
    const xmax = clamp(nums[3]);
    if (ymax - ymin < 20 || xmax - xmin < 20) return undefined;
    return [ymin, xmin, ymax, xmax];
  }

  private resolveCategory(raw?: string): string {
    const candidate = (raw || '').trim().toLowerCase();
    const match = CATEGORY_PRESETS.find((c) => c.name.toLowerCase() === candidate);
    return match ? match.name : 'General / Other';
  }

  private resolveOwner(raw?: string): string {
    const members = this.members();
    const candidate = (raw || '').trim().toLowerCase();
    if (!candidate) return members[0]?.name || OWNER_PRESETS[0].name;

    const exact = members.find(
      (m) => m.name.toLowerCase() === candidate || m.shortLabel.toLowerCase() === candidate
    );
    if (exact) return exact.name;

    const partial = members.find(
      (m) => m.name.toLowerCase().includes(candidate) || candidate.includes(m.shortLabel.toLowerCase())
    );
    return partial ? partial.name : raw || members[0]?.name || OWNER_PRESETS[0].name;
  }

  private async mapIdentifiedToDraft(
    identified: AiIdentifiedItem,
    index: number,
    base64Image: string
  ): Promise<DraftCapturedItem> {
    const box2d = this.parseBox2d(identified.box_2d);
    const croppedImageUrl = box2d ? await this.cropItemThumbnail(base64Image, box2d) : undefined;
    const costVal =
      typeof identified.estimatedCost === 'number' && identified.estimatedCost > 0
        ? identified.estimatedCost.toFixed(2)
        : '';

    return this.createEmptyDraft(identified.priorityRank || index + 1, {
      sizeTier: identified.sizeTier || (index === 0 ? 'large' : index <= 2 ? 'medium' : 'small'),
      box2d,
      croppedImageUrl,
      duplicateWarning: identified.duplicateAnalysis?.alreadyExists
        ? identified.duplicateAnalysis.message
        : undefined,
      name: (identified.name || `Captured Item ${index + 1}`).trim(),
      owner: this.resolveOwner(identified.suggestedOwner),
      category: this.resolveCategory(identified.category || identified.suggestedCategory),
      location: (identified.suggestedLocation || 'Living Room - TV Media Console').trim(),
      cost: costVal,
      quantity:
        typeof identified.quantity === 'number' && identified.quantity >= 1
          ? Math.round(identified.quantity)
          : 1,
      tags: Array.isArray(identified.tags) ? identified.tags.join(', ') : '',
      notes: (identified.shortDescription || '').trim(),
    });
  }

  private async analyzeImageWithAI(base64Image: string): Promise<void> {
    this.isAnalyzing.set(true);
    this.aiNotice.set(null);
    this.sceneSummary.set(null);
    this.saveError.set(null);

    try {
      const json = await this.inventoryService.identifyItemWithAi(
        base64Image,
        this.existingItems(),
        this.members()
      );

      if (json.success && json.data) {
        const d = json.data;
        const rawItems = Array.isArray(d.items) && d.items.length > 0 ? d.items : [d];

        const drafts = await Promise.all(
          rawItems.map((item, idx) => this.mapIdentifiedToDraft(item, idx, base64Image))
        );

        drafts.sort((a, b) => a.priorityRank - b.priorityRank);

        this.draftItems.set(drafts);
        this.activeDraftUid.set(drafts[0]?.uid || null);
        this.sceneSummary.set(d.sceneSummary || null);
        if (d.notice) this.aiNotice.set(d.notice);
        this.touchDrafts();

        if (!d.isAiFallback) {
          if (drafts.length > 1) {
            const topNames = drafts
              .slice(0, 3)
              .map((it) => it.name)
              .join(', ');
            speakText(
              `Found ${drafts.length} items in this photo, starting with ${topNames}. Review and import when ready.`
            );
          } else if (drafts[0]) {
            const first = drafts[0];
            if (first.duplicateWarning) {
              speakText(`Found ${first.name}. Warning: similar items already exist in the house.`);
            } else {
              speakText(`Identified ${first.name}. Suggested for ${first.owner}.`);
            }
          }
        }
      } else {
        console.warn('AI item recognition returned unsuccessful payload:', json.error);
        const fallback = this.createEmptyDraft(1, { name: 'Household Item' });
        this.draftItems.set([fallback]);
        this.activeDraftUid.set(fallback.uid);
        this.aiNotice.set(
          'The backend AI model is currently busy. Please wait a moment and click Retry, or enter the details manually.'
        );
        this.touchDrafts();
      }
    } catch (err) {
      console.error('AI item recognition error:', err);
      const fallback = this.createEmptyDraft(1, { name: 'Household Item' });
      this.draftItems.set([fallback]);
      this.activeDraftUid.set(fallback.uid);
      this.aiNotice.set(
        'The backend server is currently busy. Please try again in a moment, or fill in the item details manually.'
      );
      this.touchDrafts();
    } finally {
      this.isAnalyzing.set(false);
    }
  }

  async handleSaveItems(): Promise<void> {
    const toImport = this.draftItems().filter((d) => d.selected && d.name.trim().length > 0);
    if (toImport.length === 0) return;

    this.isSaving.set(true);
    this.saveError.set(null);

    try {
      const fullPhoto = this.imagePreview() || '';
      const useCropped = this.useCroppedImages();
      const nowIso = new Date().toISOString();

      for (let i = 0; i < toImport.length; i += 1) {
        const draft = toImport[i];
        this.savingStatusText.set(
          toImport.length > 1 ? `Importing ${i + 1} of ${toImport.length}...` : 'Saving...'
        );

        const chosenImage =
          useCropped && draft.croppedImageUrl ? draft.croppedImageUrl : fullPhoto;

        const newItem: InventoryItem = {
          id: `item-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 7)}`,
          homeId: this.homeId(),
          name: draft.name.trim(),
          owner: draft.owner.trim() || this.members()[0]?.name || 'Common / Shared (Everyone)',
          category: draft.category.trim() || 'General / Other',
          location: draft.location.trim() || 'Living Room - TV Media Console',
          cost: draft.cost ? parseFloat(String(draft.cost)) || 0 : 0,
          quantity: Number(draft.quantity) > 0 ? Math.round(Number(draft.quantity)) : 1,
          tags: draft.tags.trim(),
          notes: draft.notes.trim(),
          imageUrl: chosenImage,
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        await this.inventoryService.saveInventoryItem(newItem, this.homeId());
      }

      try {
        confetti({
          particleCount: toImport.length > 1 ? 110 : 75,
          spread: toImport.length > 1 ? 85 : 70,
          origin: { y: 0.6 },
        });
      } catch {
        // ignore confetti issues
      }

      if (toImport.length > 1) {
        speakText(`Imported ${toImport.length} items to your family inventory.`);
      }

      this.itemAdded.emit();
      this.closeModal.emit();
    } catch (err) {
      console.error('Failed to save item(s):', err);
      this.saveError.set('Could not save all items. Please check your connection and try again.');
    } finally {
      this.isSaving.set(false);
      this.savingStatusText.set(null);
    }
  }

  private resetForm(): void {
    this.imagePreview.set(null);
    this.previewLoadError.set(false);
    this.aiNotice.set(null);
    this.sceneSummary.set(null);
    this.saveError.set(null);
    this.savingStatusText.set(null);
    this.cameraError.set(null);
    this.mode.set('upload');
    this.useCroppedImages.set(true);
    this.bulkOwner.set('');
    this.bulkLocation.set('');
    const empty = this.createEmptyDraft(1);
    this.draftItems.set([empty]);
    this.activeDraftUid.set(empty.uid);
    this.touchDrafts();
  }
}
