import React from 'react';
import { CATEGORY_PRESETS, getCategoryDetails } from '../lib/constants.ts';
import { InventoryItem } from '../lib/firebase.ts';
import { Folder, MapPin, Tag, LayoutGrid, Layers } from 'lucide-react';

export type FolderMode = 'category' | 'location' | 'tags';

interface FolderNavigationProps {
  items: InventoryItem[];
  folderMode: FolderMode;
  onFolderModeChange: (mode: FolderMode) => void;
  selectedFolder: string | null;
  onSelectFolder: (folder: string | null) => void;
  grandparentMode: boolean;
}

export const FolderNavigation: React.FC<FolderNavigationProps> = ({
  items,
  folderMode,
  onFolderModeChange,
  selectedFolder,
  onSelectFolder,
  grandparentMode,
}) => {
  // Extract distinct locations
  const locationCounts: Record<string, number> = {};
  items.forEach((item) => {
    const loc = item.location ? item.location.trim() : 'Unspecified';
    locationCounts[loc] = (locationCounts[loc] || 0) + 1;
  });

  // Extract distinct categories
  const categoryCounts: Record<string, number> = {};
  items.forEach((item) => {
    const cat = item.category ? item.category.trim() : 'General / Other';
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
  });

  // Extract distinct tags
  const tagCounts: Record<string, number> = {};
  items.forEach((item) => {
    if (item.tags) {
      item.tags
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
        .forEach((tag) => {
          tagCounts[tag] = (tagCounts[tag] || 0) + 1;
        });
    }
  });

  return (
    <div className="w-full space-y-3">
      {/* Folder Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
          <button
            type="button"
            onClick={() => {
              onFolderModeChange('category');
              onSelectFolder(null);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition ${
              folderMode === 'category'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Folder className="w-3.5 h-3.5" />
            <span>Category Folders</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onFolderModeChange('location');
              onSelectFolder(null);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition ${
              folderMode === 'location'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Home Rooms & Spots</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onFolderModeChange('tags');
              onSelectFolder(null);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition ${
              folderMode === 'tags'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span>Tags</span>
          </button>
        </div>

        {selectedFolder && (
          <button
            type="button"
            onClick={() => onSelectFolder(null)}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Reset folder filter ({selectedFolder})
          </button>
        )}
      </div>

      {/* Render Folders Pills / Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-thin">
        {/* All Folders Chip */}
        <button
          type="button"
          onClick={() => onSelectFolder(null)}
          className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold shrink-0 transition flex items-center gap-1.5 border ${
            selectedFolder === null
              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white shadow-sm'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>All Folders ({items.length})</span>
        </button>

        {folderMode === 'category' &&
          CATEGORY_PRESETS.map((cat) => {
            const count = categoryCounts[cat.name] || 0;
            if (count === 0 && selectedFolder !== cat.name) return null;
            const isSelected = selectedFolder === cat.name;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectFolder(isSelected ? null : cat.name)}
                className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold shrink-0 transition flex items-center gap-1.5 border ${
                  isSelected
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.name}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[11px] font-bold ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}

        {folderMode === 'location' &&
          Object.entries(locationCounts).map(([loc, count]) => {
            const isSelected = selectedFolder === loc;
            return (
              <button
                key={loc}
                type="button"
                onClick={() => onSelectFolder(isSelected ? null : loc)}
                className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold shrink-0 transition flex items-center gap-1.5 border ${
                  isSelected
                    ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 text-rose-500" />
                <span className="truncate max-w-[160px]">{loc}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[11px] font-bold ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}

        {folderMode === 'tags' &&
          Object.entries(tagCounts).map(([tag, count]) => {
            const isSelected = selectedFolder === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectFolder(isSelected ? null : tag)}
                className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold shrink-0 transition flex items-center gap-1.5 border ${
                  isSelected
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>#{tag}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[11px] font-bold ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
      </div>
    </div>
  );
};
