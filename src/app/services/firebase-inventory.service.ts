import { Injectable, PLATFORM_ID, DestroyRef, inject, signal, computed, effect } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  collection,
  onSnapshot,
  setDoc,
  deleteDoc,
  query,
  where,
  getDocs,
  limit,
  Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../../firebase-applet-config.json';
import {
  AiIdentifyData,
  FamilyMember,
  FirestoreErrorInfo,
  FolderMode,
  Household,
  InventoryItem,
  OperationType,
  UserProfile,
} from '../models/inventory.models';
import {
  DEFAULT_HOUSEHOLD,
  DEFAULT_PROFILE,
  INITIAL_SEED_ITEMS,
  OWNER_PRESETS,
  speakText,
} from '../data/presets';

const ITEMS_COLLECTION = 'items';
const MEMBERS_COLLECTION = 'members';
const HOUSEHOLDS_COLLECTION = 'households';
const USERS_COLLECTION = 'users';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
const auth = getAuth(app);

@Injectable({ providedIn: 'root' })
export class FirebaseInventoryService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  private unsubItems: Unsubscribe | null = null;
  private unsubMembers: Unsubscribe | null = null;

  // Core persistent state signals
  readonly households = signal<Household[]>(this.loadLocal('who-owns-what-households', [DEFAULT_HOUSEHOLD]));
  readonly activeHousehold = signal<Household>(this.loadLocal('who-owns-what-active-home', DEFAULT_HOUSEHOLD));
  readonly userProfile = signal<UserProfile>(this.loadLocal('who-owns-what-user-profile', DEFAULT_PROFILE));
  readonly grandparentMode = signal<boolean>(this.loadGrandparentMode());

  // Live synced Firestore state signals
  readonly items = signal<InventoryItem[]>([]);
  readonly members = signal<FamilyMember[]>(OWNER_PRESETS);
  readonly isLoading = signal<boolean>(true);

  // Filter & search signals
  readonly searchQuery = signal<string>('');
  readonly selectedOwner = signal<string | null>(null);
  readonly folderMode = signal<FolderMode>('category');
  readonly selectedFolder = signal<string | null>(null);

  // Computed signals
  readonly filteredItems = computed<InventoryItem[]>(() => {
    const allItems = this.items();
    const q = this.searchQuery().toLowerCase().trim();
    const ownerFilter = this.selectedOwner();
    const folderFilter = this.selectedFolder();
    const mode = this.folderMode();

    return allItems.filter((item) => {
      if (q) {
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

      if (ownerFilter) {
        const itemOwner = item.owner.toLowerCase();
        const fOwner = ownerFilter.toLowerCase();
        if (itemOwner !== fOwner && !itemOwner.includes(fOwner)) {
          return false;
        }
      }

      if (folderFilter) {
        if (mode === 'category') {
          if (item.category.toLowerCase() !== folderFilter.toLowerCase()) return false;
        } else if (mode === 'location') {
          if (item.location.toLowerCase() !== folderFilter.toLowerCase()) return false;
        } else if (mode === 'tags') {
          const itemTags = (item.tags || '')
            .split(',')
            .map((t) => t.trim().toLowerCase());
          if (!itemTags.includes(folderFilter.toLowerCase())) return false;
        }
      }

      return true;
    });
  });

  readonly totalQuantity = computed<number>(() =>
    this.items().reduce((acc, i) => acc + (i.quantity || 1), 0)
  );

  readonly filteredQuantity = computed<number>(() =>
    this.filteredItems().reduce((acc, i) => acc + (i.quantity || 1), 0)
  );

  readonly totalHouseCost = computed<number>(() =>
    this.items().reduce(
      (acc, i) => acc + (typeof i.cost === 'number' ? i.cost * (i.quantity || 1) : 0),
      0
    )
  );

  constructor() {
    if (this.isBrowser) {
      this.testConnection();
      this.saveHousehold(this.activeHousehold()).catch(console.error);
      this.saveUserProfile(this.userProfile()).catch(console.error);

      // Sync preferences to localStorage reactively
      effect(() => {
        localStorage.setItem('who-owns-what-households', JSON.stringify(this.households()));
      });

      effect(() => {
        localStorage.setItem('who-owns-what-active-home', JSON.stringify(this.activeHousehold()));
      });

      effect(() => {
        localStorage.setItem('who-owns-what-user-profile', JSON.stringify(this.userProfile()));
      });

      // Re-subscribe whenever activeHousehold id changes
      effect(() => {
        const homeId = this.activeHousehold().id;
        this.subscribeToHome(homeId);
      });

      this.destroyRef.onDestroy(() => {
        this.cleanupSubscriptions();
      });
    }
  }

  private loadLocal<T>(key: string, fallback: T): T {
    if (!this.isBrowser) return fallback;
    try {
      const saved = localStorage.getItem(key);
      return saved ? (JSON.parse(saved) as T) : fallback;
    } catch {
      return fallback;
    }
  }

  private loadGrandparentMode(): boolean {
    if (!this.isBrowser) return false;
    return localStorage.getItem('who-owns-what-grandparent-mode') === 'true';
  }

  private cleanupSubscriptions(): void {
    if (this.unsubItems) {
      this.unsubItems();
      this.unsubItems = null;
    }
    if (this.unsubMembers) {
      this.unsubMembers();
      this.unsubMembers = null;
    }
  }

  private handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
    const errInfo: FirestoreErrorInfo = {
      error: error instanceof Error ? error.message : String(error),
      authInfo: {
        userId: auth.currentUser?.uid,
        email: auth.currentUser?.email,
        emailVerified: auth.currentUser?.emailVerified,
        isAnonymous: auth.currentUser?.isAnonymous,
        tenantId: auth.currentUser?.tenantId,
        providerInfo:
          auth.currentUser?.providerData?.map((provider) => ({
            providerId: provider.providerId,
            email: provider.email,
          })) || [],
      },
      operationType,
      path,
    };
    console.error('Firestore Error: ', JSON.stringify(errInfo));
    throw new Error(JSON.stringify(errInfo));
  }

  async testConnection(): Promise<boolean> {
    if (!this.isBrowser) return false;
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
      return true;
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error('Please check your Firebase configuration.');
      }
      return false;
    }
  }

  private subscribeToHome(homeId: string): void {
    this.cleanupSubscriptions();
    this.isLoading.set(true);

    const itemsQuery = query(collection(db, ITEMS_COLLECTION), limit(250));
    this.unsubItems = onSnapshot(
      itemsQuery,
      (snapshot) => {
        const syncedItems: InventoryItem[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (!data['homeId'] || data['homeId'] === homeId || homeId === 'default-home') {
            syncedItems.push({
              id: docSnap.id,
              homeId: data['homeId'] || homeId,
              name: data['name'] || 'Unnamed Item',
              owner: data['owner'] || 'Common / Shared',
              category: data['category'] || 'General / Other',
              location: data['location'] || 'Home',
              cost: typeof data['cost'] === 'number' ? data['cost'] : 0,
              quantity: typeof data['quantity'] === 'number' ? data['quantity'] : 1,
              notes: data['notes'] || '',
              tags: data['tags'] || '',
              imageUrl: data['imageUrl'] || '',
              createdAt: data['createdAt'] || new Date().toISOString(),
              updatedAt: data['updatedAt'] || new Date().toISOString(),
            });
          }
        });

        syncedItems.sort(
          (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );

        if (syncedItems.length === 0 && homeId === 'default-home') {
          const seededKey = 'who-owns-what-seeded-default';
          if (!localStorage.getItem(seededKey)) {
            localStorage.setItem(seededKey, 'true');
            INITIAL_SEED_ITEMS.forEach((seedItem) => {
              this.saveInventoryItem({ ...seedItem, homeId: 'default-home' }, 'default-home').catch(
                console.error
              );
            });
          }
          this.items.set(INITIAL_SEED_ITEMS);
        } else {
          this.items.set(syncedItems);
        }
        this.isLoading.set(false);
      },
      (error) => {
        console.warn('Real-time items subscription error:', error);
        if (homeId === 'default-home') {
          this.items.set(INITIAL_SEED_ITEMS);
        } else {
          this.items.set([]);
        }
        this.isLoading.set(false);
        try {
          this.handleFirestoreError(error, OperationType.LIST, ITEMS_COLLECTION);
        } catch {
          // handled gracefully with fallback UI state
        }
      }
    );

    const membersQuery = query(collection(db, MEMBERS_COLLECTION), limit(100));
    this.unsubMembers = onSnapshot(
      membersQuery,
      (snapshot) => {
        const syncedMembers: FamilyMember[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (!data['homeId'] || data['homeId'] === homeId || homeId === 'default-home') {
            syncedMembers.push({
              id: docSnap.id,
              homeId: data['homeId'] || homeId,
              name: data['name'] || 'Member',
              shortLabel: data['shortLabel'] || data['name'] || 'Member',
              role: data['role'] || 'kid',
              avatar: data['avatar'] || '👤',
              badgeBg: data['badgeBg'] || 'bg-slate-100 dark:bg-slate-800',
              badgeText: data['badgeText'] || 'text-slate-800 dark:text-slate-200',
              accentBorder: data['accentBorder'] || 'border-slate-300',
            });
          }
        });

        if (syncedMembers.length === 0) {
          const seededMembersKey = `who-owns-what-seeded-members-${homeId}`;
          if (!localStorage.getItem(seededMembersKey)) {
            localStorage.setItem(seededMembersKey, 'true');
            OWNER_PRESETS.forEach((p) => {
              this.saveFamilyMember({ ...p, homeId }, homeId).catch(console.error);
            });
          }
          this.members.set(OWNER_PRESETS);
        } else {
          this.members.set(syncedMembers);
        }
      },
      (error) => {
        console.warn('Family members subscription error:', error);
        this.members.set(OWNER_PRESETS);
        try {
          this.handleFirestoreError(error, OperationType.LIST, MEMBERS_COLLECTION);
        } catch {
          // handled gracefully
        }
      }
    );
  }

  toggleGrandparentMode(): void {
    const nextVal = !this.grandparentMode();
    this.grandparentMode.set(nextVal);
    if (this.isBrowser) {
      localStorage.setItem('who-owns-what-grandparent-mode', String(nextVal));
    }
    if (nextVal) {
      speakText('Large text mode activated for easy reading and navigation.');
    }
  }

  selectHousehold(household: Household): void {
    this.activeHousehold.set(household);
    this.selectedOwner.set(null);
    this.selectedFolder.set(null);
    this.searchQuery.set('');
    speakText(`Switched to ${household.name}`);
  }

  addOrUpdateHouseholdInList(newHome: Household): void {
    this.households.update((prev) => {
      const exists = prev.some((h) => h.id === newHome.id);
      if (exists) return prev.map((h) => (h.id === newHome.id ? newHome : h));
      return [...prev, newHome];
    });
  }

  updateUserProfileState(profile: UserProfile): void {
    this.userProfile.set(profile);
    this.saveUserProfile(profile).catch(console.error);
  }

  clearAllFilters(): void {
    this.selectedOwner.set(null);
    this.selectedFolder.set(null);
    this.searchQuery.set('');
  }

  async saveHousehold(household: Household): Promise<void> {
    const docRef = doc(db, HOUSEHOLDS_COLLECTION, household.id);
    const payload = {
      name: household.name.trim().slice(0, 100),
      accessCode: household.accessCode.trim().toLowerCase().slice(0, 100),
      ownerEmail: (household.ownerEmail || '').trim().slice(0, 100),
      icon: household.icon || '🏡',
      createdAt: household.createdAt || new Date().toISOString(),
    };

    try {
      await setDoc(docRef, payload, { merge: true });
    } catch (error) {
      this.handleFirestoreError(error, OperationType.WRITE, `${HOUSEHOLDS_COLLECTION}/${household.id}`);
    }
  }

  async findHouseholdByCode(code: string): Promise<Household | null> {
    const cleanCode = code.trim().toLowerCase();
    if (!cleanCode) return null;

    try {
      const directDoc = await getDoc(doc(db, HOUSEHOLDS_COLLECTION, cleanCode));
      if (directDoc.exists()) {
        const d = directDoc.data();
        return {
          id: directDoc.id,
          name: d['name'] || 'Family Home',
          accessCode: d['accessCode'] || directDoc.id,
          ownerEmail: d['ownerEmail'] || '',
          icon: d['icon'] || '🏡',
          createdAt: d['createdAt'] || new Date().toISOString(),
        };
      }

      const q = query(
        collection(db, HOUSEHOLDS_COLLECTION),
        where('accessCode', '==', cleanCode),
        limit(1)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        const first = snap.docs[0];
        const d = first.data();
        return {
          id: first.id,
          name: d['name'] || 'Family Home',
          accessCode: d['accessCode'] || cleanCode,
          ownerEmail: d['ownerEmail'] || '',
          icon: d['icon'] || '🏡',
          createdAt: d['createdAt'] || new Date().toISOString(),
        };
      }

      return null;
    } catch (error) {
      console.warn('Error querying household by code:', error);
      return null;
    }
  }

  async saveFamilyMember(member: FamilyMember, homeId?: string): Promise<void> {
    const docRef = doc(db, MEMBERS_COLLECTION, member.id);
    const payload = {
      homeId: member.homeId || homeId || 'default-home',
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
      this.handleFirestoreError(error, OperationType.WRITE, `${MEMBERS_COLLECTION}/${member.id}`);
    }
  }

  async updateOwnerNameInAllItems(oldName: string, newName: string, items: InventoryItem[]): Promise<void> {
    if (!oldName || !newName || oldName === newName) return;
    const itemsToUpdate = items.filter(
      (i) => i.owner.toLowerCase() === oldName.toLowerCase()
    );

    for (const item of itemsToUpdate) {
      await this.saveInventoryItem({
        ...item,
        owner: newName,
      });
    }
  }

  async saveInventoryItem(item: InventoryItem, homeId?: string): Promise<void> {
    const itemDocRef = doc(db, ITEMS_COLLECTION, item.id);
    const payload = {
      homeId: item.homeId || homeId || 'default-home',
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
      this.handleFirestoreError(error, OperationType.WRITE, `${ITEMS_COLLECTION}/${item.id}`);
    }
  }

  async deleteInventoryItem(id: string): Promise<void> {
    const itemDocRef = doc(db, ITEMS_COLLECTION, id);
    try {
      await deleteDoc(itemDocRef);
    } catch (error) {
      this.handleFirestoreError(error, OperationType.DELETE, `${ITEMS_COLLECTION}/${id}`);
    }
  }

  async saveUserProfile(profile: UserProfile): Promise<void> {
    const docRef = doc(db, USERS_COLLECTION, profile.id);
    try {
      await setDoc(docRef, profile, { merge: true });
    } catch (error) {
      this.handleFirestoreError(error, OperationType.WRITE, `${USERS_COLLECTION}/${profile.id}`);
    }
  }

  async identifyItemWithAi(
    imageBase64: string,
    existingItems: InventoryItem[],
    familyMembers: FamilyMember[]
  ): Promise<{ success: boolean; data?: AiIdentifyData; error?: string }> {
    const mimeMatch = /^data:([^;]+);base64,/i.exec(imageBase64);
    const detectedMimeType = mimeMatch?.[1] || 'image/jpeg';

    const res = await fetch('/api/identify-item', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageBase64,
        mimeType: detectedMimeType,
        existingItems: existingItems.map((i) => ({
          name: i.name,
          owner: i.owner,
          category: i.category,
          location: i.location,
          quantity: i.quantity || 1,
        })),
        familyMembers: familyMembers.map((m) => ({
          name: m.name,
          role: m.role,
        })),
      }),
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      const text = await res.text();
      throw new Error(`Server returned HTTP ${res.status}: ${text.slice(0, 120)}`);
    }

    const payload = (await res.json()) as {
      success?: boolean;
      data?: AiIdentifyData;
      error?: string;
      message?: string;
    };

    if (!res.ok) {
      return {
        success: false,
        error: payload.error || payload.message || `Request failed with status ${res.status}`,
      };
    }

    return {
      success: Boolean(payload.success),
      data: payload.data,
      error: payload.error,
    };
  }

  async searchDuplicateCheckWithAi(
    searchQuery: string,
    items: InventoryItem[]
  ): Promise<{
    success: boolean;
    data?: {
      summary: string;
      totalCount: number;
      locationsSummary?: string[];
      speechText: string;
    };
  }> {
    const res = await fetch('/api/search-duplicate-check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: searchQuery,
        items,
      }),
    });
    return res.json();
  }
}
