"use client";

import { useState, useEffect, useCallback } from "react";
import { WifiOff, CheckCircle } from "lucide-react";
import { startAutoSync, SYNC_SUCCESS_EVENT } from "@/lib/sync";

export function OfflineIndicator() {
  const [isOffline, setIsOffline] = useState(false);
  const [syncToast, setSyncToast] = useState<string | null>(null);

  // Track online/offline status
  useEffect(() => {
    // Set initial state after mount (avoid SSR mismatch)
    setIsOffline(!navigator.onLine);

    const goOffline = () => setIsOffline(true);
    const goOnline = () => setIsOffline(false);

    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);

    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);

  // Start auto-sync on mount
  useEffect(() => {
    const cleanup = startAutoSync();
    return cleanup;
  }, []);

  // Listen for sync success events
  const handleSyncSuccess = useCallback((e: Event) => {
    const detail = (e as CustomEvent).detail as { syncedCount: number };
    setSyncToast(
      `${detail.syncedCount} item${detail.syncedCount === 1 ? "" : "s"} synced successfully`
    );
  }, []);

  useEffect(() => {
    window.addEventListener(SYNC_SUCCESS_EVENT, handleSyncSuccess);
    return () =>
      window.removeEventListener(SYNC_SUCCESS_EVENT, handleSyncSuccess);
  }, [handleSyncSuccess]);

  // Listen for service-worker sync-complete messages
  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (event.data?.type === "parcela:sync-complete") {
        setSyncToast("Offline changes synced successfully");
      }
    };

    navigator.serviceWorker?.addEventListener("message", handler);
    return () => {
      navigator.serviceWorker?.removeEventListener("message", handler);
    };
  }, []);

  // Auto-dismiss the sync toast after 3 seconds
  useEffect(() => {
    if (!syncToast) return;
    const timer = setTimeout(() => setSyncToast(null), 3000);
    return () => clearTimeout(timer);
  }, [syncToast]);

  // Register background sync when going offline (best-effort)
  useEffect(() => {
    if (!isOffline) return;
    if ("serviceWorker" in navigator && "SyncManager" in window) {
      navigator.serviceWorker.ready
        .then((reg) => {
          // @ts-expect-error -- Background Sync API types are not in all TS libs
          return reg.sync?.register("parcela-sync");
        })
        .catch(() => {
          // Background sync not supported or permission denied -- that is fine,
          // the online-event sync in sync.ts will handle it.
        });
    }
  }, [isOffline]);

  return (
    <>
      {/* Offline banner */}
      {isOffline && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 left-0 right-0 z-50 flex items-center justify-center gap-2 bg-yellow-600 px-4 py-2 text-sm font-medium text-white shadow-md md:bottom-0"
        >
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>
            You&apos;re offline &mdash; changes will sync when you reconnect
          </span>
        </div>
      )}

      {/* Sync success toast */}
      {syncToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-lg border bg-card px-4 py-2.5 text-sm font-medium text-card-foreground shadow-lg md:bottom-4"
        >
          <CheckCircle className="h-4 w-4 shrink-0 text-green-500" />
          <span>{syncToast}</span>
        </div>
      )}
    </>
  );
}
