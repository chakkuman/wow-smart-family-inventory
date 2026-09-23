import React from 'react';
import { InventoryItem, FamilyMember } from '../lib/firebase.ts';
import { getOwnerDetails, getCategoryDetails, speakText, OWNER_PRESETS } from '../lib/constants.ts';
import { MapPin, DollarSign, Volume2, Edit3, Tag, Layers } from 'lucide-react';

interface ItemCardProps {
  item: InventoryItem;
  members?: FamilyMember[];
  onClick: () => void;
  grandparentMode: boolean;
}

export const ItemCard: React.FC<ItemCardProps> = ({ item, members = OWNER_PRESETS, onClick, grandparentMode }) => {
  const owner = getOwnerDetails(item.owner, members as any);
  const category = getCategoryDetails(item.category);

  const handleSpeak = (e: React.MouseEvent) => {
    e.stopPropagation();
    const costText = item.cost ? `valued at ${item.cost} dollars` : '';
    const textToSpeak = `${item.name}. Owned by ${owner.name}. Stored in ${item.location}. ${costText}`;
    speakText(textToSpeak);
  };

  return (
    <div
      onClick={onClick}
      className={`group bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 transition-all duration-200 hover:shadow-xl cursor-pointer overflow-hidden flex flex-col justify-between ${
        grandparentMode ? 'p-5 sm:p-6 ring-2 ring-slate-200' : 'p-4 sm:p-5 shadow-sm'
      }`}
    >
      <div>
        {/* Image / Thumbnail Container */}
        <div className="relative w-full h-44 sm:h-48 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 mb-3.5 flex items-center justify-center">
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-400 gap-1">
              <span className="text-4xl">{category.icon}</span>
              <span className="text-xs font-medium">{category.name}</span>
            </div>
          )}

          {/* Owner Pill Badge */}
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 dark:bg-slate-900/95 shadow-md backdrop-blur-sm border border-slate-200 dark:border-slate-700">
            <span className="text-sm">{owner.avatar}</span>
            <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
              {owner.shortLabel}
            </span>
          </div>

          {/* Quantity Badge */}
          {item.quantity && item.quantity > 1 && (
            <div className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-indigo-600 text-white font-bold text-xs shadow-md">
              {item.quantity} pcs
            </div>
          )}

          {/* Audio Read-out Button (grandparent / kid friendly) */}
          <button
            type="button"
            onClick={handleSpeak}
            className="absolute bottom-2.5 right-2.5 p-2 rounded-full bg-white/90 dark:bg-slate-900/90 text-indigo-600 dark:text-indigo-400 shadow-md hover:bg-white hover:scale-110 active:scale-95 transition"
            title="Read out loud"
          >
            <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Item Info */}
        <div className="space-y-2">
          {/* Category Pill */}
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400">
              <span>{category.icon}</span>
              <span>{item.category}</span>
            </span>
            {typeof item.cost === 'number' && item.cost > 0 && (
              <span className="font-bold text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                ${item.cost.toFixed(2)}
              </span>
            )}
          </div>

          {/* Item Name */}
          <h4
            className={`font-bold text-slate-900 dark:text-white leading-snug line-clamp-2 ${
              grandparentMode ? 'text-xl sm:text-2xl font-black text-indigo-950 dark:text-indigo-200' : 'text-base sm:text-lg'
            }`}
          >
            {item.name}
          </h4>

          {/* Storage Location in Home */}
          <div
            className={`flex items-start gap-1.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 ${
              grandparentMode ? 'text-base font-semibold' : 'text-xs'
            }`}
          >
            <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <span className="line-clamp-2">
              <strong className="text-slate-900 dark:text-white font-semibold">Stored:</strong>{' '}
              {item.location}
            </span>
          </div>

          {/* Tags */}
          {item.tags && (
            <div className="flex flex-wrap gap-1 pt-1">
              {item.tags
                .split(',')
                .slice(0, 3)
                .map((tag, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                  >
                    #{tag.trim()}
                  </span>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Footer / Notes snippet */}
      {item.notes && (
        <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 italic line-clamp-1">
          "{item.notes}"
        </div>
      )}
    </div>
  );
};
