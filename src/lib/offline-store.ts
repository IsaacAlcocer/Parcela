/**
 * IndexedDB wrapper for offline expense/income storage.
 * Queues items for sync when the user is offline, then
 * drains the queue once connectivity returns.
 */

const DB_NAME = "parcela-offline";
const DB_VERSION = 1;
const STORE_NAME = "pending-items";

export type PendingItemType = "expense" | "income";

export interface PendingItem {
  /** Auto-incremented by IndexedDB */
  id?: number;
  /** Client-generated temp ID used for dedup on the server side */
  tempId: string;
  type: PendingItemType;
  /** The JSON payload that would have been POSTed to the API */
  payload: Record<string, unknown>;
  createdAt: string;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, {
          keyPath: "id",
          autoIncrement: true,
        });
        store.createIndex("type", "type", { unique: false });
        store.createIndex("tempId", "tempId", { unique: true });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function generateTempId(): string {
  return `tmp_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Save a pending expense to IndexedDB for later sync.
 */
export async function savePendingExpense(
  payload: Record<string, unknown>
): Promise<PendingItem> {
  const item: PendingItem = {
    tempId: generateTempId(),
    type: "expense",
    payload,
    createdAt: new Date().toISOString(),
  };
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.add(item);
    req.onsuccess = () => {
      item.id = req.result as number;
      resolve(item);
    };
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

/**
 * Save a pending income entry to IndexedDB for later sync.
 */
export async function savePendingIncome(
  payload: Record<string, unknown>
): Promise<PendingItem> {
  const item: PendingItem = {
    tempId: generateTempId(),
    type: "income",
    payload,
    createdAt: new Date().toISOString(),
  };
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.add(item);
    req.onsuccess = () => {
      item.id = req.result as number;
      resolve(item);
    };
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

/**
 * Retrieve all pending (un-synced) items, ordered by creation time.
 */
export async function getPendingItems(): Promise<PendingItem[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result as PendingItem[]);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

/**
 * Remove a single synced item by its auto-incremented id.
 */
export async function clearSynced(id: number): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

/**
 * Remove all pending items (e.g. after a full successful sync).
 */
export async function clearAllPending(): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}
