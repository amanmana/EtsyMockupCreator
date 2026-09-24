import { UserArtwork, MockupTemplate, ArtworkTransform, PlacedClipart } from '../types/mockup';
import JSZip from 'jszip';

const DB_NAME = 'etsy_mockup_studio_db';
const DB_VERSION = 2;
const STORE_ARTWORKS = 'saved_artworks';
const STORE_CUSTOM_MOCKUPS = 'saved_custom_mockups';
const STORE_SAVED_BATCH = 'saved_batch_mockups';

/**
 * Opens or initializes the client-side IndexedDB database.
 * IndexedDB provides generous persistent storage (500MB+) allowing
 * high-resolution PNGs and JPGs to survive across browser sessions.
 */
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB tidak disokong oleh pelayar web ini'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_ARTWORKS)) {
        db.createObjectStore(STORE_ARTWORKS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_CUSTOM_MOCKUPS)) {
        db.createObjectStore(STORE_CUSTOM_MOCKUPS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SAVED_BATCH)) {
        db.createObjectStore(STORE_SAVED_BATCH, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// ----------------------------------------------------
// USER ARTWORK PERSISTENCE
// ----------------------------------------------------

export interface StoredArtworkRecord {
  id: string;
  name: string;
  dataUrl: string;
  width: number;
  height: number;
  aspectRatio: number;
  orientation: 'portrait' | 'landscape' | 'square';
  hasTransparency: boolean;
  dominantColor?: string;
  palette?: string[];
  fileSize?: number;
  createdAt: number;
}

/**
 * Saves or updates a user artwork in persistent IndexedDB.
 */
export async function saveArtworkToStorage(artwork: UserArtwork): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_ARTWORKS, 'readwrite');
    const store = tx.objectStore(STORE_ARTWORKS);

    const record: StoredArtworkRecord = {
      id: artwork.id,
      name: artwork.name,
      dataUrl: artwork.dataUrl,
      width: artwork.width,
      height: artwork.height,
      aspectRatio: artwork.aspectRatio,
      orientation: artwork.orientation,
      hasTransparency: artwork.hasTransparency,
      dominantColor: artwork.dominantColor,
      palette: artwork.palette,
      fileSize: artwork.fileSize,
      createdAt: Date.now(),
    };

    store.put(record);

    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.error('Ralat menyimpan imej ke IndexedDB:', err);
  }
}

/**
 * Retrieves all saved artworks from IndexedDB, sorted by newest first.
 * Automatically purges any legacy/expired blob: URLs so broken image icons never appear.
 */
export async function loadSavedArtworks(): Promise<UserArtwork[]> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_ARTWORKS, 'readwrite');
    const store = tx.objectStore(STORE_ARTWORKS);
    const request = store.getAll();

    return new Promise((resolve, reject) => {
      request.onsuccess = () => {
        const records = (request.result as StoredArtworkRecord[]) || [];
        const validArtworks: UserArtwork[] = [];

        for (const r of records) {
          // If the record has an expired blob: URL from a previous session, delete it to keep storage clean
          if (r.dataUrl && r.dataUrl.startsWith('blob:')) {
            try {
              store.delete(r.id);
            } catch {
              // ignore
            }
            continue;
          }

          if (r.dataUrl) {
            validArtworks.push({
              id: r.id,
              name: r.name,
              dataUrl: r.dataUrl,
              width: r.width,
              height: r.height,
              aspectRatio: r.aspectRatio,
              orientation: r.orientation,
              hasTransparency: r.hasTransparency,
              dominantColor: r.dominantColor,
              palette: r.palette,
              fileSize: r.fileSize,
            });
          }
        }

        // Sort newest first
        validArtworks.sort((a, b) => {
          const recA = records.find((x) => x.id === a.id);
          const recB = records.find((x) => x.id === b.id);
          return (recB?.createdAt || 0) - (recA?.createdAt || 0);
        });

        resolve(validArtworks);
      };
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error('Ralat memuatkan imej tersimpan dari IndexedDB:', err);
    return [];
  }
}

/**
 * Deletes a single artwork from IndexedDB.
 */
export async function deleteSavedArtwork(id: string): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_ARTWORKS, 'readwrite');
    const store = tx.objectStore(STORE_ARTWORKS);
    store.delete(id);

    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.error('Ralat memadam imej dari IndexedDB:', err);
  }
}

// ----------------------------------------------------
// CUSTOM MOCKUP PERSISTENCE
// ----------------------------------------------------

export interface StoredMockupRecord {
  id: string;
  title: string;
  category: any;
  categoryLabel: string;
  description: string;
  aspectRatioType: any;
  idealArtworkRatio: number;
  bestFor: string;
  tags: string[];
  sceneStyle: string;
  canvasWidth: number;
  canvasHeight: number;
  placement: any;
  isRealPhoto?: boolean;
  isCustomUpload?: boolean;
  photoUrl?: string;
  blendMode?: any;
  artworkOpacity?: number;
  createdAt: number;
}

/**
 * Saves a user-uploaded custom mockup photo to IndexedDB.
 */
export async function saveCustomMockupToStorage(mockup: MockupTemplate): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_CUSTOM_MOCKUPS, 'readwrite');
    const store = tx.objectStore(STORE_CUSTOM_MOCKUPS);

    const record: StoredMockupRecord = {
      id: mockup.id,
      title: mockup.title,
      category: mockup.category,
      categoryLabel: mockup.categoryLabel,
      description: mockup.description,
      aspectRatioType: mockup.aspectRatioType,
      idealArtworkRatio: mockup.idealArtworkRatio,
      bestFor: mockup.bestFor,
      tags: mockup.tags,
      sceneStyle: mockup.sceneStyle,
      canvasWidth: mockup.canvasWidth,
      canvasHeight: mockup.canvasHeight,
      placement: mockup.placement,
      isRealPhoto: mockup.isRealPhoto,
      isCustomUpload: mockup.isCustomUpload,
      photoUrl: mockup.photoUrl,
      blendMode: mockup.blendMode,
      artworkOpacity: mockup.artworkOpacity,
      createdAt: Date.now(),
    };

    store.put(record);

    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.error('Ralat menyimpan mockup tersuai ke IndexedDB:', err);
  }
}

/**
 * Loads all user-uploaded custom mockups from IndexedDB.
 */
export async function loadSavedCustomMockups(): Promise<MockupTemplate[]> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_CUSTOM_MOCKUPS, 'readonly');
    const store = tx.objectStore(STORE_CUSTOM_MOCKUPS);
    const request = store.getAll();

    return new Promise((resolve, reject) => {
      request.onsuccess = () => {
        const records = (request.result as StoredMockupRecord[]) || [];
        records.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

        const mockups: MockupTemplate[] = records.map((r) => ({
          id: r.id,
          title: r.title,
          category: r.category,
          categoryLabel: r.categoryLabel,
          description: r.description,
          aspectRatioType: r.aspectRatioType,
          idealArtworkRatio: r.idealArtworkRatio,
          bestFor: r.bestFor,
          tags: r.tags,
          sceneStyle: r.sceneStyle,
          canvasWidth: r.canvasWidth,
          canvasHeight: r.canvasHeight,
          placement: r.placement,
          isRealPhoto: r.isRealPhoto,
          isCustomUpload: r.isCustomUpload,
          photoUrl: r.photoUrl,
          blendMode: r.blendMode,
          artworkOpacity: r.artworkOpacity,
          renderSceneBackground: (ctx, w, h) => {
            ctx.fillStyle = '#f5f3ef';
            ctx.fillRect(0, 0, w, h);
          },
        }));

        resolve(mockups);
      };
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error('Ralat memuatkan mockup tersuai dari IndexedDB:', err);
    return [];
  }
}

/**
 * Deletes a saved custom mockup from IndexedDB.
 */
export async function deleteSavedCustomMockup(id: string): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_CUSTOM_MOCKUPS, 'readwrite');
    const store = tx.objectStore(STORE_CUSTOM_MOCKUPS);
    store.delete(id);

    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.error('Ralat memadam mockup dari IndexedDB:', err);
  }
}

/**
 * Updates the category of a saved custom mockup in IndexedDB.
 */
export async function updateSavedCustomMockupCategory(
  id: string,
  category: any,
  categoryLabel: string
): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_CUSTOM_MOCKUPS, 'readwrite');
    const store = tx.objectStore(STORE_CUSTOM_MOCKUPS);
    const getReq = store.get(id);

    return new Promise((resolve, reject) => {
      getReq.onsuccess = () => {
        const record = getReq.result as StoredMockupRecord | undefined;
        if (record) {
          record.category = category;
          record.categoryLabel = categoryLabel;
          store.put(record);
        }
        resolve();
      };
      getReq.onerror = () => reject(getReq.error);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.error('Ralat mengemas kini kategori mockup tersuai:', err);
  }
}

/**
 * Updates the title of a saved custom mockup in IndexedDB.
 */
export async function updateSavedCustomMockupTitle(
  id: string,
  newTitle: string
): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_CUSTOM_MOCKUPS, 'readwrite');
    const store = tx.objectStore(STORE_CUSTOM_MOCKUPS);
    const getReq = store.get(id);

    return new Promise((resolve, reject) => {
      getReq.onsuccess = () => {
        const record = getReq.result as StoredMockupRecord | undefined;
        if (record) {
          record.title = newTitle;
          store.put(record);
        }
        resolve();
      };
      getReq.onerror = () => reject(getReq.error);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.error('Ralat mengemas kini tajuk mockup tersuai:', err);
  }
}

// ----------------------------------------------------
// GENERAL MOCKUP DELETION & CATEGORY OVERRIDES (BUILT-IN & CUSTOM)
// ----------------------------------------------------

const KEY_DELETED_MOCKUP_IDS = 'etsy_deleted_mockup_ids_v1';
const KEY_MOCKUP_CATEGORY_OVERRIDES = 'etsy_mockup_category_overrides_v1';

export function getDeletedMockupIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEY_DELETED_MOCKUP_IDS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveDeletedMockupId(id: string): void {
  if (typeof window === 'undefined') return;
  try {
    const current = getDeletedMockupIds();
    if (!current.includes(id)) {
      current.push(id);
      localStorage.setItem(KEY_DELETED_MOCKUP_IDS, JSON.stringify(current));
    }
  } catch (err) {
    console.error('Ralat menyimpan ID mockup dipadam:', err);
  }
}

export function restoreAllDeletedMockups(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(KEY_DELETED_MOCKUP_IDS);
  } catch (err) {
    console.error('Ralat memulihkan mockup dipadam:', err);
  }
}

export interface CategoryOverride {
  category: any;
  categoryLabel: string;
}

export function getMockupCategoryOverrides(): Record<string, CategoryOverride> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(KEY_MOCKUP_CATEGORY_OVERRIDES);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveMockupCategoryOverride(id: string, category: any, categoryLabel: string): void {
  if (typeof window === 'undefined') return;
  try {
    const current = getMockupCategoryOverrides();
    current[id] = { category, categoryLabel };
    localStorage.setItem(KEY_MOCKUP_CATEGORY_OVERRIDES, JSON.stringify(current));
  } catch (err) {
    console.error('Ralat menyimpan penukaran kategori mockup:', err);
  }
}

const KEY_MOCKUP_TITLE_OVERRIDES = 'etsy_mockup_title_overrides_v1';

export function getMockupTitleOverrides(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(KEY_MOCKUP_TITLE_OVERRIDES);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveMockupTitleOverride(id: string, newTitle: string): void {
  if (typeof window === 'undefined') return;
  try {
    const current = getMockupTitleOverrides();
    current[id] = newTitle;
    localStorage.setItem(KEY_MOCKUP_TITLE_OVERRIDES, JSON.stringify(current));
  } catch (err) {
    console.error('Ralat menyimpan penukaran tajuk mockup:', err);
  }
}

// ----------------------------------------------------
// ACTIVE SELECTED MOCKUP PERSISTENCE
// ----------------------------------------------------

const KEY_ACTIVE_MOCKUP_ID = 'etsy_active_mockup_id_v1';

export function getActiveMockupId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(KEY_ACTIVE_MOCKUP_ID);
  } catch {
    return null;
  }
}

export function saveActiveMockupId(id: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(KEY_ACTIVE_MOCKUP_ID, id);
  } catch (err) {
    console.error('Ralat menyimpan ID mockup aktif:', err);
  }
}

// ----------------------------------------------------
// FULL LIBRARY BACKUP & RESTORE (MULTI-DEVICE TRANSFER)
// ----------------------------------------------------

export interface LibraryBackupPackage {
  version: number;
  exportDate: string;
  appName: string;
  stats: {
    customMockupsCount: number;
    artworksCount: number;
    categoriesCount: number;
  };
  customMockups: StoredMockupRecord[];
  artworks: StoredArtworkRecord[];
  categories: any[];
  categoryOverrides: Record<string, CategoryOverride>;
  titleOverrides: Record<string, string>;
  deletedMockupIds: string[];
  activeMockupId?: string | null;
}

export async function getAllStoredMockupRecords(): Promise<StoredMockupRecord[]> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_CUSTOM_MOCKUPS, 'readonly');
    const store = tx.objectStore(STORE_CUSTOM_MOCKUPS);
    const request = store.getAll();
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve((request.result as StoredMockupRecord[]) || []);
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error('Ralat memuatkan semua rekod mockup:', err);
    return [];
  }
}

export async function getAllStoredArtworkRecords(): Promise<StoredArtworkRecord[]> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_ARTWORKS, 'readonly');
    const store = tx.objectStore(STORE_ARTWORKS);
    const request = store.getAll();
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve((request.result as StoredArtworkRecord[]) || []);
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error('Ralat memuatkan semua rekod seni:', err);
    return [];
  }
}

export async function clearAllStoredMockups(): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORE_CUSTOM_MOCKUPS, 'readwrite');
  tx.objectStore(STORE_CUSTOM_MOCKUPS).clear();
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllStoredArtworks(): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORE_ARTWORKS, 'readwrite');
  tx.objectStore(STORE_ARTWORKS).clear();
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveMultipleMockupRecords(records: StoredMockupRecord[]): Promise<void> {
  if (!records || records.length === 0) return;
  const db = await openDB();
  const tx = db.transaction(STORE_CUSTOM_MOCKUPS, 'readwrite');
  const store = tx.objectStore(STORE_CUSTOM_MOCKUPS);
  for (const r of records) {
    store.put(r);
  }
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveMultipleArtworkRecords(records: StoredArtworkRecord[]): Promise<void> {
  if (!records || records.length === 0) return;
  const db = await openDB();
  const tx = db.transaction(STORE_ARTWORKS, 'readwrite');
  const store = tx.objectStore(STORE_ARTWORKS);
  for (const r of records) {
    store.put(r);
  }
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export interface LibraryBackupOptions {
  includeArtworks?: boolean;
  onlyActiveMockups?: boolean;
  selectedMockupIds?: string[];
  compressImages?: boolean;
}

/**
 * Compresses large base64 photos to crisp web-optimized format (2000px max, 0.85 quality)
 * to keep backup file sizes tiny (down from 140MB+ to ~5-15MB) without losing Etsy listing clarity.
 */
async function compressDataUrl(dataUrl: string, maxDim = 2000, quality = 0.84): Promise<string> {
  if (!dataUrl || !dataUrl.startsWith('data:image')) return dataUrl;
  if (dataUrl.includes('image/svg+xml')) return dataUrl;

  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        // Compress as image/jpeg
        const compressed = canvas.toDataURL('image/jpeg', quality);
        resolve(compressed.length < dataUrl.length ? compressed : dataUrl);
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    } catch {
      resolve(dataUrl);
    }
  });
}

/**
 * Compiles active custom mockups, categories, and settings into a lightweight backup package.
 * By default:
 * - Excludes deleted mockups completely.
 * - Allows selective export (only mockups the user actually chooses).
 * - Excludes artworks/cliparts completely (drastically reduces file size).
 * - Compresses high-res photo mockups to save 85-90% disk space.
 */
export async function createLibraryBackupPackage(
  options: LibraryBackupOptions = {
    includeArtworks: false,
    onlyActiveMockups: true,
    compressImages: true,
  }
): Promise<LibraryBackupPackage> {
  const deletedMockupIds = getDeletedMockupIds();
  const deletedSet = new Set(deletedMockupIds);

  const [allCustomMockups, allArtworks] = await Promise.all([
    getAllStoredMockupRecords(),
    options.includeArtworks ? getAllStoredArtworkRecords() : Promise.resolve([]),
  ]);

  // Filter 1: Only keep mockups that are active (NOT deleted by the user)
  let activeCustomMockups =
    options.onlyActiveMockups !== false
      ? allCustomMockups.filter((m) => !deletedSet.has(m.id))
      : allCustomMockups;

  // Filter 2: If user explicitly selected specific mockups, only export those!
  if (options.selectedMockupIds && options.selectedMockupIds.length > 0) {
    const selectedSet = new Set(options.selectedMockupIds);
    activeCustomMockups = activeCustomMockups.filter((m) => selectedSet.has(m.id));
  }

  // Clean up any custom mockups from IndexedDB that were soft-deleted, freeing browser storage
  for (const m of allCustomMockups) {
    if (deletedSet.has(m.id)) {
      try {
        await deleteSavedCustomMockup(m.id);
      } catch {
        // ignore
      }
    }
  }

  // Optimize photos if compressImages is enabled (default true)
  if (options.compressImages !== false) {
    for (let i = 0; i < activeCustomMockups.length; i++) {
      if (activeCustomMockups[i].photoUrl) {
        try {
          activeCustomMockups[i].photoUrl = await compressDataUrl(
            activeCustomMockups[i].photoUrl as string,
            2000,
            0.84
          );
        } catch {
          // ignore
        }
      }
    }
  }

  let categories: any[] = [];
  try {
    const raw = localStorage.getItem('custom_mockup_categories_v2');
    if (raw) categories = JSON.parse(raw);
  } catch {
    categories = [];
  }

  const categoryOverrides = getMockupCategoryOverrides();
  const titleOverrides = getMockupTitleOverrides();
  const activeMockupId = getActiveMockupId();

  return {
    version: 1,
    exportDate: new Date().toISOString(),
    appName: 'EtsyMockup Studio',
    stats: {
      customMockupsCount: activeCustomMockups.length,
      artworksCount: options.includeArtworks ? allArtworks.length : 0,
      categoriesCount: categories.length,
    },
    customMockups: activeCustomMockups,
    artworks: options.includeArtworks ? allArtworks : [],
    categories,
    categoryOverrides,
    titleOverrides,
    deletedMockupIds: [], // We only export active mockups, so no deleted IDs needed!
    activeMockupId,
  };
}

/**
 * Downloads the lightweight backup package as a .json file to the user's computer.
 */
export async function downloadLibraryBackupFile(
  options: LibraryBackupOptions = {
    includeArtworks: false,
    onlyActiveMockups: true,
    compressImages: true,
  }
): Promise<{ fileSizeMB: number; mockupsCount: number }> {
  const backup = await createLibraryBackupPackage(options);
  // Compact JSON stringification to keep size minimum
  const jsonStr = JSON.stringify(backup);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const fileSizeMB = Number((blob.size / (1024 * 1024)).toFixed(2));
  const url = URL.createObjectURL(blob);

  const dateStr = new Date().toISOString().split('T')[0];
  const a = document.createElement('a');
  a.href = url;
  a.download = `etsymockup-studio-active-mockups-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return {
    fileSizeMB,
    mockupsCount: backup.customMockups.length,
  };
}

/**
 * Restores a library backup package, either merging with current data or replacing it completely.
 */
export async function restoreLibraryBackupPackage(
  backup: LibraryBackupPackage,
  mode: 'merge' | 'replace' = 'merge'
): Promise<{
  success: boolean;
  message: string;
  customMockupsCount: number;
  artworksCount: number;
}> {
  if (!backup || (!Array.isArray(backup.customMockups) && !Array.isArray(backup.artworks))) {
    throw new Error('Fail sandaran tidak sah atau format data rosak.');
  }

  const mockupsToSave = Array.isArray(backup.customMockups) ? backup.customMockups : [];
  const artworksToSave = Array.isArray(backup.artworks) ? backup.artworks : [];

  if (mode === 'replace') {
    await clearAllStoredMockups();
    await clearAllStoredArtworks();
  }

  // Save mockups and artworks
  await saveMultipleMockupRecords(mockupsToSave);
  await saveMultipleArtworkRecords(artworksToSave);

  // Restore or merge categories
  if (Array.isArray(backup.categories) && backup.categories.length > 0) {
    if (mode === 'replace') {
      localStorage.setItem('custom_mockup_categories_v2', JSON.stringify(backup.categories));
    } else {
      try {
        const raw = localStorage.getItem('custom_mockup_categories_v2');
        const existing: any[] = raw ? JSON.parse(raw) : [];
        const existingIds = new Set(existing.map((c) => c.id));
        for (const cat of backup.categories) {
          if (!existingIds.has(cat.id)) {
            existing.push(cat);
          }
        }
        localStorage.setItem('custom_mockup_categories_v2', JSON.stringify(existing));
      } catch {
        localStorage.setItem('custom_mockup_categories_v2', JSON.stringify(backup.categories));
      }
    }
  }

  // Restore category overrides
  if (backup.categoryOverrides && typeof backup.categoryOverrides === 'object') {
    const current = mode === 'replace' ? {} : getMockupCategoryOverrides();
    Object.assign(current, backup.categoryOverrides);
    localStorage.setItem(KEY_MOCKUP_CATEGORY_OVERRIDES, JSON.stringify(current));
  }

  // Restore title overrides
  if (backup.titleOverrides && typeof backup.titleOverrides === 'object') {
    const current = mode === 'replace' ? {} : getMockupTitleOverrides();
    Object.assign(current, backup.titleOverrides);
    localStorage.setItem(KEY_MOCKUP_TITLE_OVERRIDES, JSON.stringify(current));
  }

  // Restore deleted mockup IDs
  if (Array.isArray(backup.deletedMockupIds)) {
    if (mode === 'replace') {
      localStorage.setItem(KEY_DELETED_MOCKUP_IDS, JSON.stringify(backup.deletedMockupIds));
    } else {
      const current = getDeletedMockupIds();
      const set = new Set([...current, ...backup.deletedMockupIds]);
      localStorage.setItem(KEY_DELETED_MOCKUP_IDS, JSON.stringify(Array.from(set)));
    }
  }

  if (backup.activeMockupId) {
    saveActiveMockupId(backup.activeMockupId);
  }

  return {
    success: true,
    message: `Berjaya memulihkan ${mockupsToSave.length} mockup tersuai dan ${artworksToSave.length} clipart!`,
    customMockupsCount: mockupsToSave.length,
    artworksCount: artworksToSave.length,
  };
}

// ----------------------------------------------------
// BATCH MOCKUP QUEUE & ZIP EXPORT
// ----------------------------------------------------

export interface SavedBatchMockupRecord {
  id: string;
  mockupId: string;
  mockupTitle: string;
  categoryLabel?: string;
  dataUrl: string; // Base64 JPEG high-res rendered mockup
  width: number;
  height: number;
  ratio: string;
  createdAt: number;
  placedCliparts?: PlacedClipart[];
  transform?: ArtworkTransform;
  presetRatio?: string;
  garmentColor?: 'white' | 'cream' | 'heather_grey' | 'black';
  clipToSlot?: boolean;
}

/**
 * Saves a completed mockup into the user's persistent Batch Queue.
 */
export async function saveBatchMockupToStorage(item: SavedBatchMockupRecord): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_SAVED_BATCH, 'readwrite');
    const store = tx.objectStore(STORE_SAVED_BATCH);
    store.put(item);

    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.error('Gagal menyimpan mockup batch ke IndexedDB:', err);
  }
}

/**
 * Loads all saved batch mockups from IndexedDB, sorted newest first.
 */
export async function loadSavedBatchMockups(): Promise<SavedBatchMockupRecord[]> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_SAVED_BATCH, 'readonly');
    const store = tx.objectStore(STORE_SAVED_BATCH);
    const request = store.getAll();

    return new Promise((resolve, reject) => {
      request.onsuccess = () => {
        const records = (request.result as SavedBatchMockupRecord[]) || [];
        records.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        resolve(records);
      };
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error('Gagal memuat batch mockup dari IndexedDB:', err);
    return [];
  }
}

/**
 * Deletes a single batch mockup from IndexedDB.
 */
export async function deleteSavedBatchMockup(id: string): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_SAVED_BATCH, 'readwrite');
    const store = tx.objectStore(STORE_SAVED_BATCH);
    store.delete(id);

    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.error('Gagal memadam batch mockup:', err);
  }
}

/**
 * Clears all batch mockups from IndexedDB.
 */
export async function clearAllSavedBatchMockups(): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_SAVED_BATCH, 'readwrite');
    const store = tx.objectStore(STORE_SAVED_BATCH);
    store.clear();

    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.error('Gagal mengosongkan batch mockups:', err);
  }
}

/**
 * Compiles all saved batch mockups into a single .ZIP archive and triggers download.
 */
export async function downloadBatchMockupsAsZip(
  items: SavedBatchMockupRecord[],
  zipFilename?: string
): Promise<void> {
  if (!items || items.length === 0) {
    throw new Error('Tiada mockup dalam senarai untuk dimuat turun.');
  }

  const zip = new JSZip();

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    // Clean safe filename
    const cleanTitle = (item.mockupTitle || 'mockup')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 35);

    const indexStr = String(i + 1).padStart(2, '0');
    const filename = `${indexStr}_${cleanTitle}_${item.width}x${item.height}.jpg`;

    // Extract base64 without prefix
    const base64Data = item.dataUrl.includes(',')
      ? item.dataUrl.split(',')[1]
      : item.dataUrl;

    zip.file(filename, base64Data, { base64: true });
  }

  const content = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  const dateStr = new Date().toISOString().split('T')[0];
  const finalZipName = zipFilename || `etsy_mockup_koleksi_${dateStr}.zip`;

  const url = URL.createObjectURL(content);
  const a = document.createElement('a');
  a.href = url;
  a.download = finalZipName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

