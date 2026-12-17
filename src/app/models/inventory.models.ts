export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export interface Household {
  id: string;
  name: string;
  accessCode: string;
  ownerEmail?: string;
  icon?: string;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  displayName: string;
  role: 'kid' | 'parent' | 'grandparent' | 'member';
  avatar: string;
  activeHomeId: string;
  joinedHomeIds: string[];
}

export interface InventoryItem {
  id: string;
  homeId?: string;
  name: string;
  owner: string;
  category: string;
  location: string;
  cost?: number;
  quantity?: number;
  notes?: string;
  tags?: string;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FamilyMember {
  id: string;
  homeId?: string;
  name: string;
  shortLabel: string;
  role: 'kid' | 'parent' | 'grandparent' | 'common';
  avatar: string;
  badgeBg: string;
  badgeText: string;
  accentBorder: string;
}

export interface CategoryPreset {
  id: string;
  name: string;
  icon: string;
  color: string;
  description: string;
}

export type FolderMode = 'category' | 'location' | 'tags';

export interface AiSearchAnswer {
  summary: string;
  totalCount: number;
  locations: string[];
  speechText: string;
}

export interface AiDuplicateAnalysis {
  alreadyExists: boolean;
  matchingItemNames: string[];
  existingCount: number;
  message: string;
}

export type AiItemSizeTier = 'large' | 'medium' | 'small';

export interface AiIdentifiedItem {
  name?: string;
  category?: string;
  suggestedCategory?: string;
  suggestedOwner?: string;
  suggestedLocation?: string;
  estimatedCost?: number;
  quantity?: number;
  tags?: string[];
  shortDescription?: string;
  priorityRank?: number;
  sizeTier?: AiItemSizeTier;
  box_2d?: number[];
  duplicateAnalysis?: AiDuplicateAnalysis;
}

export interface AiIdentifyData extends AiIdentifiedItem {
  items?: AiIdentifiedItem[];
  sceneSummary?: string;
  notice?: string;
  isAiFallback?: boolean;
}
