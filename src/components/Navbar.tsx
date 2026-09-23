import React from 'react';
import {
  Boxes,
  Camera,
  FileSpreadsheet,
  Smartphone,
  Eye,
  CheckCircle2,
  Users,
} from 'lucide-react';

interface NavbarProps {
  onOpenAddModal: () => void;
  onOpenExportModal: () => void;
  onOpenSyncModal: () => void;
  onOpenManageFamily: () => void;
  grandparentMode: boolean;
  onToggleGrandparentMode: () => void;
  totalItemsCount: number;
  totalQuantity: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenAddModal,
  onOpenExportModal,
  onOpenSyncModal,
  onOpenManageFamily,
  grandparentMode,
  onToggleGrandparentMode,
  totalItemsCount,
  totalQuantity,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-all">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-2">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 shrink-0">
            <Boxes className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className={`font-bold text-slate-900 dark:text-white leading-tight ${grandparentMode ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl'}`}>
                Who Owns What
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                <CheckCircle2 className="w-3 h-3" /> Cloud Synced
              </span>
            </div>
            <p className={`text-slate-500 dark:text-slate-400 ${grandparentMode ? 'text-base font-medium' : 'text-xs sm:text-sm'}`}>
              {totalItemsCount} items ({totalQuantity} total in house)
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {/* Edit Family Names */}
          <button
            type="button"
            onClick={onOpenManageFamily}
            className="p-2 sm:px-3 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition flex items-center gap-1.5"
            title="Edit names of kids, parents & family"
          >
            <Users className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span className="hidden sm:inline">Family Names</span>
          </button>

          {/* Grandparent Accessibility Mode Toggle */}
          <button
            type="button"
            onClick={onToggleGrandparentMode}
            title={grandparentMode ? 'Switch to Standard View' : 'Switch to Easy Large-Text View for Grandparents & Kids'}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all border ${
              grandparentMode
                ? 'bg-amber-500 text-white border-amber-600 shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-200'
            }`}
          >
            <Eye className="w-4 h-4" />
            <span className="hidden md:inline">
              {grandparentMode ? 'Big Text ON' : 'Easy Big Text'}
            </span>
          </button>

          {/* Sync across phones button */}
          <button
            type="button"
            onClick={onOpenSyncModal}
            className="p-2 sm:px-3 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition flex items-center gap-1.5"
            title="Sync with other phones & devices"
          >
            <Smartphone className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span className="hidden sm:inline">Sync Devices</span>
          </button>

          {/* Export to Shared Spreadsheet */}
          <button
            type="button"
            onClick={onOpenExportModal}
            className="p-2 sm:px-3 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 transition flex items-center gap-1.5"
            title="Export to Google Sheets or Excel"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span className="hidden sm:inline">Spreadsheet</span>
          </button>

          {/* Add / Scan Item Button */}
          <button
            type="button"
            onClick={onOpenAddModal}
            className={`flex items-center gap-2 px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-lg shadow-indigo-600/30 active:scale-95 transition-all ${
              grandparentMode ? 'text-lg sm:text-xl py-3 px-6' : 'text-sm sm:text-base'
            }`}
          >
            <Camera className="w-5 h-5 sm:w-6 sm:h-6 animate-pulse" />
            <span>Add / Scan</span>
          </button>
        </div>
      </div>
    </header>
  );
};
