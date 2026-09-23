import React, { useState } from 'react';
import { FamilyMember, saveFamilyMember, updateOwnerNameInAllItems, InventoryItem } from '../lib/firebase.ts';
import { X, Check, Edit2, Users, Plus, Sparkles, Smile, ShieldAlert } from 'lucide-react';

interface ManageFamilyModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: FamilyMember[];
  items: InventoryItem[];
  grandparentMode: boolean;
}

const EMOJI_OPTIONS = ['👦', '👧', '👨', '👩', '👵👴', '👵', '👴', '🧒', '👶', '🧑', '🏠', '🐾', '🐱', '🐶'];

export const ManageFamilyModal: React.FC<ManageFamilyModalProps> = ({
  isOpen,
  onClose,
  members,
  items,
  grandparentMode,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editShortLabel, setEditShortLabel] = useState('');
  const [editAvatar, setEditAvatar] = useState('👤');
  const [isSaving, setIsSaving] = useState(false);
  const [renameItemsCountNotice, setRenameItemsCountNotice] = useState<string | null>(null);

  // New member inputs
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newName, setNewName] = useState('');
  const [newShortLabel, setNewShortLabel] = useState('');
  const [newAvatar, setNewAvatar] = useState('🧒');
  const [newRole, setNewRole] = useState<'kid' | 'parent' | 'grandparent' | 'common'>('kid');

  if (!isOpen) return null;

  const startEditing = (member: FamilyMember) => {
    setEditingId(member.id);
    setEditName(member.name);
    setEditShortLabel(member.shortLabel || member.name);
    setEditAvatar(member.avatar || '👤');
    setRenameItemsCountNotice(null);

    // Count how many existing items have this owner
    const existingCount = items.filter(
      (it) => it.owner.toLowerCase() === member.name.toLowerCase()
    ).length;
    if (existingCount > 0) {
      setRenameItemsCountNotice(
        `Note: ${existingCount} items are currently assigned to "${member.name}". Renaming will automatically update all ${existingCount} items!`
      );
    }
  };

  const handleSaveEdit = async (member: FamilyMember) => {
    if (!editName.trim()) return;
    setIsSaving(true);
    try {
      const oldName = member.name;
      const updated: FamilyMember = {
        ...member,
        name: editName.trim(),
        shortLabel: editShortLabel.trim() || editName.trim(),
        avatar: editAvatar,
      };

      await saveFamilyMember(updated);

      // If name changed, propagate to all items
      if (oldName.trim().toLowerCase() !== editName.trim().toLowerCase()) {
        await updateOwnerNameInAllItems(oldName.trim(), editName.trim(), items);
      }

      setEditingId(null);
      setRenameItemsCountNotice(null);
    } catch (err) {
      console.error('Failed to update family member:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddNewMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setIsSaving(true);

    const newId = `member-${Date.now()}`;
    const newMember: FamilyMember = {
      id: newId,
      name: newName.trim(),
      shortLabel: newShortLabel.trim() || newName.trim(),
      role: newRole,
      avatar: newAvatar,
      badgeBg:
        newRole === 'kid'
          ? 'bg-blue-100 dark:bg-blue-950/60'
          : newRole === 'parent'
          ? 'bg-indigo-100 dark:bg-indigo-950/60'
          : newRole === 'grandparent'
          ? 'bg-emerald-100 dark:bg-emerald-950/60'
          : 'bg-purple-100 dark:bg-purple-950/60',
      badgeText:
        newRole === 'kid'
          ? 'text-blue-800 dark:text-blue-200'
          : newRole === 'parent'
          ? 'text-indigo-800 dark:text-indigo-200'
          : newRole === 'grandparent'
          ? 'text-emerald-800 dark:text-emerald-200'
          : 'text-purple-800 dark:text-purple-200',
      accentBorder:
        newRole === 'kid'
          ? 'border-blue-400'
          : newRole === 'parent'
          ? 'border-indigo-400'
          : newRole === 'grandparent'
          ? 'border-emerald-400'
          : 'border-purple-400',
    };

    try {
      await saveFamilyMember(newMember);
      setNewName('');
      setNewShortLabel('');
      setIsAddingNew(false);
    } catch (err) {
      console.error('Failed to create new family member:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto animate-fadeIn">
      <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/20">
              <Users className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <h3 className={`font-bold text-slate-900 dark:text-white ${grandparentMode ? 'text-2xl' : 'text-lg sm:text-xl'}`}>
                Edit Family Members
              </h3>
              <p className="text-xs text-slate-500">
                Rename kids, parents, grandparents, or add new family members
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

        {/* Content list */}
        <div className="p-4 sm:p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          {renameItemsCountNotice && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
              <Sparkles className="w-4 h-4 shrink-0 text-amber-600" />
              <span>{renameItemsCountNotice}</span>
            </div>
          )}

          <div className="space-y-3">
            {members.map((member) => {
              const isCurrentEditing = editingId === member.id;
              const itemCount = items.filter(
                (it) => it.owner.toLowerCase() === member.name.toLowerCase()
              ).length;

              if (isCurrentEditing) {
                return (
                  <div
                    key={member.id}
                    className="p-4 rounded-2xl border-2 border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/30 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                        Editing {member.shortLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="text-xs text-slate-400 hover:text-slate-600"
                      >
                        Cancel
                      </button>
                    </div>

                    {/* Emoji avatar selection */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Avatar Icon
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {EMOJI_OPTIONS.map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => setEditAvatar(emoji)}
                            className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg transition ${
                              editAvatar === emoji
                                ? 'bg-indigo-600 text-white shadow-md'
                                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Full Display Name *
                        </label>
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          placeholder="e.g. Leo (Kid 1) or Sarah"
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm font-semibold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Short Nickname / Chip Name
                        </label>
                        <input
                          type="text"
                          value={editShortLabel}
                          onChange={(e) => setEditShortLabel(e.target.value)}
                          placeholder="e.g. Leo or Sarah"
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm font-semibold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={isSaving || !editName.trim()}
                        onClick={() => handleSaveEdit(member)}
                        className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md disabled:opacity-50 flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {isSaving ? 'Saving...' : 'Save & Sync'}
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={member.id}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3 hover:border-indigo-300 transition"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl sm:text-3xl p-1.5 rounded-xl bg-white dark:bg-slate-700 shadow-sm">
                      {member.avatar}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`font-bold text-slate-900 dark:text-white ${grandparentMode ? 'text-lg' : 'text-sm sm:text-base'}`}>
                          {member.name}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 capitalize">
                          {member.role}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {itemCount} items owned • Display label: "{member.shortLabel}"
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => startEditing(member)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 text-xs font-bold hover:bg-indigo-50 dark:hover:bg-indigo-950/50 shadow-sm"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Rename</span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Add New Member Section */}
          {!isAddingNew ? (
            <button
              type="button"
              onClick={() => setIsAddingNew(true)}
              className="w-full py-3 rounded-2xl border-2 border-dashed border-indigo-300 dark:border-indigo-800 hover:border-indigo-500 text-indigo-600 dark:text-indigo-400 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition"
            >
              <Plus className="w-4 h-4" />
              <span>Add Another Family Member / Pet / Roommate</span>
            </button>
          ) : (
            <form onSubmit={handleAddNewMember} className="p-4 rounded-2xl border-2 border-indigo-400 bg-white dark:bg-slate-800 shadow-lg space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Add New Family Member
                </h4>
                <button
                  type="button"
                  onClick={() => setIsAddingNew(false)}
                  className="text-xs text-slate-400 hover:text-slate-600"
                >
                  Cancel
                </button>
              </div>

              {/* Avatar options */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Choose Icon / Avatar
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {EMOJI_OPTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setNewAvatar(emoji)}
                      className={`w-8 h-8 rounded-xl flex items-center justify-center text-base transition ${
                        newAvatar === emoji
                          ? 'bg-indigo-600 text-white shadow'
                          : 'bg-slate-100 dark:bg-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Grandma Rose, Baby Noah, Buddy 🐕"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm font-medium focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Role Category
                  </label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm font-medium focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="kid">Kid / Child</option>
                    <option value="parent">Parent / Adult</option>
                    <option value="grandparent">Grandparent</option>
                    <option value="common">Common / Shared / Pet</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsAddingNew(false)}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving || !newName.trim()}
                  className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md disabled:opacity-50 flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {isSaving ? 'Adding...' : 'Add Member'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-md transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
