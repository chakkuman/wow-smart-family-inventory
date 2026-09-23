import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  doc,
  getDocFromServer,
  collection,
  onSnapshot,
  setDoc,
  deleteDoc,
  updateDoc,
  query,
  orderBy,
  Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase App
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Initialize Firestore with configured database ID
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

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
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Test initial connection as required by skill guidelines
export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase client is offline or network is disconnected.');
    }
    // Connection test is non-blocking for offline-first operation
    return false;
  }
}

export interface InventoryItem {
  id: string;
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
  name: string;
  shortLabel: string;
  role: 'kid' | 'parent' | 'grandparent' | 'common';
  avatar: string;
  badgeBg: string;
  badgeText: string;
  accentBorder: string;
}

const ITEMS_COLLECTION = 'items';
const MEMBERS_COLLECTION = 'members';

// Subscribe to real-time updates for family members
export function subscribeToFamilyMembers(
  onUpdate: (members: FamilyMember[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  try {
    const q = query(collection(db, MEMBERS_COLLECTION));
    return onSnapshot(
      q,
      (snapshot) => {
        const members: FamilyMember[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          members.push({
            id: docSnap.id,
            name: data.name || 'Member',
            shortLabel: data.shortLabel || data.name || 'Member',
            role: data.role || 'kid',
            avatar: data.avatar || '👤',
            badgeBg: data.badgeBg || 'bg-slate-100 dark:bg-slate-800',
            badgeText: data.badgeText || 'text-slate-800 dark:text-slate-200',
            accentBorder: data.accentBorder || 'border-slate-300',
          });
        });
        onUpdate(members);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, MEMBERS_COLLECTION);
        onError?.(error);
      }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, MEMBERS_COLLECTION);
    return () => {};
  }
}

// Save or update a family member in Firestore
export async function saveFamilyMember(member: FamilyMember): Promise<void> {
  const docRef = doc(db, MEMBERS_COLLECTION, member.id);
  const payload = {
    name: member.name.trim().slice(0, 100),
    shortLabel: member.shortLabel.trim().slice(0, 50),
    role: member.role || 'kid',
    avatar: member.avatar || '👤',
    badgeBg: member.badgeBg || 'bg-slate-100 dark:bg-slate-800',
    badgeText: member.badgeText || 'text-slate-800 dark:text-slate-200',
    accentBorder: member.accentBorder || 'border-slate-300',
  };

  try {
    await setDoc(docRef, payload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${MEMBERS_COLLECTION}/${member.id}`);
  }
}

// Rename owner across existing items if name was edited
export async function updateOwnerNameInAllItems(oldName: string, newName: string, items: InventoryItem[]): Promise<void> {
  if (!oldName || !newName || oldName === newName) return;
  const itemsToUpdate = items.filter(
    (i) => i.owner.toLowerCase() === oldName.toLowerCase()
  );

  for (const item of itemsToUpdate) {
    await saveInventoryItem({
      ...item,
      owner: newName,
    });
  }
}

// Subscribe to real-time updates for all household items
export function subscribeToInventory(
  onUpdate: (items: InventoryItem[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  try {
    const q = query(collection(db, ITEMS_COLLECTION));
    return onSnapshot(
      q,
      (snapshot) => {
        const items: InventoryItem[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          items.push({
            id: docSnap.id,
            name: data.name || 'Unnamed Item',
            owner: data.owner || 'Common / Shared',
            category: data.category || 'General / Other',
            location: data.location || 'Home',
            cost: typeof data.cost === 'number' ? data.cost : 0,
            quantity: typeof data.quantity === 'number' ? data.quantity : 1,
            notes: data.notes || '',
            tags: data.tags || '',
            imageUrl: data.imageUrl || '',
            createdAt: data.createdAt || new Date().toISOString(),
            updatedAt: data.updatedAt || new Date().toISOString(),
          });
        });

        // Sort by updatedAt descending
        items.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
        onUpdate(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, ITEMS_COLLECTION);
        onError?.(error);
      }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ITEMS_COLLECTION);
  }
}

// Save or add an inventory item to Firestore
export async function saveInventoryItem(item: InventoryItem): Promise<void> {
  const itemDocRef = doc(db, ITEMS_COLLECTION, item.id);
  const payload = {
    name: item.name.trim().slice(0, 200),
    owner: item.owner.trim().slice(0, 100),
    category: item.category.trim().slice(0, 100),
    location: item.location.trim().slice(0, 200),
    cost: typeof item.cost === 'number' ? item.cost : 0,
    quantity: typeof item.quantity === 'number' && item.quantity > 0 ? item.quantity : 1,
    notes: (item.notes || '').slice(0, 1000),
    tags: (item.tags || '').slice(0, 500),
    imageUrl: item.imageUrl || '',
    createdAt: item.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  try {
    await setDoc(itemDocRef, payload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${ITEMS_COLLECTION}/${item.id}`);
  }
}

// Delete item from Firestore
export async function deleteInventoryItem(id: string): Promise<void> {
  const itemDocRef = doc(db, ITEMS_COLLECTION, id);
  try {
    await deleteDoc(itemDocRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${ITEMS_COLLECTION}/${id}`);
  }
}
