import type { AppState } from "./types";

/**
 * Everything lives in the browser's IndexedDB: the app state as one record, and each
 * audio recording as its own record so large blobs are not rewritten on every change.
 */

const DB_NAME = "langy";
const DB_VERSION = 1;
const STATE_STORE = "state";
const AUDIO_STORE = "audio";
const STATE_KEY = "app";

export interface StoredAudio {
  id: string;
  type: string;
  data: ArrayBuffer;
  /** Set once the clip has been through cleanRecording (trimmed, denoised, levelled). */
  cleaned?: boolean;
  /** The clip as first stored, kept when an older recording was cleaned up later. */
  original?: { type: string; data: ArrayBuffer };
}

let dbPromise: Promise<IDBDatabase> | undefined;

function openDb(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STATE_STORE)) db.createObjectStore(STATE_STORE);
      if (!db.objectStoreNames.contains(AUDIO_STORE)) db.createObjectStore(AUDIO_STORE, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

async function run<T>(
  store: string,
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const request = action(tx.objectStore(store));
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export function loadState(): Promise<AppState | undefined> {
  return run<AppState | undefined>(STATE_STORE, "readonly", (s) => s.get(STATE_KEY));
}

export async function saveState(state: AppState): Promise<void> {
  await run(STATE_STORE, "readwrite", (s) => s.put(state, STATE_KEY));
}

/** Stores a cleaned clip. `original` keeps the untouched bytes of a clip that was cleaned after the fact. */
export async function putAudio(id: string, blob: Blob, original?: StoredAudio["original"]): Promise<void> {
  const record: StoredAudio = { id, type: blob.type, data: await blob.arrayBuffer(), cleaned: true };
  if (original) record.original = original;
  await run(AUDIO_STORE, "readwrite", (s) => s.put(record));
}

export async function getAudio(id: string): Promise<Blob | undefined> {
  const record = await run<StoredAudio | undefined>(AUDIO_STORE, "readonly", (s) => s.get(id));
  return record ? new Blob([record.data], { type: record.type }) : undefined;
}

export async function deleteAudio(id: string): Promise<void> {
  await run(AUDIO_STORE, "readwrite", (s) => s.delete(id));
}

export function getAllAudio(): Promise<StoredAudio[]> {
  return run<StoredAudio[]>(AUDIO_STORE, "readonly", (s) => s.getAll());
}

export async function clearAudio(): Promise<void> {
  await run(AUDIO_STORE, "readwrite", (s) => s.clear());
}
