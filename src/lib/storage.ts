// IndexedDB wrapper for downloads + watch history. Browser-only.
const DB_NAME = "moviary";
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("IndexedDB unavailable"));
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("downloads")) {
        db.createObjectStore("downloads", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("history")) {
        const s = db.createObjectStore("history", { keyPath: "id" });
        s.createIndex("updatedAt", "updatedAt");
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    const req = fn(s);
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(req.error);
  });
}

export interface DownloadRecord {
  id: string;
  subjectId: string;
  title: string;
  cover: string;
  resolution: string;
  size: number;
  duration: number;
  blob: Blob;
  mime: string;
  createdAt: number;
}

export interface HistoryRecord {
  id: string; // subjectId
  subjectId: string;
  title: string;
  cover: string;
  position: number;
  duration: number;
  updatedAt: number;
}

export const downloads = {
  async list(): Promise<DownloadRecord[]> {
    return tx<DownloadRecord[]>("downloads", "readonly", (s) => s.getAll());
  },
  async get(id: string): Promise<DownloadRecord | undefined> {
    return tx<DownloadRecord | undefined>("downloads", "readonly", (s) => s.get(id));
  },
  async save(rec: DownloadRecord): Promise<void> {
    await tx("downloads", "readwrite", (s) => s.put(rec));
  },
  async remove(id: string): Promise<void> {
    await tx("downloads", "readwrite", (s) => s.delete(id));
  },
};

export const history = {
  async list(): Promise<HistoryRecord[]> {
    const all = await tx<HistoryRecord[]>("history", "readonly", (s) => s.getAll());
    return all.sort((a, b) => b.updatedAt - a.updatedAt);
  },
  async upsert(rec: HistoryRecord): Promise<void> {
    await tx("history", "readwrite", (s) => s.put(rec));
  },
  async get(id: string): Promise<HistoryRecord | undefined> {
    return tx<HistoryRecord | undefined>("history", "readonly", (s) => s.get(id));
  },
  async remove(id: string): Promise<void> {
    await tx("history", "readwrite", (s) => s.delete(id));
  },
};

/** Download remote stream into a Blob with progress callback. */
export async function downloadToBlob(
  url: string,
  onProgress?: (loaded: number, total: number) => void,
): Promise<{ blob: Blob; mime: string }> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed: ${res.status}`);
  const total = Number(res.headers.get("content-length") || 0);
  const mime = res.headers.get("content-type") || "video/mp4";
  if (!res.body) {
    const blob = await res.blob();
    onProgress?.(blob.size, blob.size);
    return { blob, mime };
  }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      loaded += value.length;
      onProgress?.(loaded, total);
    }
  }
  // Cast to BlobPart[] — Uint8Array is a valid BlobPart in browsers
  return { blob: new Blob(chunks as unknown as BlobPart[], { type: mime }), mime };
}