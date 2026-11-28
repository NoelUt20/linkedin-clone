// Uploaded PDFs are far too big for localStorage, so they live in IndexedDB: the
// original file plus a rendered image of each page. The profile data keeps only
// the record's id (a document attachment's `fileId`). Everything stays in this
// browser; nothing is sent to a server.
const DB_NAME = "linkedin-clone-files";
const STORE = "files";
const HOUR_MS = 60 * 60 * 1000;

function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Runs one request inside a transaction and resolves with its result once the
// transaction has committed (so a failed write, e.g. a full disk, rejects).
async function withStore(mode, action) {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = action(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request?.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

// record: { id, name, size, pdf: Blob, pages: Blob[], pageCount, aspect, createdAt }
export const saveFile = (record) => withStore("readwrite", (store) => store.put(record));

export const getFile = (id) => withStore("readonly", (store) => store.get(id));

// Every file id the profiles still point at.
export function collectFileIds(profiles) {
  const ids = [];
  for (const { data } of profiles) {
    for (const post of data.posts ?? []) ids.push(post.attachment?.fileId);
    for (const item of [...(data.experience ?? []), ...(data.education ?? [])]) {
      ids.push(item.document?.fileId);
    }
  }
  return ids.filter(Boolean);
}

// Deletes files nothing refers to any more (removed posts, replaced uploads,
// deleted profiles). Recent files are kept, since one may belong to a dialog
// that's still open and not saved yet.
export async function pruneFiles(keepIds, minAgeMs = HOUR_MS) {
  const keep = new Set(keepIds);
  const db = await open();
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).openCursor().onsuccess = (event) => {
        const cursor = event.target.result;
        if (!cursor) return;
        const { id, createdAt } = cursor.value;
        if (!keep.has(id) && Date.now() - createdAt > minAgeMs) cursor.delete();
        cursor.continue();
      };
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
