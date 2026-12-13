import { Component, input, output, signal } from '@angular/core';
import { AppIconComponent } from '../icon/app-icon.component';

@Component({
  selector: 'app-multi-device-sync-modal',
  standalone: true,
  imports: [AppIconComponent],
  template: `
    @if (isOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto animate-fadeIn">
        <div class="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
          <!-- Header -->
          <div class="flex items-center justify-between p-4 sm:p-6 border-b border-slate-200 dark:border-slate-800">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md">
                <app-icon name="smartphone" iconClass="w-5 h-5" />
              </div>
              <div>
                <h3 class="font-bold text-slate-900 dark:text-white text-lg sm:text-xl">
                  Multi-Device Cloud Sync &amp; App Stores
                </h3>
                <p class="text-xs text-slate-500">
                  Live cloud sync across devices &amp; packaging for Apple / Google Store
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

          <!-- Tab Switcher -->
          <div class="flex border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6">
            <button
              type="button"
              (click)="activeTab.set('instant')"
              class="py-3 px-4 text-xs sm:text-sm font-bold border-b-2 flex items-center gap-2 transition"
              [class.border-indigo-600]="activeTab() === 'instant'"
              [class.text-indigo-600]="activeTab() === 'instant'"
              [class.dark:text-indigo-400]="activeTab() === 'instant'"
              [class.border-transparent]="activeTab() !== 'instant'"
              [class.text-slate-500]="activeTab() !== 'instant'"
              [class.hover:text-slate-700]="activeTab() !== 'instant'"
            >
              <app-icon name="globe" iconClass="w-4 h-4" />
              <span>Instant Sync &amp; Install (No Store Required)</span>
            </button>
            <button
              type="button"
              (click)="activeTab.set('appstores')"
              class="py-3 px-4 text-xs sm:text-sm font-bold border-b-2 flex items-center gap-2 transition"
              [class.border-indigo-600]="activeTab() === 'appstores'"
              [class.text-indigo-600]="activeTab() === 'appstores'"
              [class.dark:text-indigo-400]="activeTab() === 'appstores'"
              [class.border-transparent]="activeTab() !== 'appstores'"
              [class.text-slate-500]="activeTab() !== 'appstores'"
              [class.hover:text-slate-700]="activeTab() !== 'appstores'"
            >
              <app-icon name="store" iconClass="w-4 h-4" />
              <span>Apple App Store &amp; Google Play Guide</span>
            </button>
          </div>

          <!-- Content -->
          <div class="p-4 sm:p-6 space-y-5 max-h-[70vh] overflow-y-auto">
            @if (activeTab() === 'instant') {
              <div class="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center gap-3">
                <div class="w-3 h-3 rounded-full bg-emerald-500 animate-pulse shrink-0"></div>
                <div class="text-xs sm:text-sm text-emerald-900 dark:text-emerald-200">
                  <strong class="block font-bold">Real-Time Cloud Sync Active</strong>
                  All {{ itemsCount() }} items are connected to your cloud database. Updates made here appear instantly on all family phones and computers.
                </div>
              </div>

              <div class="space-y-1.5">
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Shared Family Web App URL
                </label>
                <div class="flex items-center gap-2">
                  <input
                    type="text"
                    readonly
                    [value]="currentUrl"
                    class="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm text-slate-800 dark:text-slate-200 select-all font-mono"
                  />
                  <button
                    type="button"
                    (click)="handleCopy()"
                    class="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 shadow-md active:scale-95 transition"
                  >
                    <app-icon [name]="copied() ? 'check' : 'copy'" iconClass="w-4 h-4" />
                    <span>{{ copied() ? 'Copied!' : 'Copy Link' }}</span>
                  </button>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1.5">
                  <div class="flex items-center gap-1.5 font-bold text-xs text-slate-800 dark:text-slate-200">
                    <app-icon name="apple" iconClass="w-4 h-4 text-slate-700 dark:text-slate-300" />
                    <span>iPhone &amp; iPad</span>
                  </div>
                  <p class="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Open link in Safari, tap <strong>Share (square with arrow)</strong>, then tap
                    <strong>"Add to Home Screen"</strong>. It launches fullscreen with no browser bars!
                  </p>
                </div>

                <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1.5">
                  <div class="flex items-center gap-1.5 font-bold text-xs text-slate-800 dark:text-slate-200">
                    <app-icon name="smartphone" iconClass="w-4 h-4 text-emerald-600" />
                    <span>Android Phones</span>
                  </div>
                  <p class="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Open link in Chrome, tap <strong>Menu (⋮)</strong>, then tap
                    <strong>"Install App"</strong>. It places a native app icon right on your launcher.
                  </p>
                </div>

                <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1.5">
                  <div class="flex items-center gap-1.5 font-bold text-xs text-slate-800 dark:text-slate-200">
                    <app-icon name="laptop" iconClass="w-4 h-4 text-blue-600" />
                    <span>Mac &amp; PC</span>
                  </div>
                  <p class="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Bookmark this URL on Mac, Windows, or Chromebook. Everything stays 100% in sync.
                  </p>
                </div>
              </div>
            } @else {
              <div class="space-y-4 text-xs sm:text-sm">
                <div class="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200">
                  <span class="font-bold block mb-1">How This Angular 22 App is Packaged &amp; Built</span>
                  This app is built with Angular 22 + TypeScript + Tailwind CSS and outputs a clean static bundle to <code class="px-1 py-0.5 rounded bg-white/60 dark:bg-slate-900">dist/browser</code>, ready to wrap for the Apple App Store and Google Play Store with Capacitor.
                </div>

                <div class="space-y-2">
                  <h4 class="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <span class="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs">1</span>
                    Option A: Capacitor (Recommended for both Apple &amp; Google)
                  </h4>
                  <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 font-mono text-xs text-slate-700 dark:text-slate-300 space-y-1">
                    <div>npm install &#64;capacitor/core &#64;capacitor/cli</div>
                    <div>npx cap init "Who Owns What" "com.homewhiz.whoownswhat" --web-dir dist/browser</div>
                    <div>npm run build</div>
                    <div>npx cap add ios &amp;&amp; npx cap add android</div>
                    <div>npx cap open ios # opens in Xcode for App Store submission</div>
                    <div>npx cap open android # opens in Android Studio for Google Play .aab</div>
                  </div>
                </div>

                <div class="space-y-2">
                  <h4 class="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <span class="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs">2</span>
                    Option B: Bubblewrap / PWABuilder (Fastest for Google Play Store)
                  </h4>
                  <p class="text-slate-600 dark:text-slate-300">
                    Because this app already has <code class="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded text-xs">manifest.json</code> and mobile meta tags configured:
                  </p>
                  <ol class="list-decimal pl-5 space-y-1 text-slate-600 dark:text-slate-300">
                    <li>Visit <strong>PWABuilder.com</strong> (by Microsoft).</li>
                    <li>Paste your shared app URL: <code class="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded text-xs">{{ currentUrl || 'https://...' }}</code></li>
                    <li>Click <strong>Package for Store</strong> → <strong>Google Play</strong>.</li>
                    <li>Download the ready signed Android App Bundle (<code class="text-xs">.aab</code>) and upload it to your Google Play Console!</li>
                  </ol>
                </div>

                <div class="space-y-2">
                  <h4 class="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <span class="w-5 h-5 rounded-full bg-slate-800 text-white flex items-center justify-center text-xs">3</span>
                    Apple App Store Requirements
                  </h4>
                  <ul class="list-disc pl-5 space-y-1 text-slate-600 dark:text-slate-300">
                    <li>Apple Developer Account ($99/year) via <strong>developer.apple.com</strong>.</li>
                    <li>Mac computer with <strong>Xcode</strong> to generate and archive the build.</li>
                    <li>In Xcode, run <code class="text-xs">Product &gt; Archive &gt; Distribute to App Store Connect</code>.</li>
                  </ul>
                </div>
              </div>
            }

            <div class="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                (click)="closeModal.emit()"
                class="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs sm:text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class MultiDeviceSyncModalComponent {
  readonly isOpen = input<boolean>(false);
  readonly itemsCount = input<number>(0);

  readonly closeModal = output<void>();

  readonly copied = signal(false);
  readonly activeTab = signal<'instant' | 'appstores'>('instant');

  get currentUrl(): string {
    return typeof window !== 'undefined' ? window.location.href : '';
  }

  handleCopy(): void {
    navigator.clipboard.writeText(this.currentUrl).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2500);
    });
  }
}
