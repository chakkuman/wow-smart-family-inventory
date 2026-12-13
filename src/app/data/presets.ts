import {
  CategoryPreset,
  FamilyMember,
  Household,
  InventoryItem,
  UserProfile,
} from '../models/inventory.models';

export const DEFAULT_HOUSEHOLD: Household = {
  id: 'default-home',
  name: 'Primary Home',
  accessCode: 'family-home',
  icon: '🏡',
  createdAt: new Date().toISOString(),
};

export const DEFAULT_PROFILE: UserProfile = {
  id: 'device-user',
  displayName: 'Parent 1',
  role: 'parent',
  avatar: '👩',
  activeHomeId: 'default-home',
  joinedHomeIds: ['default-home'],
};

export const OWNER_PRESETS: FamilyMember[] = [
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

export const COMMON_LOCATIONS: string[] = [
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

export const INITIAL_SEED_ITEMS: InventoryItem[] = [
  {
    id: 'seed-1',
    name: 'LEGO City Fire Rescue Station',
    owner: 'Leo (Kid 1)',
    category: 'Toys & Games',
    location: 'Kid 1 Bedroom - Closet Toy Bin',
    cost: 59.99,
    quantity: 1,
    tags: 'building, lego, plastic, red',
    notes: 'Bought for 8th birthday. Keep small pieces inside the blue bin.',
    imageUrl: 'https://images.unsplash.com/photo-1585366119957-e9730b6d0f60?w=600&auto=format&fit=crop&q=80',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
  },
  {
    id: 'seed-2',
    name: 'Insulated Hydro Stainless Tumbler 32oz',
    owner: 'Dad (Parent 1)',
    category: 'Kitchen & Dining',
    location: 'Kitchen - Island Drawer 3',
    cost: 34.5,
    quantity: 1,
    tags: 'drinkware, hydro, insulated, blue',
    notes: 'Blue steel finish, sports straw cap.',
    imageUrl: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600&auto=format&fit=crop&q=80',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 4).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 4).toISOString(),
  },
  {
    id: 'seed-3',
    name: 'Insulated Sports Water Bottle 24oz',
    owner: 'Leo (Kid 1)',
    category: 'Kitchen & Dining',
    location: 'Kitchen - Upper Pantry Shelf',
    cost: 19.99,
    quantity: 1,
    tags: 'drinkware, school, water-bottle, green',
    notes: 'Has Leo soccer sticker on the side.',
    imageUrl: 'https://images.unsplash.com/photo-1523362628745-0c100150b504?w=600&auto=format&fit=crop&q=80',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
  },
  {
    id: 'seed-4',
    name: 'Catan Family Board Game & Expansions',
    owner: 'Common / Shared (Everyone)',
    category: 'Toys & Games',
    location: 'Living Room - Bookshelf',
    cost: 44.0,
    quantity: 1,
    tags: 'board-game, family-night, cards, wood',
    notes: 'All wooden settlement pieces accounted for in the zip bag.',
    imageUrl: 'https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?w=600&auto=format&fit=crop&q=80',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(),
  },
  {
    id: 'seed-5',
    name: 'Cordless Brushless Power Drill & Bit Set',
    owner: 'Dad (Parent 1)',
    category: 'Tools & Hardware',
    location: 'Garage - Tool Workbench',
    cost: 129.0,
    quantity: 1,
    tags: 'power-tool, rechargeable, 20v, hardware',
    notes: '2 rechargeable battery packs and charger kept in the hard case.',
    imageUrl: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=600&auto=format&fit=crop&q=80',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
  },
  {
    id: 'seed-6',
    name: 'Watercolor Art Studio & Sketch Book',
    owner: 'Maya (Kid 2)',
    category: 'Books & Stationery',
    location: 'Kid 2 Bedroom - White Wardrobe',
    cost: 24.99,
    quantity: 1,
    tags: 'art, paints, craft, school',
    notes: '36 color pan set with fine tip brushes.',
    imageUrl: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=600&auto=format&fit=crop&q=80',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 1).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 1).toISOString(),
  },
  {
    id: 'seed-7',
    name: 'Prescription Reading Glasses with Amber Case',
    owner: 'Grandma & Grandpa',
    category: 'Personal & Valuables',
    location: 'Living Room - TV Media Console',
    cost: 45.0,
    quantity: 1,
    tags: 'vision, reading, grandparents, glasses',
    notes: '+2.0 magnification, anti-glare lenses.',
    imageUrl: 'https://images.unsplash.com/photo-1574258495973-f010dfbb5371?w=600&auto=format&fit=crop&q=80',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export function getOwnerDetails(ownerName: string, customMembers?: FamilyMember[]): FamilyMember {
  const list = customMembers && customMembers.length > 0 ? customMembers : OWNER_PRESETS;
  const normalized = (ownerName || '').toLowerCase();
  const match = list.find(
    (o) =>
      o.name.toLowerCase() === normalized ||
      o.shortLabel.toLowerCase() === normalized ||
      normalized.includes(o.shortLabel.toLowerCase())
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
  const normalized = (categoryName || '').toLowerCase();
  const match = CATEGORY_PRESETS.find(
    (c) =>
      c.name.toLowerCase() === normalized ||
      normalized.includes(c.name.toLowerCase())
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

export function exportToCSV(items: InventoryItem[], filename = 'who-owns-what-inventory.csv'): void {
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

  const escapeCSV = (val: unknown): string => {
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

export function copyForGoogleSheets(items: InventoryItem[]): Promise<boolean> {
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

export function speakText(text: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.95;
  utterance.pitch = 1.0;
  window.speechSynthesis.speak(utterance);
}
