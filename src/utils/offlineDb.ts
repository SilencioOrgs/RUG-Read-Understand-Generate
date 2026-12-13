import { BookmarkedEquation, ChatMessage, PdfDocumentItem } from '../types';

const DB_NAME = 'rug_offline_db_v1';
const DB_VERSION = 1;

const STORES = {
  pdfs: 'pdfs',
  pdfBlobs: 'pdfBlobs',
  kv: 'kv',
} as const;

export interface StoredPdfBlob {
  pdfId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  buffer: ArrayBuffer;
  savedAt: number;
}

export interface OfflineWorkspaceSnapshot {
  pdfs: PdfDocumentItem[];
  bookmarks: BookmarkedEquation[];
  chatHistory: Record<string, ChatMessage[]>;
}

function isIndexedDbAvailable(): boolean {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbAvailable()) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORES.pdfs)) {
        db.createObjectStore(STORES.pdfs, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.pdfBlobs)) {
        db.createObjectStore(STORES.pdfBlobs, { keyPath: 'pdfId' });
      }
      if (!db.objectStoreNames.contains(STORES.kv)) {
        db.createObjectStore(STORES.kv);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

function txPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

export async function savePdfBlobOffline(
  pdfId: string,
  fileName: string,
  buffer: ArrayBuffer,
  mimeType = 'application/pdf',
): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  const db = await openOfflineDb();
  const tx = db.transaction(STORES.pdfBlobs, 'readwrite');
  const record: StoredPdfBlob = {
    pdfId,
    fileName,
    mimeType,
    sizeBytes: buffer.byteLength,
    buffer,
    savedAt: Date.now(),
  };
  await txPromise(tx.objectStore(STORES.pdfBlobs).put(record));
  db.close();
}

export async function getPdfBlobOffline(pdfId: string): Promise<StoredPdfBlob | null> {
  if (!isIndexedDbAvailable()) return null;
  const db = await openOfflineDb();
  const tx = db.transaction(STORES.pdfBlobs, 'readonly');
  const result = await txPromise(tx.objectStore(STORES.pdfBlobs).get(pdfId));
  db.close();
  return (result as StoredPdfBlob | undefined) ?? null;
}

export async function deletePdfBlobOffline(pdfId: string): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  const db = await openOfflineDb();
  const tx = db.transaction([STORES.pdfBlobs, STORES.pdfs], 'readwrite');
  tx.objectStore(STORES.pdfBlobs).delete(pdfId);
  tx.objectStore(STORES.pdfs).delete(pdfId);
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Delete failed'));
  });
  db.close();
}

export async function syncPdfsToOfflineDb(pdfs: PdfDocumentItem[]): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  const db = await openOfflineDb();
  const tx = db.transaction(STORES.pdfs, 'readwrite');
  const store = tx.objectStore(STORES.pdfs);
  store.clear();
  for (const item of pdfs) {
    store.put(item);
  }
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Sync PDFs failed'));
  });
  db.close();
}

export async function saveWorkspaceKvOffline(
  key: 'bookmarks' | 'chatHistory',
  value: BookmarkedEquation[] | Record<string, ChatMessage[]>,
): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  const db = await openOfflineDb();
  const tx = db.transaction(STORES.kv, 'readwrite');
  await txPromise(tx.objectStore(STORES.kv).put(value, key));
  db.close();
}

export async function loadOfflineWorkspace(): Promise<OfflineWorkspaceSnapshot | null> {
  if (!isIndexedDbAvailable()) return null;
  try {
    const db = await openOfflineDb();
    const tx = db.transaction([STORES.pdfs, STORES.kv], 'readonly');
    const [pdfsRaw, bookmarksRaw, chatRaw] = await Promise.all([
      txPromise(tx.objectStore(STORES.pdfs).getAll()),
      txPromise(tx.objectStore(STORES.kv).get('bookmarks')),
      txPromise(tx.objectStore(STORES.kv).get('chatHistory')),
    ]);
    db.close();
    return {
      pdfs: Array.isArray(pdfsRaw) ? (pdfsRaw as PdfDocumentItem[]) : [],
      bookmarks: Array.isArray(bookmarksRaw) ? (bookmarksRaw as BookmarkedEquation[]) : [],
      chatHistory:
        chatRaw && typeof chatRaw === 'object' && !Array.isArray(chatRaw)
          ? (chatRaw as Record<string, ChatMessage[]>)
          : {},
    };
  } catch {
    return null;
  }
}

export async function clearOfflineDbAll(): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  try {
    const db = await openOfflineDb();
    const tx = db.transaction([STORES.pdfs, STORES.pdfBlobs, STORES.kv], 'readwrite');
    tx.objectStore(STORES.pdfs).clear();
    tx.objectStore(STORES.pdfBlobs).clear();
    tx.objectStore(STORES.kv).clear();
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Clear failed'));
    });
    db.close();
  } catch {
    // ignore cleanup errors
  }
}

export function bytesToRoundedMb(bytes: number): number {
  if (!Number.isFinite(bytes) || bytes <= 0) return 0;
  return Math.round((bytes / (1024 * 1024)) * 10) / 10;
}

export async function estimateOfflineStorageMb(): Promise<number> {
  if (!isIndexedDbAvailable()) return 0;
  try {
    let totalBytes = 0;
    const db = await openOfflineDb();
    const tx = db.transaction([STORES.pdfBlobs, STORES.pdfs], 'readonly');
    const [blobs, pdfs] = await Promise.all([
      txPromise(tx.objectStore(STORES.pdfBlobs).getAll()),
      txPromise(tx.objectStore(STORES.pdfs).getAll()),
    ]);
    db.close();

    if (Array.isArray(blobs)) {
      for (const b of blobs as StoredPdfBlob[]) {
        totalBytes += typeof b.sizeBytes === 'number' ? b.sizeBytes : 0;
      }
    }
    if (Array.isArray(pdfs)) {
      totalBytes += new TextEncoder().encode(JSON.stringify(pdfs)).byteLength;
    }
    return bytesToRoundedMb(totalBytes);
  } catch {
    return 0;
  }
}
