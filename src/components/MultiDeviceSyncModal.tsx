import React, { useState } from 'react';
import {
  X,
  Smartphone,
  Copy,
  Check,
  CheckCircle2,
  Share2,
  Laptop,
  Apple,
  Store,
  Layers,
  ExternalLink,
  Code,
  Globe,
} from 'lucide-react';

interface MultiDeviceSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemsCount: number;
}

export const MultiDeviceSyncModal: React.FC<MultiDeviceSyncModalProps> = ({
  isOpen,
  onClose,
  itemsCount,
}) => {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'instant' | 'appstores'>('instant');

  if (!isOpen) return null;

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';

  const handleCopy = () => {
    navigator.clipboard.writeText(currentUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-lg sm:text-xl">
                Multi-Device Cloud Sync & App Stores
              </h3>
              <p className="text-xs text-slate-500">
                Live Firestore sync across devices & packaging for Apple / Google Store
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveTab('instant')}
            className={`py-3 px-4 text-xs sm:text-sm font-bold border-b-2 flex items-center gap-2 transition ${
              activeTab === 'instant'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Globe className="w-4 h-4" />
            <span>Instant Sync & Install (No Store Required)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('appstores')}
            className={`py-3 px-4 text-xs sm:text-sm font-bold border-b-2 flex items-center gap-2 transition ${
              activeTab === 'appstores'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Store className="w-4 h-4" />
            <span>Apple App Store & Google Play Guide</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          {activeTab === 'instant' ? (
            <>
              {/* Cloud Sync Status Banner */}
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                <div className="text-xs sm:text-sm text-emerald-900 dark:text-emerald-200">
                  <strong className="block font-bold">Real-Time Cloud Sync Active</strong>
                  All {itemsCount} items are connected to your central Google Cloud Firestore database. Updates
                  made here appear instantly on all family phones and computers.
                </div>
              </div>

              {/* Shareable Link Box */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Shared Family Web App URL
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={currentUrl}
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm text-slate-800 dark:text-slate-200 select-all font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 shadow-md active:scale-95 transition"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Copied!' : 'Copy Link'}</span>
                  </button>
                </div>
              </div>

              {/* Platform Setup Guides */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                {/* iOS */}
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs text-slate-800 dark:text-slate-200">
                    <Apple className="w-4 h-4 text-slate-700 dark:text-slate-300" />
                    <span>iPhone & iPad</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Open link in Safari, tap <strong>Share (square with arrow)</strong>, then tap{' '}
                    <strong>"Add to Home Screen"</strong>. It launches fullscreen with no browser bars!
                  </p>
                </div>

                {/* Android */}
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs text-slate-800 dark:text-slate-200">
                    <Smartphone className="w-4 h-4 text-emerald-600" />
                    <span>Android Phones</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Open link in Chrome, tap <strong>Menu (⋮)</strong>, then tap{' '}
                    <strong>"Install App"</strong>. It places a native app icon right on your launcher.
                  </p>
                </div>

                {/* Web / PC */}
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs text-slate-800 dark:text-slate-200">
                    <Laptop className="w-4 h-4 text-blue-600" />
                    <span>Mac & PC</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Bookmark this URL on Mac, Windows, or Chromebook. Everything stays 100% in sync.
                  </p>
                </div>
              </div>
            </>
          ) : (
            /* App Stores Publishing Guide */
            <div className="space-y-4 text-xs sm:text-sm">
              <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200">
                <span className="font-bold block mb-1">
                  How This App is Packaged & Built
                </span>
                This app is a standard React + TypeScript Progressive Web App (PWA) with a live Google Cloud Firestore backend and camera/vision APIs. You can easily wrap and publish it to the Google Play Store and Apple App Store using standard packaging tools:
              </div>

              {/* Step 1: Capacitor / PWA2APK */}
              <div className="space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs">1</span>
                  Option A: Capacitor (Recommended for both Apple & Google)
                </h4>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 font-mono text-xs text-slate-700 dark:text-slate-300 space-y-1">
                  <div>npm install @capacitor/core @capacitor/cli</div>
                  <div>npx cap init "Who Owns What" "com.homewhiz.whoownswhat"</div>
                  <div>npm run build</div>
                  <div>npx cap add ios &amp;&amp; npx cap add android</div>
                  <div>npx cap open ios  # opens in Xcode for App Store submission</div>
                  <div>npx cap open android # opens in Android Studio for Google Play .aab</div>
                </div>
              </div>

              {/* Step 2: Google Play TWA */}
              <div className="space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs">2</span>
                  Option B: Bubblewrap / PWABuilder (Fastest for Google Play Store)
                </h4>
                <p className="text-slate-600 dark:text-slate-300">
                  Because this app already has <code className="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded text-xs">manifest.json</code> and mobile meta tags configured:
                </p>
                <ol className="list-decimal pl-5 space-y-1 text-slate-600 dark:text-slate-300">
                  <li>Visit <strong>PWABuilder.com</strong> (by Microsoft).</li>
                  <li>Paste your shared app URL: <code className="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded text-xs">{currentUrl || 'https://...'}</code></li>
                  <li>Click <strong>Package for Store</strong> → <strong>Google Play</strong>.</li>
                  <li>Download the ready signed Android App Bundle (<code className="text-xs">.aab</code>) and upload it to your Google Play Console!</li>
                </ol>
              </div>

              {/* Step 3: Apple App Store Requirements */}
              <div className="space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-slate-800 text-white flex items-center justify-center text-xs">3</span>
                  Apple App Store Requirements
                </h4>
                <ul className="list-disc pl-5 space-y-1 text-slate-600 dark:text-slate-300">
                  <li>Apple Developer Account ($99/year) via <strong>developer.apple.com</strong>.</li>
                  <li>Mac computer with <strong>Xcode</strong> to generate and archive the build.</li>
                  <li>In Xcode, run <code className="text-xs">Product &gt; Archive &gt; Distribute to App Store Connect</code>.</li>
                </ul>
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs sm:text-sm"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
