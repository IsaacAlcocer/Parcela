const CACHE_NAME = "parcela-v2";

// App shell: pages and the offline fallback
const APP_SHELL = [
  "/",
  "/expenses",
  "/income",
  "/subscriptions",
  "/analytics",
  "/settings",
  "/offline.html",
  "/manifest.json",
];

// ------------------------------------------------------------------
// Install: pre-cache the app shell
// ------------------------------------------------------------------
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

// ------------------------------------------------------------------
// Activate: clean up old caches, claim clients immediately
// ------------------------------------------------------------------
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name !== CACHE_NAME)
            .map((name) => caches.delete(name))
        )
      )
      .then(() => self.clients.claim())
  );
});

// ------------------------------------------------------------------
// Fetch: network-first for API, stale-while-revalidate for assets
// ------------------------------------------------------------------
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Only handle same-origin requests
  if (url.origin !== self.location.origin) return;

  // ---- API calls: network-first, fall back to cached response ----
  if (url.pathname.startsWith("/api/")) {
    // Only cache GET API responses
    if (request.method !== "GET") return;

    event.respondWith(
      fetch(request)
        .then((response) => {
          // Cache successful GET responses for offline fallback
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => {
          // Network unavailable -- try the cache
          return caches.match(request).then((cached) => {
            if (cached) return cached;
            return new Response(
              JSON.stringify({ error: "Offline", offline: true }),
              {
                status: 503,
                headers: { "Content-Type": "application/json" },
              }
            );
          });
        })
    );
    return;
  }

  // ---- Static assets (JS, CSS, images, fonts): cache-first ----
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.endsWith(".js") ||
    url.pathname.endsWith(".css") ||
    url.pathname.endsWith(".woff2") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".svg")
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        });
      })
    );
    return;
  }

  // ---- Navigation / app shell: network-first, cache fallback ----
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok && request.method === "GET") {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      })
      .catch(() => {
        return caches.match(request).then((cached) => {
          if (cached) return cached;
          // For document requests fall back to offline page
          if (request.destination === "document") {
            return caches.match("/offline.html");
          }
          return new Response("", { status: 503 });
        });
      })
  );
});

// ------------------------------------------------------------------
// Background Sync: retry pending items when connectivity returns
// ------------------------------------------------------------------
self.addEventListener("sync", (event) => {
  if (event.tag === "parcela-sync") {
    event.waitUntil(syncPendingFromSW());
  }
});

/**
 * Minimal sync performed inside the service worker context.
 * Opens the same IndexedDB store used by the client-side offline-store
 * and POSTs each pending item.
 */
async function syncPendingFromSW() {
  const db = await openIDB();
  const items = await getAllPending(db);

  for (const item of items) {
    const url = item.type === "expense" ? "/api/expenses" : "/api/income";
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...item.payload, _tempId: item.tempId }),
      });
      if (res.ok || res.status === 201 || res.status === 409) {
        await deleteItem(db, item.id);
      }
    } catch {
      // Still offline -- the browser will retry the sync event later
    }
  }

  db.close();

  // Notify all clients so they can update UI
  const clients = await self.clients.matchAll({ type: "window" });
  for (const client of clients) {
    client.postMessage({ type: "parcela:sync-complete" });
  }
}

// ---- IndexedDB helpers (service-worker compatible) ----

function openIDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("parcela-offline", 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("pending-items")) {
        const store = db.createObjectStore("pending-items", {
          keyPath: "id",
          autoIncrement: true,
        });
        store.createIndex("type", "type", { unique: false });
        store.createIndex("tempId", "tempId", { unique: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function getAllPending(db) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction("pending-items", "readonly");
    const store = tx.objectStore("pending-items");
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function deleteItem(db, id) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction("pending-items", "readwrite");
    const store = tx.objectStore("pending-items");
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}
