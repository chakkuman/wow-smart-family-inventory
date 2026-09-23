import React, { useState, useEffect, useMemo } from 'react';
import {
  InventoryItem,
  FamilyMember,
  subscribeToInventory,
  subscribeToFamilyMembers,
  testConnection,
  saveInventoryItem,
  saveFamilyMember,
} from './lib/firebase.ts';
import { INITIAL_SEED_ITEMS } from './lib/seedData.ts';
import { OWNER_PRESETS } from './lib/constants.ts';
import { Navbar } from './components/Navbar.tsx';
import { SmartSearchBar } from './components/SmartSearchBar.tsx';
import { OwnerOverview } from './components/OwnerOverview.tsx';
import { FolderNavigation, FolderMode } from './components/FolderNavigation.tsx';
import { ItemCard } from './components/ItemCard.tsx';
import { ItemCaptureModal } from './components/ItemCaptureModal.tsx';
import { ItemDetailModal } from './components/ItemDetailModal.tsx';
import { ExportModal } from './components/ExportModal.tsx';
import { MultiDeviceSyncModal } from './components/MultiDeviceSyncModal.tsx';
import { ManageFamilyModal } from './components/ManageFamilyModal.tsx';
import {
  Camera,
  Boxes,
  Plus,
  Sparkles,
  Users,
  FileSpreadsheet,
  Layers,
  Search,
} from 'lucide-react';
import { speakText } from './lib/constants.ts';

export default function App() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [members, setMembers] = useState<FamilyMember[]>(OWNER_PRESETS as FamilyMember[]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOwner, setSelectedOwner] = useState<string | null>(null);
  const [folderMode, setFolderMode] = useState<FolderMode>('category');
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);

  // Accessibility
  const [grandparentMode, setGrandparentMode] = useState<boolean>(() => {
    return localStorage.getItem('who-owns-what-grandparent-mode') === 'true';
  });

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [isManageFamilyOpen, setIsManageFamilyOpen] = useState(false);
  const [selectedItemForDetails, setSelectedItemForDetails] = useState<InventoryItem | null>(null);

  // Subscribe to real-time Firestore updates for items and family members
  useEffect(() => {
    testConnection();

    // 1. Subscribe to items
    const unsubItems = subscribeToInventory(
      (syncedItems) => {
        if (syncedItems.length === 0) {
          INITIAL_SEED_ITEMS.forEach((seedItem) => {
            saveInventoryItem(seedItem).catch(console.error);
          });
          setItems(INITIAL_SEED_ITEMS);
        } else {
          setItems(syncedItems);
        }
        setIsLoading(false);
      },
      (err) => {
        console.warn('Real-time sync subscription error, using local state:', err);
        setItems(INITIAL_SEED_ITEMS);
        setIsLoading(false);
      }
    );

    // 2. Subscribe to family members
    const unsubMembers = subscribeToFamilyMembers(
      (syncedMembers) => {
        if (syncedMembers.length === 0) {
          // Initialize default presets in Firestore
          (OWNER_PRESETS as FamilyMember[]).forEach((p) => {
            saveFamilyMember(p).catch(console.error);
          });
          setMembers(OWNER_PRESETS as FamilyMember[]);
        } else {
          // Sort with preset order or by name
          setMembers(syncedMembers);
        }
      },
      (err) => {
        console.warn('Family members subscription error, using presets:', err);
        setMembers(OWNER_PRESETS as FamilyMember[]);
      }
    );

    return () => {
      if (unsubItems) unsubItems();
      if (unsubMembers) unsubMembers();
    };
  }, []);

  const handleToggleGrandparentMode = () => {
    const nextVal = !grandparentMode;
    setGrandparentMode(nextVal);
    localStorage.setItem('who-owns-what-grandparent-mode', String(nextVal));
    if (nextVal) {
      speakText('Large text mode activated for easy reading and navigation.');
    }
  };

  // Filtered Items computation
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      // 1. Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = item.name.toLowerCase().includes(q);
        const matchesOwner = item.owner.toLowerCase().includes(q);
        const matchesLocation = item.location.toLowerCase().includes(q);
        const matchesCategory = item.category.toLowerCase().includes(q);
        const matchesTags = (item.tags || '').toLowerCase().includes(q);
        const matchesNotes = (item.notes || '').toLowerCase().includes(q);

        if (
          !matchesName &&
          !matchesOwner &&
          !matchesLocation &&
          !matchesCategory &&
          !matchesTags &&
          !matchesNotes
        ) {
          return false;
        }
      }

      // 2. Owner filter
      if (selectedOwner) {
        const itemOwner = item.owner.toLowerCase();
        const filterOwner = selectedOwner.toLowerCase();
        if (itemOwner !== filterOwner && !itemOwner.includes(filterOwner)) {
          return false;
        }
      }

      // 3. Folder filter (by category, location, or tag)
      if (selectedFolder) {
        if (folderMode === 'category') {
          if (item.category.toLowerCase() !== selectedFolder.toLowerCase()) return false;
        } else if (folderMode === 'location') {
          if (item.location.toLowerCase() !== selectedFolder.toLowerCase()) return false;
        } else if (folderMode === 'tags') {
          const itemTags = (item.tags || '')
            .split(',')
            .map((t) => t.trim().toLowerCase());
          if (!itemTags.includes(selectedFolder.toLowerCase())) return false;
        }
      }

      return true;
    });
  }, [items, searchQuery, selectedOwner, selectedFolder, folderMode]);

  const totalQuantity = useMemo(() => {
    return items.reduce((acc, i) => acc + (i.quantity || 1), 0);
  }, [items]);

  const filteredQuantity = useMemo(() => {
    return filteredItems.reduce((acc, i) => acc + (i.quantity || 1), 0);
  }, [filteredItems]);

  return (
    <div className={`min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-all pb-24 sm:pb-12 ${grandparentMode ? 'text-lg' : 'text-sm sm:text-base'}`}>
      {/* Top Navigation */}
      <Navbar
        onOpenAddModal={() => setIsAddModalOpen(true)}
        onOpenExportModal={() => setIsExportModalOpen(true)}
        onOpenSyncModal={() => setIsSyncModalOpen(true)}
        onOpenManageFamily={() => setIsManageFamilyOpen(true)}
        grandparentMode={grandparentMode}
        onToggleGrandparentMode={handleToggleGrandparentMode}
        totalItemsCount={items.length}
        totalQuantity={totalQuantity}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 sm:space-y-8">
        {/* Search & Duplicate Check Section */}
        <SmartSearchBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          items={items}
          matchingCount={filteredItems.length}
          totalQuantity={filteredQuantity}
          grandparentMode={grandparentMode}
        />

        {/* Who Owns What (Family Member Horizontal Bar with Edit Button) */}
        <OwnerOverview
          items={items}
          members={members}
          selectedOwner={selectedOwner}
          onSelectOwner={setSelectedOwner}
          onOpenManageFamily={() => setIsManageFamilyOpen(true)}
          grandparentMode={grandparentMode}
        />

        {/* Folder Organization (Category / Home Location / Tags) */}
        <FolderNavigation
          items={items}
          folderMode={folderMode}
          onFolderModeChange={setFolderMode}
          selectedFolder={selectedFolder}
          onSelectFolder={setSelectedFolder}
          grandparentMode={grandparentMode}
        />

        {/* Active Filter Indicators */}
        {(selectedOwner || selectedFolder || searchQuery) && (
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/80">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-indigo-900 dark:text-indigo-200 font-semibold">
              <span>Filtering by:</span>
              {selectedOwner && (
                <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold">
                  Owner: {selectedOwner}
                </span>
              )}
              {selectedFolder && (
                <span className="px-2.5 py-1 rounded-lg bg-purple-600 text-white font-bold">
                  Folder: {selectedFolder}
                </span>
              )}
              {searchQuery && (
                <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-white font-bold">
                  "{searchQuery}"
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedOwner(null);
                setSelectedFolder(null);
                setSearchQuery('');
              }}
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Clear all filters
            </button>
          </div>
        )}

        {/* Items Grid View */}
        {filteredItems.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {filteredItems.map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                members={members}
                onClick={() => setSelectedItemForDetails(item)}
                grandparentMode={grandparentMode}
              />
            ))}
          </div>
        ) : (
          <div className="p-8 sm:p-12 rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 text-center space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 mx-auto flex items-center justify-center">
              <Search className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-slate-800 dark:text-slate-100 text-lg">
                No matching family items found
              </h4>
              <p className="text-slate-500 text-xs sm:text-sm max-w-md mx-auto">
                Try searching for a different item name, check all owners, or take a quick photo of
                an item to add it!
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-700 transition"
            >
              Take Photo to Add Item
            </button>
          </div>
        )}
      </main>

      {/* Mobile Floating Action Bottom Bar */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 p-3 flex items-center justify-around">
        <button
          type="button"
          onClick={() => {
            setSelectedOwner(null);
            setSelectedFolder(null);
            setSearchQuery('');
          }}
          className="flex flex-col items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-indigo-600 text-xs font-semibold"
        >
          <Boxes className="w-5 h-5" />
          <span>Home</span>
        </button>

        {/* Primary Scan Button */}
        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="relative -top-5 w-14 h-14 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-xl shadow-indigo-600/40 border-4 border-slate-50 dark:border-slate-950 active:scale-95 transition"
        >
          <Camera className="w-6 h-6 animate-pulse" />
        </button>

        <button
          type="button"
          onClick={() => setIsManageFamilyOpen(true)}
          className="flex flex-col items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-indigo-600 text-xs font-semibold"
        >
          <Users className="w-5 h-5" />
          <span>Family</span>
        </button>

        <button
          type="button"
          onClick={() => setIsExportModalOpen(true)}
          className="flex flex-col items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-emerald-600 text-xs font-semibold"
        >
          <FileSpreadsheet className="w-5 h-5" />
          <span>Export</span>
        </button>
      </div>

      {/* Modals */}
      <ItemCaptureModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        existingItems={items}
        members={members}
        grandparentMode={grandparentMode}
      />

      <ItemDetailModal
        item={selectedItemForDetails}
        members={members}
        onClose={() => setSelectedItemForDetails(null)}
        grandparentMode={grandparentMode}
      />

      <ManageFamilyModal
        isOpen={isManageFamilyOpen}
        onClose={() => setIsManageFamilyOpen(false)}
        members={members}
        items={items}
        grandparentMode={grandparentMode}
      />

      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        items={items}
      />

      <MultiDeviceSyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        itemsCount={items.length}
      />
    </div>
  );
}
