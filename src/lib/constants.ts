export interface OwnerPreset {
  id: string;
  name: string;
  shortLabel: string;
  role: 'kid' | 'parent' | 'grandparent' | 'common';
  avatar: string;
  badgeBg: string;
  badgeText: string;
  accentBorder: string;
}

export const OWNER_PRESETS: OwnerPreset[] = [
  {
    id: 'kid-1',
    name: 'Leo (Kid 1)',
    shortLabel: 'Kid 1',
    role: 'kid',
    avatar: '👦',
    badgeBg: 'bg-blue-100 dark:bg-blue-950/60',
    badgeText: 'text-blue-800 dark:text-blue-200',
    accentBorder: 'border-blue-400',
  },
  {
    id: 'kid-2',
    name: 'Maya (Kid 2)',
    shortLabel: 'Kid 2',
    role: 'kid',
    avatar: '👧',
    badgeBg: 'bg-amber-100 dark:bg-amber-950/60',
    badgeText: 'text-amber-800 dark:text-amber-200',
    accentBorder: 'border-amber-400',
  },
  {
    id: 'parent-1',
    name: 'Dad (Parent 1)',
    shortLabel: 'Parent 1',
    role: 'parent',
    avatar: '👨',
    badgeBg: 'bg-indigo-100 dark:bg-indigo-950/60',
    badgeText: 'text-indigo-800 dark:text-indigo-200',
    accentBorder: 'border-indigo-400',
  },
  {
    id: 'parent-2',
    name: 'Mom (Parent 2)',
    shortLabel: 'Parent 2',
    role: 'parent',
    avatar: '👩',
    badgeBg: 'bg-rose-100 dark:bg-rose-950/60',
    badgeText: 'text-rose-800 dark:text-rose-200',
    accentBorder: 'border-rose-400',
  },
  {
    id: 'grandparents',
    name: 'Grandma & Grandpa',
    shortLabel: 'Grandparents',
    role: 'grandparent',
    avatar: '👵👴',
    badgeBg: 'bg-emerald-100 dark:bg-emerald-950/60',
    badgeText: 'text-emerald-800 dark:text-emerald-200',
    accentBorder: 'border-emerald-400',
  },
  {
    id: 'common',
    name: 'Common / Shared (Everyone)',
    shortLabel: 'Common / Shared',
    role: 'common',
    avatar: '🏠',
    badgeBg: 'bg-purple-100 dark:bg-purple-950/60',
    badgeText: 'text-purple-800 dark:text-purple-200',
    accentBorder: 'border-purple-400',
  },
];

export interface CategoryPreset {
  id: string;
  name: string;
  icon: string;
  color: string;
  description: string;
}

export const CATEGORY_PRESETS: CategoryPreset[] = [
  { id: 'toys', name: 'Toys & Games', icon: '🎮', color: 'from-orange-500 to-amber-500', description: 'Action figures, board games, legos' },
  { id: 'electronics', name: 'Electronics & Gadgets', icon: '💻', color: 'from-blue-500 to-cyan-500', description: 'Tablets, chargers, remotes, headphones' },
  { id: 'clothing', name: 'Clothing & Shoes', icon: '👕', color: 'from-teal-500 to-emerald-500', description: 'Jackets, sneakers, hats, backpacks' },
  { id: 'kitchen', name: 'Kitchen & Dining', icon: '🍳', color: 'from-rose-500 to-red-500', description: 'Tumblers, lunchboxes, small appliances' },
  { id: 'books', name: 'Books & Stationery', icon: '📚', color: 'from-indigo-500 to-purple-500', description: 'School textbooks, coloring books, pens' },
  { id: 'tools', name: 'Tools & Hardware', icon: '🔧', color: 'from-slate-600 to-zinc-700', description: 'Screwdrivers, tape measures, batteries' },
  { id: 'medicine', name: 'Medicine & Health', icon: '🩹', color: 'from-red-500 to-pink-500', description: 'Thermometers, first aid, vitamins' },
  { id: 'sports', name: 'Sports & Outdoors', icon: '⚽', color: 'from-green-500 to-lime-600', description: 'Bicycle helmets, balls, rackets' },
  { id: 'valuables', name: 'Personal & Valuables', icon: '💼', color: 'from-amber-600 to-yellow-600', description: 'Passports, keys, sunglasses, watches' },
  { id: 'decor', name: 'Home & Decor', icon: '🛋️', color: 'from-sky-500 to-indigo-600', description: 'Cushions, lamps, holiday decorations' },
  { id: 'other', name: 'General / Other', icon: '📦', color: 'from-gray-500 to-slate-600', description: 'Miscellaneous household items' },
];

export const COMMON_LOCATIONS = [
  'Living Room - TV Media Console',
  'Living Room - Bookshelf',
  'Kid 1 Bedroom - Closet Toy Bin',
  'Kid 1 Bedroom - Study Desk',
  'Kid 2 Bedroom - White Wardrobe',
  'Master Bedroom - Nightstand Drawer',
  'Kitchen - Upper Pantry Shelf',
  'Kitchen - Island Drawer 3',
  'Hallway - Linen & Coat Closet',
  'Garage - Tool Workbench',
  'Garage - Storage Bin A',
  'Home Office - Filing Cabinet',
  'Basement - Winter Gear Box',
  'Attic - Holiday Box',
];

export function getOwnerDetails(ownerName: string, customMembers?: OwnerPreset[]): OwnerPreset {
  const list = (customMembers && customMembers.length > 0) ? customMembers : OWNER_PRESETS;
  const match = list.find(
    (o) =>
      o.name.toLowerCase() === ownerName.toLowerCase() ||
      o.shortLabel.toLowerCase() === ownerName.toLowerCase() ||
      ownerName.toLowerCase().includes(o.shortLabel.toLowerCase())
  );
  if (match) return match;

  return {
    id: 'other',
    name: ownerName || 'Common / Shared',
    shortLabel: ownerName || 'Common',
    role: 'common',
    avatar: '🏷️',
    badgeBg: 'bg-slate-100 dark:bg-slate-800',
    badgeText: 'text-slate-800 dark:text-slate-200',
    accentBorder: 'border-slate-300',
  };
}

export function getCategoryDetails(categoryName: string): CategoryPreset {
  const match = CATEGORY_PRESETS.find(
    (c) =>
      c.name.toLowerCase() === categoryName.toLowerCase() ||
      categoryName.toLowerCase().includes(c.name.toLowerCase())
  );
  if (match) return match;

  return {
    id: 'other',
    name: categoryName || 'General / Other',
    icon: '📦',
    color: 'from-gray-500 to-slate-600',
    description: 'Household item',
  };
}

// Convert items list to CSV formatted for Google Sheets / Excel
export function exportToCSV(items: any[], filename = 'who-owns-what-inventory.csv') {
  const headers = [
    'Item Name',
    'Owner',
    'Category',
    'Home Storage Location',
    'Quantity',
    'Estimated Cost ($)',
    'Tags',
    'Notes',
    'Date Added',
  ];

  const escapeCSV = (val: any) => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = items.map((item) => [
    escapeCSV(item.name),
    escapeCSV(item.owner),
    escapeCSV(item.category),
    escapeCSV(item.location),
    escapeCSV(item.quantity || 1),
    escapeCSV(item.cost ? Number(item.cost).toFixed(2) : '0.00'),
    escapeCSV(item.tags || ''),
    escapeCSV(item.notes || ''),
    escapeCSV(item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ''),
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Format items for clipboard copy (tab-delimited for instant paste into Google Sheets)
export function copyForGoogleSheets(items: any[]): Promise<boolean> {
  const headers = ['Item Name', 'Owner', 'Category', 'Home Storage Location', 'Quantity', 'Cost ($)', 'Tags', 'Notes'];
  const rows = items.map((item) => [
    item.name || '',
    item.owner || '',
    item.category || '',
    item.location || '',
    item.quantity || 1,
    item.cost ? Number(item.cost).toFixed(2) : 0,
    item.tags || '',
    item.notes || '',
  ]);

  const tsvContent = [headers.join('\t'), ...rows.map((r) => r.join('\t'))].join('\n');
  return navigator.clipboard.writeText(tsvContent).then(() => true).catch(() => false);
}

// Friendly speech synthesis for Accessibility (grandparents & kids)
export function speakText(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.95; // slightly slower for high clarity
  utterance.pitch = 1.0;
  window.speechSynthesis.speak(utterance);
}
