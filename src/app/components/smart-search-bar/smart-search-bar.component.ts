import { Component, inject, input, output, signal } from '@angular/core';
import { AiSearchAnswer, InventoryItem } from '../../models/inventory.models';
import { speakText } from '../../data/presets';
import { FirebaseInventoryService } from '../../services/firebase-inventory.service';
import { AppIconComponent } from '../icon/app-icon.component';

@Component({
  selector: 'app-smart-search-bar',
  standalone: true,
  imports: [AppIconComponent],
  template: `
    <div class="w-full space-y-3">
      <!-- Search Input Bar -->
      <div class="relative flex items-center">
        <div class="absolute left-4 text-slate-400 pointer-events-none">
          <app-icon name="search" [iconClass]="grandparentMode() ? 'w-6 h-6' : 'w-5 h-5'" />
        </div>

        <input
          type="text"
          [value]="searchQuery()"
          (input)="onInputChange($event)"
          (keydown.enter)="handleAskAi()"
          [placeholder]="
            grandparentMode()
              ? 'Type or speak to search: What item are you looking for?'
              : 'Search items, owner (kid1, dad), room, or ask &quot;how many water bottles?&quot;...'
          "
          class="w-full pl-12 pr-28 py-3.5 sm:py-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-900 dark:text-white transition-all"
          [class.text-lg]="grandparentMode()"
          [class.sm:text-xl]="grandparentMode()"
          [class.font-medium]="grandparentMode()"
          [class.text-sm]="!grandparentMode()"
          [class.sm:text-base]="!grandparentMode()"
        />

        <!-- Clear & Voice Buttons -->
        <div class="absolute right-3 flex items-center gap-1">
          @if (searchQuery()) {
            <button
              type="button"
              (click)="clearSearch()"
              class="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              title="Clear search"
            >
              <app-icon name="x" iconClass="w-4 h-4" />
            </button>
          }

          <button
            type="button"
            (click)="handleVoiceInput()"
            class="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            title="Search by voice"
          >
            <app-icon name="mic" iconClass="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600" />
          </button>

          <button
            type="button"
            (click)="handleAskAi()"
            [disabled]="!searchQuery().trim() || isAskingAi()"
            class="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium text-xs sm:text-sm flex items-center gap-1 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition"
            title="Ask AI how many items already exist & where they are"
          >
            @if (isAskingAi()) {
              <app-icon name="loader-2" iconClass="w-3.5 h-3.5 animate-spin" />
            } @else {
              <app-icon name="sparkles" iconClass="w-3.5 h-3.5" />
            }
            <span class="hidden sm:inline">Check Count</span>
          </button>
        </div>
      </div>

      <!-- Real-time Match Indicator & Quick Tags -->
      <div class="flex flex-wrap items-center justify-between gap-2 px-1">
        <div class="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400">
          @if (searchQuery()) {
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold border border-indigo-200 dark:border-indigo-800">
              Found {{ matchingCount() }} {{ matchingCount() === 1 ? 'item' : 'items' }} ({{ totalQuantity() }} total in house)
            </span>
          } @else {
            <span>Showing all {{ items().length }} family items</span>
          }
        </div>

        <div class="flex items-center gap-1.5 overflow-x-auto text-xs py-0.5">
          <span class="text-slate-400 text-xs shrink-0">Try:</span>
          @for (q of quickQuestions; track q) {
            <button
              type="button"
              (click)="selectQuickQuestion(q)"
              class="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 shrink-0 transition"
            >
              {{ q }}
            </button>
          }
        </div>
      </div>

      <!-- AI Search Duplicate & Location Card -->
      @if (aiAnswer(); as answer) {
        <div class="p-4 rounded-2xl bg-gradient-to-r from-indigo-50 via-purple-50 to-pink-50 dark:from-indigo-950/40 dark:via-purple-950/30 dark:to-pink-950/40 border border-indigo-200 dark:border-indigo-800/60 shadow-sm animate-fadeIn">
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-start gap-3">
              <div class="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <app-icon name="sparkles" iconClass="w-5 h-5" />
              </div>
              <div class="space-y-1.5">
                <div class="flex items-center gap-2">
                  <h4 class="font-bold text-slate-900 dark:text-white text-sm sm:text-base">
                    AI Home Inventory Report
                  </h4>
                  <span class="px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-600 text-white">
                    {{ answer.totalCount }} in house
                  </span>
                </div>
                <p
                  class="text-slate-700 dark:text-slate-300"
                  [class.text-lg]="grandparentMode()"
                  [class.font-medium]="grandparentMode()"
                  [class.text-sm]="!grandparentMode()"
                >
                  {{ answer.summary }}
                </p>

                @if (answer.locations.length > 0) {
                  <div class="flex flex-wrap items-center gap-1.5 pt-1">
                    <span class="text-xs font-semibold text-slate-500 flex items-center gap-1">
                      <app-icon name="map-pin" iconClass="w-3.5 h-3.5 text-rose-500" /> Stored at:
                    </span>
                    @for (loc of answer.locations; track loc) {
                      <span class="px-2 py-0.5 rounded-md text-xs font-medium bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                        {{ loc }}
                      </span>
                    }
                  </div>
                }
              </div>
            </div>

            <button
              type="button"
              (click)="readAloud(answer.speechText || answer.summary)"
              class="p-2.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 shrink-0 transition"
              title="Read aloud for kids and grandparents"
            >
              <app-icon name="volume-2" iconClass="w-5 h-5" />
            </button>
          </div>
        </div>
      }
    </div>
  `,
})
export class SmartSearchBarComponent {
  private readonly inventoryService = inject(FirebaseInventoryService);

  readonly searchQuery = input<string>('');
  readonly items = input<InventoryItem[]>([]);
  readonly matchingCount = input<number>(0);
  readonly totalQuantity = input<number>(0);
  readonly grandparentMode = input<boolean>(false);

  readonly searchChange = output<string>();

  readonly isAskingAi = signal(false);
  readonly aiAnswer = signal<AiSearchAnswer | null>(null);
  readonly quickQuestions = ['water bottle', 'lego', 'glasses', 'drill', 'board game'];

  onInputChange(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.searchChange.emit(val);
    if (this.aiAnswer()) {
      this.aiAnswer.set(null);
    }
  }

  clearSearch(): void {
    this.searchChange.emit('');
    this.aiAnswer.set(null);
  }

  selectQuickQuestion(q: string): void {
    this.searchChange.emit(q);
    this.aiAnswer.set(null);
  }

  readAloud(text: string): void {
    speakText(text);
  }

  private fallbackLocalSearch(): void {
    const queryStr = this.searchQuery();
    const q = queryStr.toLowerCase().trim();
    const matching = this.items().filter((item) => {
      const haystack = `${item.name} ${item.category} ${item.owner} ${item.location} ${item.tags || ''} ${item.notes || ''}`.toLowerCase();
      return haystack.includes(q);
    });
    const totalCount = matching.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);
    const locations = Array.from(new Set(matching.map((it) => it.location).filter(Boolean)));
    const summary =
      matching.length > 0
        ? `Found ${totalCount} matching in the house: ${matching
            .map((m) => `${m.name} (${m.owner})`)
            .slice(0, 3)
            .join(', ')}.`
        : `No items matching "${queryStr}" found in your inventory.`;
    const speechText =
      matching.length > 0
        ? `You have ${totalCount} ${queryStr} in the house.`
        : `No items found for ${queryStr}.`;

    this.aiAnswer.set({ summary, totalCount, locations, speechText });
    if (this.grandparentMode()) {
      speakText(speechText);
    }
  }

  async handleAskAi(): Promise<void> {
    if (!this.searchQuery().trim()) return;
    this.isAskingAi.set(true);
    this.aiAnswer.set(null);

    try {
      const json = await this.inventoryService.searchDuplicateCheckWithAi(
        this.searchQuery(),
        this.items()
      );
      if (json.success && json.data) {
        this.aiAnswer.set({
          summary: json.data.summary,
          totalCount: json.data.totalCount,
          locations: json.data.locationsSummary || [],
          speechText: json.data.speechText,
        });

        if (this.grandparentMode() && json.data.speechText) {
          speakText(json.data.speechText);
        }
      } else {
        this.fallbackLocalSearch();
      }
    } catch (err) {
      console.error('Failed to ask AI for duplicate check, using local search:', err);
      this.fallbackLocalSearch();
    } finally {
      this.isAskingAi.set(false);
    }
  }

  handleVoiceInput(): void {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (event: { results: { transcript: string }[][] }) => void;
        onerror: (event: { error: string }) => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (event: { results: { transcript: string }[][] }) => void;
        onerror: (event: { error: string }) => void;
        start: () => void;
      };
    };

    const SpeechRecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) {
      speakText('Voice search is not supported in this browser. Please type your search.');
      return;
    }

    const recognition = new SpeechRecognitionCtor();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const speechResult = event.results[0][0].transcript;
      this.searchChange.emit(speechResult);
    };

    recognition.onerror = (event) => {
      console.warn('Speech recognition error:', event.error);
    };

    recognition.start();
  }
}
