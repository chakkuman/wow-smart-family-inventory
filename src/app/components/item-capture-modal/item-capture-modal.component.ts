import {
  Component,
  ElementRef,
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
import { FamilyMember, InventoryItem } from '../../models/inventory.models';
import { CATEGORY_PRESETS, OWNER_PRESETS, speakText } from '../../data/presets';
import { FirebaseInventoryService } from '../../services/firebase-inventory.service';
import { AppIconComponent } from '../icon/app-icon.component';

@Component({
  selector: 'app-item-capture-modal',
  standalone: true,
  imports: [FormsModule, AppIconComponent],
  template: `
    @if (isOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto animate-fadeIn">
        <div class="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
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
                  Add Item with AI Vision
                </h3>
                <p class="text-xs text-slate-500 dark:text-slate-400">
                  Snap or upload a photo — AI automatically categorizes and checks duplicates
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
          <form (ngSubmit)="handleSaveItem()" class="p-4 sm:p-6 space-y-5 max-h-[78vh] overflow-y-auto">
            <!-- Top Camera / Image Picker Section -->
            <div class="space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Item Photo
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
                <div class="relative w-full h-56 sm:h-64 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center">
                  <img [src]="preview" alt="Captured" class="w-full h-full object-contain" />

                  @if (isAnalyzing()) {
                    <div class="absolute inset-0 bg-indigo-900/60 backdrop-blur-xs flex flex-col items-center justify-center text-white space-y-2">
                      <app-icon name="loader-2" iconClass="w-8 h-8 animate-spin text-white" />
                      <span class="text-sm font-semibold tracking-wide">
                        AI is identifying item, category &amp; duplicate check...
                      </span>
                    </div>
                  }

                  <button
                    type="button"
                    (click)="retakePhoto()"
                    class="absolute top-3 right-3 p-1.5 rounded-full bg-black/60 text-white hover:bg-black transition"
                    title="Retake photo"
                  >
                    <app-icon name="refresh-cw" iconClass="w-4 h-4" />
                  </button>
                </div>
              }

              @if (cameraError()) {
                <p class="text-xs text-rose-500 font-medium">{{ cameraError() }}</p>
              }
            </div>

            <!-- AI Duplicate Warning Banner -->
            @if (duplicateWarning()) {
              <div class="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800/80 text-amber-900 dark:text-amber-200 text-xs sm:text-sm flex items-start gap-2.5 animate-fadeIn">
                <app-icon name="alert-circle" iconClass="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong class="block font-bold">Existing Item Warning:</strong>
                  {{ duplicateWarning() }}
                </div>
              </div>
            }

            <!-- AI Notice Banner -->
            @if (aiNotice()) {
              <div class="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200 text-xs flex items-center gap-2">
                <app-icon name="sparkles" iconClass="w-4 h-4 text-indigo-600 shrink-0" />
                <span>{{ aiNotice() }}</span>
              </div>
            }

            <!-- Form Inputs -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div class="sm:col-span-2">
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Item Name *
                </label>
                <input
                  type="text"
                  name="itemName"
                  required
                  [(ngModel)]="name"
                  placeholder="e.g. Blue Lego Spaceship, Mom's Hairdryer, Dad's Drill"
                  class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm font-semibold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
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
                      (click)="owner = member.name"
                      class="p-2.5 rounded-xl border text-left flex items-center gap-2 transition"
                      [class.bg-indigo-600]="isOwnerSelected(member)"
                      [class.text-white]="isOwnerSelected(member)"
                      [class.border-indigo-600]="isOwnerSelected(member)"
                      [class.shadow-md]="isOwnerSelected(member)"
                      [class.font-bold]="isOwnerSelected(member)"
                      [class.bg-white]="!isOwnerSelected(member)"
                      [class.dark:bg-slate-800]="!isOwnerSelected(member)"
                      [class.border-slate-200]="!isOwnerSelected(member)"
                      [class.dark:border-slate-700]="!isOwnerSelected(member)"
                      [class.text-slate-800]="!isOwnerSelected(member)"
                      [class.dark:text-slate-200]="!isOwnerSelected(member)"
                      [class.hover:bg-slate-50]="!isOwnerSelected(member)"
                    >
                      <span class="text-lg">{{ member.avatar }}</span>
                      <span class="text-xs sm:text-sm truncate">{{ member.shortLabel }}</span>
                    </button>
                  }
                </div>
              </div>

              <div>
                <label class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5">
                  <app-icon name="folder" iconClass="w-3.5 h-3.5" /> Category Folder *
                </label>
                <select
                  name="category"
                  [(ngModel)]="category"
                  class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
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
                  name="location"
                  required
                  [(ngModel)]="location"
                  placeholder="e.g. Kid's Bedroom Closet, Top Pantry Shelf"
                  class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5">
                  <app-icon name="dollar-sign" iconClass="w-3.5 h-3.5" /> Estimated Cost ($)
                </label>
                <input
                  type="number"
                  name="cost"
                  step="0.01"
                  min="0"
                  [(ngModel)]="cost"
                  placeholder="0.00"
                  class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5">
                  <app-icon name="layers" iconClass="w-3.5 h-3.5" /> Quantity / Count
                </label>
                <input
                  type="number"
                  name="quantity"
                  min="1"
                  [(ngModel)]="quantity"
                  class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div class="sm:col-span-2">
                <label class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5">
                  <app-icon name="tag" iconClass="w-3.5 h-3.5" /> Tags (comma separated)
                </label>
                <input
                  type="text"
                  name="tags"
                  [(ngModel)]="tags"
                  placeholder="e.g. batteries needed, plastic, summer, waterproof"
                  class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div class="sm:col-span-2">
                <label class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5">
                  <app-icon name="file-text" iconClass="w-3.5 h-3.5" /> Additional Notes
                </label>
                <textarea
                  name="notes"
                  rows="2"
                  [(ngModel)]="notes"
                  placeholder="Special care instructions, which kid borrowed it last, warranty info, etc."
                  class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                ></textarea>
              </div>
            </div>

            <!-- Action Buttons -->
            <div class="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
              <button
                type="button"
                (click)="closeModal.emit()"
                class="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs sm:text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                [disabled]="isSaving() || !name.trim()"
                class="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs sm:text-sm shadow-md active:scale-95 transition flex items-center gap-2"
              >
                @if (isSaving()) {
                  <app-icon name="loader-2" iconClass="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                } @else {
                  <app-icon name="check-circle-2" iconClass="w-4 h-4" />
                  <span>Save to Inventory</span>
                }
              </button>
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
  readonly isAnalyzing = signal(false);
  readonly isSaving = signal(false);
  readonly duplicateWarning = signal<string | null>(null);
  readonly aiNotice = signal<string | null>(null);
  readonly cameraError = signal<string | null>(null);

  private cameraStream: MediaStream | null = null;

  name = '';
  owner = OWNER_PRESETS[0].name;
  category = 'Toys & Games';
  location = 'Living Room - TV Media Console';
  cost = '';
  quantity = 1;
  notes = '';
  tags = '';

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

  isOwnerSelected(member: FamilyMember): boolean {
    const o = this.owner.toLowerCase();
    return o === member.name.toLowerCase() || o === member.shortLabel.toLowerCase();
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

  capturePhotoFromVideo(): void {
    const video = this.videoElement()?.nativeElement;
    if (!video) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);

    this.imagePreview.set(dataUrl);
    this.stopCamera();
    this.analyzeImageWithAI(dataUrl);
  }

  handleFileUpload(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      this.imagePreview.set(dataUrl);
      this.analyzeImageWithAI(dataUrl);
    };
    reader.readAsDataURL(file);
  }

  retakePhoto(): void {
    this.imagePreview.set(null);
    this.mode.set('upload');
  }

  private async analyzeImageWithAI(base64Image: string): Promise<void> {
    this.isAnalyzing.set(true);
    this.duplicateWarning.set(null);
    this.aiNotice.set(null);

    try {
      const json = await this.inventoryService.identifyItemWithAi(
        base64Image,
        this.existingItems(),
        this.members()
      );
      if (json.success && json.data) {
        const d = json.data;
        this.name = d.name || 'Captured Item';
        if (d.category) this.category = d.category;
        else if (d.suggestedCategory) this.category = d.suggestedCategory;

        if (d.suggestedOwner) this.owner = d.suggestedOwner;
        if (d.suggestedLocation) this.location = d.suggestedLocation;
        if (typeof d.estimatedCost === 'number' && d.estimatedCost > 0) {
          this.cost = d.estimatedCost.toFixed(2);
        }
        if (typeof d.quantity === 'number') this.quantity = d.quantity;
        if (Array.isArray(d.tags)) this.tags = d.tags.join(', ');
        if (d.shortDescription) this.notes = d.shortDescription;
        if (d.notice) this.aiNotice.set(d.notice);

        if (d.duplicateAnalysis?.alreadyExists) {
          this.duplicateWarning.set(d.duplicateAnalysis.message);
          speakText(
            `Found ${d.name}. Warning: you already have ${d.duplicateAnalysis.existingCount} similar items in the house.`
          );
        } else if (!d.isAiFallback && d.name) {
          speakText(`Identified ${d.name}. Suggested for ${d.suggestedOwner || 'the family'}.`);
        }
      } else {
        this.name = 'Household Item';
        this.aiNotice.set('Photo saved! Please enter the item name and storage room to finish adding it.');
      }
    } catch (err) {
      console.error('AI item recognition error:', err);
      this.name = 'Household Item';
      this.aiNotice.set('Photo saved! Please enter the item name and storage room to finish adding it.');
    } finally {
      this.isAnalyzing.set(false);
    }
  }

  async handleSaveItem(): Promise<void> {
    if (!this.name.trim()) return;
    this.isSaving.set(true);

    try {
      const newItem: InventoryItem = {
        id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        homeId: this.homeId(),
        name: this.name.trim(),
        owner: this.owner.trim(),
        category: this.category.trim(),
        location: this.location.trim(),
        cost: this.cost ? parseFloat(String(this.cost)) : 0,
        quantity: Number(this.quantity) > 0 ? Number(this.quantity) : 1,
        tags: this.tags.trim(),
        notes: this.notes.trim(),
        imageUrl: this.imagePreview() || '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await this.inventoryService.saveInventoryItem(newItem, this.homeId());

      try {
        confetti({
          particleCount: 75,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch {
        // ignore confetti issues
      }

      this.itemAdded.emit();
      this.closeModal.emit();
    } catch (err) {
      console.error('Failed to save item:', err);
    } finally {
      this.isSaving.set(false);
    }
  }

  private resetForm(): void {
    this.imagePreview.set(null);
    this.name = '';
    this.owner = this.members()[0]?.name || 'Kid 1';
    this.category = 'Toys & Games';
    this.location = 'Living Room - TV Media Console';
    this.cost = '';
    this.quantity = 1;
    this.notes = '';
    this.tags = '';
    this.duplicateWarning.set(null);
    this.aiNotice.set(null);
    this.cameraError.set(null);
    this.mode.set('upload');
  }
}
