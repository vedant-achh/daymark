// Photos on an entry. They live in this browser's IndexedDB and nowhere else: never uploaded, never in the database, and
// never hashed into the chain, so adding or deleting one changes no entry's hash or receipt. Each is keyed to the worker
// by `mark` (the short hash of the worker's id that the layout hands OfflineGuard) and to the entry by `root`, the seq of
// the first version of the entry, so a fix keeps its photos.
//
// Every IndexedDB call can fail (a private window, a full disk, blocked storage), so each one is inside a try and answers
// with a reason instead of throwing. The callers turn a reason into a calm line.

export const MAX_PHOTOS = 3;
const MAX_SIDE = 1280;
const QUALITY = 0.7;
const DB = "daymark-photos";
const STORE = "photos";
const CHANGED = "dm-photos";

export type Photo = { id: number; mark: string; root: number; date: string; employerId: string; blob: Blob; addedAt: number };
export type AddResult = { ok: true } | { ok: false; reason: "no_room" | "full" | "unreadable" };

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE, { keyPath: "id", autoIncrement: true }).createIndex("mark", "mark");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("photo store blocked"));
  });
}

// One transaction on a fresh connection, closed when it ends, so clearPhotos is never held up by an open one.
async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = work(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

// Counts per entry are read by every Log row, so one read serves them all until a photo is added or deleted.
let counts: { mark: string; byRoot: Promise<Map<number, number>> } | null = null;
const changed = () => {
  counts = null;
  if (typeof window !== "undefined") window.dispatchEvent(new Event(CHANGED));
};
// Registered when this module first loads, so it runs before any component's own listener and they see fresh counts.
if (typeof window !== "undefined") window.addEventListener(CHANGED, () => { counts = null; });
export const onPhotosChanged = (listener: () => void): (() => void) => {
  window.addEventListener(CHANGED, listener);
  return () => window.removeEventListener(CHANGED, listener);
};

// This worker's photos, oldest first, or null when the browser won't open its store.
export async function listPhotos(mark: string): Promise<Photo[] | null> {
  try {
    const all = await run("readonly", (store) => store.index("mark").getAll(mark) as IDBRequest<Photo[]>);
    return all.toSorted((a, b) => a.addedAt - b.addedAt);
  } catch {
    return null;
  }
}

export function photoCounts(mark: string): Promise<Map<number, number>> {
  if (counts?.mark !== mark) {
    const byRoot = listPhotos(mark).then((all) => {
      const map = new Map<number, number>();
      for (const photo of all ?? []) map.set(photo.root, (map.get(photo.root) ?? 0) + 1);
      return map;
    });
    counts = { mark, byRoot };
  }
  return counts.byRoot;
}

// Redraws the picture at most MAX_SIDE on its long side as a JPEG. A transparent PNG is flattened onto white first.
async function downscale(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => createImageBitmap(file));
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("no canvas");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALITY));
  if (!blob) throw new Error("no jpeg");
  return blob;
}

export async function addPhoto(mark: string, entry: Pick<Photo, "root" | "date" | "employerId">, file: Blob): Promise<AddResult> {
  const held = await listPhotos(mark);
  if (held === null) return { ok: false, reason: "no_room" };
  if (held.filter((photo) => photo.root === entry.root).length >= MAX_PHOTOS) return { ok: false, reason: "full" };
  let blob: Blob;
  try {
    blob = await downscale(file);
  } catch {
    return { ok: false, reason: "unreadable" };
  }
  try {
    await run("readwrite", (store) => store.add({ mark, ...entry, blob, addedAt: Date.now() }));
  } catch {
    return { ok: false, reason: "no_room" };
  }
  changed();
  return { ok: true };
}

export async function deletePhoto(id: number): Promise<boolean> {
  try {
    await run("readwrite", (store) => store.delete(id));
  } catch {
    return false;
  }
  changed();
  return true;
}

// Every photo on this phone, for whoever it was. Called with the offline copies when the worker changes or leaves.
export function clearPhotos(): Promise<void> {
  counts = null;
  return new Promise((resolve) => {
    try {
      const request = indexedDB.deleteDatabase(DB);
      request.onsuccess = request.onerror = request.onblocked = () => resolve();
    } catch {
      resolve(); // no IndexedDB, so no photo was kept
    }
  });
}

// The print view waits for its photos before it opens the print dialog, so the page isn't printed without them.
let printHold: { promise: Promise<void>; release: () => void } | null = null;
export function holdPrint(): () => void {
  if (!printHold) {
    let release = () => {};
    const promise = new Promise<void>((resolve) => { release = resolve; });
    printHold = { promise, release };
  }
  const { release } = printHold;
  return () => { release(); printHold = null; };
}
export const printReady = (): Promise<void> => printHold?.promise ?? Promise.resolve();
