import React, { useState } from 'react';
import {
  X,
  FileSpreadsheet,
  Download,
  Copy,
  Check,
  Filter,
  DollarSign,
  Package,
} from 'lucide-react';
import { InventoryItem } from '../lib/firebase.ts';
import { exportToCSV, copyForGoogleSheets, OWNER_PRESETS } from '../lib/constants.ts';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: InventoryItem[];
}

export const ExportModal: React.FC<ExportModalProps> = ({ isOpen, onClose, items }) => {
  const [selectedOwnerFilter, setSelectedOwnerFilter] = useState<string>('all');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const filteredItems = items.filter((item) => {
    if (selectedOwnerFilter === 'all') return true;
    return (
      item.owner.toLowerCase() === selectedOwnerFilter.toLowerCase() ||
      item.owner.toLowerCase().includes(selectedOwnerFilter.toLowerCase())
    );
  });

  const totalValue = filteredItems.reduce(
    (acc, i) => acc + (typeof i.cost === 'number' ? i.cost * (i.quantity || 1) : 0),
    0
  );

  const handleDownload = () => {
    const filename =
      selectedOwnerFilter === 'all'
        ? `family-inventory-all-${new Date().toISOString().slice(0, 10)}.csv`
        : `inventory-${selectedOwnerFilter.toLowerCase().replace(/\s+/g, '-')}-${new Date().toISOString().slice(0, 10)}.csv`;
    exportToCSV(filteredItems, filename);
  };

  const handleCopy = async () => {
    const success = await copyForGoogleSheets(filteredItems);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto animate-fadeIn">
      <div className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-lg sm:text-xl">
                Export Shared Spreadsheet
              </h3>
              <p className="text-xs text-slate-500">
                Generate clean spreadsheet for Google Sheets, Excel, or family budgeting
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

        {/* Content */}
        <div className="p-4 sm:p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Owner Filter Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-500" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Filter by Owner:
              </span>
              <select
                value={selectedOwnerFilter}
                onChange={(e) => setSelectedOwnerFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
              >
                <option value="all">🌟 Entire Household (All Items)</option>
                {OWNER_PRESETS.map((p) => (
                  <option key={p.id} value={p.shortLabel}>
                    {p.avatar} {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-3 text-xs sm:text-sm font-medium">
              <span className="text-slate-600 dark:text-slate-300">
                <strong>{filteredItems.length}</strong> items (
                {filteredItems.reduce((acc, i) => acc + (i.quantity || 1), 0)} pcs)
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 font-bold">
                Value: ${totalValue.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleDownload}
              className="py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 active:scale-95 transition"
            >
              <Download className="w-4 h-4" />
              <span>Download CSV File (.csv)</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="py-3 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold flex items-center justify-center gap-2 border border-slate-200 dark:border-slate-700 active:scale-95 transition"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                    Copied! Paste into Google Sheets
                  </span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-slate-600" />
                  <span>Copy Table for Google Sheets</span>
                </>
              )}
            </button>
          </div>

          {/* Table Preview */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            <div className="bg-slate-100 dark:bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
              Spreadsheet Preview ({filteredItems.length} rows)
            </div>
            <div className="max-h-64 overflow-x-auto overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 sticky top-0 font-bold text-slate-700 dark:text-slate-300">
                  <tr>
                    <th className="p-2.5">Item Name</th>
                    <th className="p-2.5">Owner</th>
                    <th className="p-2.5">Category</th>
                    <th className="p-2.5">Home Storage Location</th>
                    <th className="p-2.5 text-center">Qty</th>
                    <th className="p-2.5 text-right">Cost</th>
                    <th className="p-2.5">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {filteredItems.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                      <td className="p-2.5 font-semibold text-slate-900 dark:text-white">
                        {item.name}
                      </td>
                      <td className="p-2.5 whitespace-nowrap">{item.owner}</td>
                      <td className="p-2.5 whitespace-nowrap">{item.category}</td>
                      <td className="p-2.5 font-medium text-rose-700 dark:text-rose-300">
                        {item.location}
                      </td>
                      <td className="p-2.5 text-center">{item.quantity || 1}</td>
                      <td className="p-2.5 text-right font-medium">
                        {typeof item.cost === 'number' && item.cost > 0
                          ? `$${item.cost.toFixed(2)}`
                          : '-'}
                      </td>
                      <td className="p-2.5 truncate max-w-xs">{item.notes || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
