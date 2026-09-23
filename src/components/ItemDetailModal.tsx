import React, { useState } from 'react';
import {
  X,
  MapPin,
  DollarSign,
  User,
  Folder,
  Tag,
  Volume2,
  Trash2,
  Edit2,
  Check,
  Calendar,
  Layers,
} from 'lucide-react';
import { InventoryItem, saveInventoryItem, deleteInventoryItem, FamilyMember } from '../lib/firebase.ts';
import {
  getOwnerDetails,
  getCategoryDetails,
  OWNER_PRESETS,
  CATEGORY_PRESETS,
  COMMON_LOCATIONS,
  speakText,
} from '../lib/constants.ts';

interface ItemDetailModalProps {
  item: InventoryItem | null;
  members?: FamilyMember[];
  onClose: () => void;
  grandparentMode: boolean;
}

export const ItemDetailModal: React.FC<ItemDetailModalProps> = ({
  item,
  members = OWNER_PRESETS,
  onClose,
  grandparentMode,
}) => {
  if (!item) return null;

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(item.name);
  const [owner, setOwner] = useState(item.owner);
  const [category, setCategory] = useState(item.category);
  const [location, setLocation] = useState(item.location);
  const [cost, setCost] = useState(item.cost ? String(item.cost) : '');
  const [quantity, setQuantity] = useState(item.quantity || 1);
  const [notes, setNotes] = useState(item.notes || '');
  const [tags, setTags] = useState(item.tags || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const ownerDetails = getOwnerDetails(item.owner, members as any);
  const categoryDetails = getCategoryDetails(item.category);

  const handleSpeak = () => {
    const costText = item.cost ? `valued at ${item.cost} dollars` : '';
    const textToSpeak = `${item.name}. Owned by ${ownerDetails.name}. Stored in ${item.location}. Quantity: ${item.quantity || 1}. ${item.notes ? `Notes: ${item.notes}` : ''} ${costText}`;
    speakText(textToSpeak);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const updatedItem: InventoryItem = {
        ...item,
        name: name.trim(),
        owner: owner.trim(),
        category: category.trim(),
        location: location.trim(),
        cost: cost ? parseFloat(cost) : 0,
        quantity: quantity > 0 ? quantity : 1,
        notes: notes.trim(),
        tags: tags.trim(),
        updatedAt: new Date().toISOString(),
      };
      await saveInventoryItem(updatedItem);
      setIsEditing(false);
    } catch (err) {
      console.error('Failed to update item:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Are you sure you want to remove "${item.name}" from the family inventory?`)) {
      return;
    }
    setIsDeleting(true);
    try {
      await deleteInventoryItem(item.id);
      onClose();
    } catch (err) {
      console.error('Failed to delete item:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto animate-fadeIn">
      <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
        {/* Header Photo or Placeholder */}
        <div className="relative w-full h-56 sm:h-64 bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center">
          {item.imageUrl ? (
            <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-400 gap-2">
              <span className="text-6xl">{categoryDetails.icon}</span>
              <span className="font-semibold text-sm">{categoryDetails.name}</span>
            </div>
          )}

          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-black/50 text-white hover:bg-black/70 backdrop-blur-md transition"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Audio Speak button */}
          <button
            type="button"
            onClick={handleSpeak}
            className="absolute bottom-4 right-4 p-3 rounded-full bg-white dark:bg-slate-900 text-indigo-600 shadow-xl hover:scale-105 active:scale-95 transition"
            title="Read out loud"
          >
            <Volume2 className="w-5 h-5" />
          </button>

          {/* Owner Badge */}
          <div className="absolute bottom-4 left-4 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 dark:bg-slate-900/95 shadow-md backdrop-blur-sm border border-slate-200 dark:border-slate-700">
            <span className="text-lg">{ownerDetails.avatar}</span>
            <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
              {ownerDetails.name}
            </span>
          </div>
        </div>

        {/* Content Details */}
        <div className="p-5 sm:p-6 space-y-4 max-h-[60vh] overflow-y-auto">
          {!isEditing ? (
            <>
              {/* Name & Cost */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-1">
                    <span>{categoryDetails.icon}</span>
                    <span>{item.category}</span>
                  </span>
                  <h3
                    className={`font-black text-slate-900 dark:text-white leading-tight ${
                      grandparentMode ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
                    }`}
                  >
                    {item.name}
                  </h3>
                </div>

                {typeof item.cost === 'number' && item.cost > 0 && (
                  <div className="text-right shrink-0">
                    <span className="text-xs text-slate-400 font-medium block">Est. Cost</span>
                    <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                      ${item.cost.toFixed(2)}
                    </span>
                  </div>
                )}
              </div>

              {/* Exact Storage Spot in Home */}
              <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 flex items-start gap-2.5">
                <MapPin className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-rose-800 dark:text-rose-300 block">
                    Exact Home Storage Spot
                  </span>
                  <span className={`font-bold text-rose-950 dark:text-rose-100 ${grandparentMode ? 'text-lg sm:text-xl' : 'text-sm sm:text-base'}`}>
                    {item.location}
                  </span>
                </div>
              </div>

              {/* Quantity & Date */}
              <div className="grid grid-cols-2 gap-3 text-xs sm:text-sm">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
                  <span className="text-slate-400 text-xs block">Quantity in House</span>
                  <span className="font-bold text-slate-900 dark:text-white text-base">
                    {item.quantity || 1} pcs
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
                  <span className="text-slate-400 text-xs block">Registered Date</span>
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Recent'}
                  </span>
                </div>
              </div>

              {/* Tags */}
              {item.tags && (
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                    Category Tags
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {item.tags
                      .split(',')
                      .map((t) => t.trim())
                      .filter(Boolean)
                      .map((tag, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                        >
                          #{tag}
                        </span>
                      ))}
                  </div>
                </div>
              )}

              {/* Notes */}
              {item.notes && (
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Family Notes
                  </span>
                  <p className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 text-sm whitespace-pre-wrap">
                    {item.notes}
                  </p>
                </div>
              )}
            </>
          ) : (
            /* Edit Mode Form */
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Item Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Owner
                </label>
                <select
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm font-semibold"
                >
                  {members.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.avatar} {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Home Storage Spot (Room / Drawer)
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm font-semibold mb-1"
                />
                <div className="flex flex-wrap gap-1 text-xs">
                  {COMMON_LOCATIONS.slice(0, 4).map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => setLocation(loc)}
                      className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px]"
                    >
                      {loc}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm"
                  >
                    {CATEGORY_PRESETS.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.icon} {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Cost ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={cost}
                    onChange={(e) => setCost(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm"
                />
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            {!isEditing ? (
              <>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="px-3.5 py-2 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Remove Item</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition"
                  >
                    <Edit2 className="w-4 h-4" />
                    <span>Edit Location / Details</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold transition"
                  >
                    Done
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-end gap-2 w-full">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 text-xs sm:text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={isSaving}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-md"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
