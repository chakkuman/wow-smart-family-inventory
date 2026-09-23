import React from 'react';
import { OwnerPreset } from '../lib/constants.ts';
import { InventoryItem, FamilyMember } from '../lib/firebase.ts';
import { Users, UserCheck, Settings, Plus, Edit3 } from 'lucide-react';

interface OwnerOverviewProps {
  items: InventoryItem[];
  members: FamilyMember[];
  selectedOwner: string | null;
  onSelectOwner: (owner: string | null) => void;
  onOpenManageFamily: () => void;
  grandparentMode: boolean;
}

export const OwnerOverview: React.FC<OwnerOverviewProps> = ({
  items,
  members,
  selectedOwner,
  onSelectOwner,
  onOpenManageFamily,
  grandparentMode,
}) => {
  // Calculate counts and value per owner
  const getOwnerStats = (member: FamilyMember) => {
    const ownerItems = items.filter(
      (item) =>
        item.owner.toLowerCase() === member.name.toLowerCase() ||
        item.owner.toLowerCase() === member.shortLabel.toLowerCase() ||
        item.owner.toLowerCase().includes(member.shortLabel.toLowerCase())
    );
    const count = ownerItems.length;
    const quantity = ownerItems.reduce((acc, i) => acc + (i.quantity || 1), 0);
    const totalCost = ownerItems.reduce(
      (acc, i) => acc + (typeof i.cost === 'number' ? i.cost * (i.quantity || 1) : 0),
      0
    );

    return { count, quantity, totalCost };
  };

  const totalHouseCost = items.reduce(
    (acc, i) => acc + (typeof i.cost === 'number' ? i.cost * (i.quantity || 1) : 0),
    0
  );

  return (
    <div className="w-full space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className={`font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 ${grandparentMode ? 'text-xl sm:text-2xl' : 'text-sm sm:text-base'}`}>
            <Users className="w-5 h-5 text-indigo-600" />
            Who Owns What
          </h3>
          <button
            type="button"
            onClick={onOpenManageFamily}
            className="flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 border border-indigo-200 dark:border-indigo-800 transition"
            title="Edit names of kids, parents, grandparents or add members"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Names</span>
          </button>
        </div>
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Total value: ${totalHouseCost.toFixed(0)}
        </span>
      </div>

      {/* Horizontal Owner Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {/* All Items Card */}
        <button
          type="button"
          onClick={() => onSelectOwner(null)}
          className={`p-3 rounded-2xl border text-left transition-all relative overflow-hidden flex flex-col justify-between ${
            selectedOwner === null
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/20 scale-[1.02]'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-700'
          }`}
        >
          <div className="flex items-center justify-between gap-1 mb-2">
            <span className="text-2xl">✨</span>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                selectedOwner === null
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {items.length} items
            </span>
          </div>
          <div>
            <div className={`font-bold leading-tight ${grandparentMode ? 'text-lg' : 'text-sm'}`}>
              All Family
            </div>
            <div
              className={`text-xs mt-0.5 ${
                selectedOwner === null ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Everything ({items.reduce((acc, i) => acc + (i.quantity || 1), 0)} pcs)
            </div>
          </div>
        </button>

        {/* Individual Owner Cards */}
        {members.map((member) => {
          const stats = getOwnerStats(member);
          const isSelected = selectedOwner === member.name || selectedOwner === member.shortLabel;

          return (
            <button
              key={member.id}
              type="button"
              onClick={() => onSelectOwner(isSelected ? null : member.name)}
              className={`p-3 rounded-2xl border text-left transition-all relative overflow-hidden flex flex-col justify-between ${
                isSelected
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/20 scale-[1.02]'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-700'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-2">
                <span className="text-2xl" role="img" aria-label={member.name}>
                  {member.avatar}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {stats.count}
                </span>
              </div>
              <div>
                <div className={`font-bold leading-tight truncate ${grandparentMode ? 'text-lg' : 'text-sm'}`}>
                  {member.shortLabel}
                </div>
                <div
                  className={`text-xs mt-0.5 flex items-center justify-between ${
                    isSelected ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <span>{stats.quantity} pcs</span>
                  {stats.totalCost > 0 && <span>${stats.totalCost.toFixed(0)}</span>}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
