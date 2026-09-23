import React, { useState } from 'react';
import {
  Search,
  Sparkles,
  Volume2,
  X,
  AlertTriangle,
  MapPin,
  HelpCircle,
  Loader2,
  Mic,
} from 'lucide-react';
import { InventoryItem } from '../lib/firebase.ts';
import { speakText } from '../lib/constants.ts';

interface SmartSearchBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  items: InventoryItem[];
  matchingCount: number;
  totalQuantity: number;
  grandparentMode: boolean;
}

export const SmartSearchBar: React.FC<SmartSearchBarProps> = ({
  searchQuery,
  onSearchChange,
  items,
  matchingCount,
  totalQuantity,
  grandparentMode,
}) => {
  const [isAskingAi, setIsAskingAi] = useState(false);
  const [aiAnswer, setAiAnswer] = useState<{
    summary: string;
    totalCount: number;
    locations: string[];
    speechText: string;
  } | null>(null);

  const fallbackLocalSearch = () => {
    const q = searchQuery.toLowerCase().trim();
    const matching = items.filter((item) => {
      const haystack = `${item.name} ${item.category} ${item.owner} ${item.location} ${item.tags || ''} ${item.notes || ''}`.toLowerCase();
      return haystack.includes(q);
    });
    const totalCount = matching.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);
    const locations = Array.from(new Set(matching.map((it) => it.location).filter(Boolean)));
    const summary =
      matching.length > 0
        ? `Found ${totalCount} matching in the house: ${matching.map((m) => `${m.name} (${m.owner})`).slice(0, 3).join(', ')}.`
        : `No items matching "${searchQuery}" found in your inventory.`;
    const speechText =
      matching.length > 0
        ? `You have ${totalCount} ${searchQuery} in the house.`
        : `No items found for ${searchQuery}.`;

    setAiAnswer({
      summary,
      totalCount,
      locations,
      speechText,
    });
    if (grandparentMode) speakText(speechText);
  };

  const handleAskAi = async () => {
    if (!searchQuery.trim()) return;
    setIsAskingAi(true);
    setAiAnswer(null);

    try {
      const res = await fetch('/api/search-duplicate-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: searchQuery,
          items,
        }),
      });

      const json = await res.json();
      if (json.success && json.data) {
        setAiAnswer({
          summary: json.data.summary,
          totalCount: json.data.totalCount,
          locations: json.data.locationsSummary || [],
          speechText: json.data.speechText,
        });

        // Automatically read aloud for grandparents/accessibility
        if (grandparentMode && json.data.speechText) {
          speakText(json.data.speechText);
        }
      } else {
        fallbackLocalSearch();
      }
    } catch (err) {
      console.error('Failed to ask AI for duplicate check, using local search:', err);
      fallbackLocalSearch();
    } finally {
      setIsAskingAi(false);
    }
  };

  const handleVoiceInput = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      speakText('Voice search is not supported in this browser. Please type your search.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: any) => {
      const speechResult = event.results[0][0].transcript;
      onSearchChange(speechResult);
    };

    recognition.onerror = (event: any) => {
      console.warn('Speech recognition error:', event.error);
    };

    recognition.start();
  };

  const quickQuestions = ['water bottle', 'lego', 'glasses', 'drill', 'board game'];

  return (
    <div className="w-full space-y-3">
      {/* Search Input Bar */}
      <div className="relative flex items-center">
        <div className="absolute left-4 text-slate-400 pointer-events-none">
          <Search className={`w-5 h-5 ${grandparentMode ? 'w-6 h-6' : ''}`} />
        </div>

        <input
          type="text"
          value={searchQuery}
          onChange={(e) => {
            onSearchChange(e.target.value);
            if (aiAnswer) setAiAnswer(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleAskAi();
          }}
          placeholder={
            grandparentMode
              ? 'Type or speak to search: What item are you looking for?'
              : 'Search items, owner (kid1, dad), room, or ask "how many water bottles?"...'
          }
          className={`w-full pl-12 pr-28 py-3.5 sm:py-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-900 dark:text-white transition-all ${
            grandparentMode ? 'text-lg sm:text-xl font-medium' : 'text-sm sm:text-base'
          }`}
        />

        {/* Clear & Voice Buttons */}
        <div className="absolute right-3 flex items-center gap-1">
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                setAiAnswer(null);
              }}
              className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              title="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {/* Voice Input */}
          <button
            type="button"
            onClick={handleVoiceInput}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            title="Search by voice"
          >
            <Mic className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600" />
          </button>

          {/* AI Check Button */}
          <button
            type="button"
            onClick={handleAskAi}
            disabled={!searchQuery.trim() || isAskingAi}
            className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium text-xs sm:text-sm flex items-center gap-1 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition"
            title="Ask AI how many items already exist & where they are"
          >
            {isAskingAi ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">Check Count</span>
          </button>
        </div>
      </div>

      {/* Real-time Match Indicator & Quick Tags */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400">
          {searchQuery ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold border border-indigo-200 dark:border-indigo-800">
              Found {matchingCount} {matchingCount === 1 ? 'item' : 'items'} ({totalQuantity} total in house)
            </span>
          ) : (
            <span>Showing all {items.length} family items</span>
          )}
        </div>

        {/* Quick Duplicate Search Ideas */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs py-0.5">
          <span className="text-slate-400 text-xs shrink-0">Try:</span>
          {quickQuestions.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onSearchChange(q)}
              className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 shrink-0 transition"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* AI Search Duplicate & Location Card */}
      {aiAnswer && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-50 via-purple-50 to-pink-50 dark:from-indigo-950/40 dark:via-purple-950/30 dark:to-pink-950/40 border border-indigo-200 dark:border-indigo-800/60 shadow-sm animate-fadeIn">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base">
                    AI Home Inventory Report
                  </h4>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-600 text-white">
                    {aiAnswer.totalCount} in house
                  </span>
                </div>
                <p className={`text-slate-700 dark:text-slate-300 ${grandparentMode ? 'text-lg font-medium' : 'text-sm'}`}>
                  {aiAnswer.summary}
                </p>

                {aiAnswer.locations.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-rose-500" /> Stored at:
                    </span>
                    {aiAnswer.locations.map((loc, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-md text-xs font-medium bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                      >
                        {loc}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Read Aloud Button for Accessibility */}
            <button
              type="button"
              onClick={() => speakText(aiAnswer.speechText || aiAnswer.summary)}
              className="p-2.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 shrink-0 transition"
              title="Read aloud for kids and grandparents"
            >
              <Volume2 className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
