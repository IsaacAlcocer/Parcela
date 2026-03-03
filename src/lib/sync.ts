/**
 * Background sync logic.
 * When connectivity returns, drains the IndexedDB pending-items queue
 * by POSTing each item to its respective API endpoint.
 * Emits custom events so the UI can react (e.g. show a toast).
 */

import {
  getPendingItems,
  clearSynced,
  type PendingItem,
} from "@/lib/offline-store";

/** Dispatched on `window` after a successful sync cycle. */
export const SYNC_SUCCESS_EVENT = "parcela:sync-success";
/** Dispatched on `window` when a sync cycle fails (some items could not sync). */
export const SYNC_ERROR_EVENT = "parcela:sync-error";

interface SyncSuccessDetail {
  syncedCount: number;
}

interface SyncErrorDetail {
  failedCount: number;
  errors: string[];
}

function emit(name: string, detail: SyncSuccessDetail | SyncErrorDetail) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(name, { detail }));
  }
}

function apiEndpoint(type: PendingItem["type"]): string {
  switch (type) {
    case "expense":
      return "/api/expenses";
    case "income":
      return "/api/income";
  }
}

/**
 * Attempt to sync a single pending item.
 * Returns `true` if the item was synced (or skipped as duplicate), `false` otherwise.
 */
async function syncItem(item: PendingItem): Promise<boolean> {
  const url = apiEndpoint(item.type);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...item.payload,
        _tempId: item.tempId, // sent so the server can detect duplicates if needed
      }),
    });

    if (res.ok || res.status === 201) {
      // Successfully created
      if (item.id != null) await clearSynced(item.id);
      return true;
    }

    if (res.status === 409) {
      // Conflict / already exists -- treat as synced to avoid infinite retries
      if (item.id != null) await clearSynced(item.id);
      return true;
    }

    // Transient server error -- leave in the queue for next attempt
    return false;
  } catch {
    // Network still down or other fetch error
    return false;
  }
}

/**
 * Drain the pending-items queue. Should be called when we detect
 * that the browser has come back online.
 */
export async function syncPendingItems(): Promise<void> {
  const items = await getPendingItems();
  if (items.length === 0) return;

  let syncedCount = 0;
  const errors: string[] = [];

  for (const item of items) {
    const ok = await syncItem(item);
    if (ok) {
      syncedCount++;
    } else {
      errors.push(`Failed to sync ${item.type} (tempId: ${item.tempId})`);
    }
  }

  if (syncedCount > 0) {
    emit(SYNC_SUCCESS_EVENT, { syncedCount });
  }

  if (errors.length > 0) {
    emit(SYNC_ERROR_EVENT, { failedCount: errors.length, errors });
  }
}

/**
 * Set up automatic sync whenever the browser comes back online.
 * Call this once during app initialization (e.g. in a layout effect).
 * Returns a cleanup function.
 */
export function startAutoSync(): () => void {
  if (typeof window === "undefined") return () => {};

  const handler = () => {
    syncPendingItems();
  };

  window.addEventListener("online", handler);

  // Also try an immediate sync in case we loaded while online
  // and there are leftover items from a previous session.
  if (navigator.onLine) {
    syncPendingItems();
  }

  return () => {
    window.removeEventListener("online", handler);
  };
}
