// js/db.js — IndexedDB data layer for Washed Up.
//
// Three stores:
//   finds  — the text data for each find (title, category, beach, etc.)
//   photos — the photo Blob for each find, keyed by the find's id, plus a
//            small thumbnail for cards, keyed "<id>#thumb" (see lazy-photos.js)
//   meta   — one-off things, like the profile avatar photo
//
// Photos are kept apart from finds on purpose: the Journal can list every find
// instantly without reading a single photo, and photos load one at a time
// only when a card scrolls into view (see lazy-photos.js).
//
// Every function here is async and returns a Promise, so use `await`.

const DB_NAME = 'washed-up';
const DB_VERSION = 1;
const FINDS = 'finds';
const PHOTOS = 'photos';
const META = 'meta';

export const VALID_CATEGORIES = ['litter', 'plant', 'animal', 'object'];

// Fired on `window` after any add / update / delete, so pages can refresh.
// Usage: window.addEventListener(FINDS_CHANGED, (e) => console.log(e.detail));
export const FINDS_CHANGED = 'washedup:finds-changed';
export const AVATAR_CHANGED = 'washedup:avatar-changed';

// Fields a page is allowed to set. Anything else passed in is ignored.
// `sample` marks fake finds made by dev-seed.js so they can be cleared later.
const EDITABLE_FIELDS = [
  'title', 'category', 'aiNotes', 'description', 'beachName',
  'lat', 'lng', 'date', 'cleaned', 'cleanedDate', 'sample',
];

/* ---------- Opening the database ---------- */

let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('This browser does not support IndexedDB.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    // Runs the first time, and again whenever DB_VERSION goes up.
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(FINDS)) {
        const finds = db.createObjectStore(FINDS, { keyPath: 'id' });
        finds.createIndex('date', 'date');
        finds.createIndex('category', 'category');
      }
      if (!db.objectStoreNames.contains(PHOTOS)) db.createObjectStore(PHOTOS);
      if (!db.objectStoreNames.contains(META)) db.createObjectStore(META);
    };

    request.onsuccess = () => {
      const db = request.result;
      // If a newer version of the app opens in another tab, step aside.
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error);
    };

    request.onblocked = () => {
      console.warn('[db] Close other Washed Up tabs so the database can update.');
    };
  });

  return dbPromise;
}

/* ---------- Small helpers ---------- */

// Turns an IndexedDB request into a Promise.
function promisify(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Resolves when a whole transaction has been saved.
function transactionDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('The save was cancelled.'));
  });
}

async function readStore(name) {
  const db = await openDB();
  return db.transaction(name, 'readonly').objectStore(name);
}

// Thumbnails live in the photos store too, under their own key
const thumbKey = (id) => `${id}#thumb`;

function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

// Today's date in the user's own time zone, as YYYY-MM-DD.
export function today() {
  return new Date().toLocaleDateString('en-CA');
}

function toNumberOrNull(value) {
  if (value === '' || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function pickEditable(data = {}) {
  const out = {};
  for (const key of EDITABLE_FIELDS) {
    if (key in data) out[key] = data[key];
  }
  return out;
}

// Cleans up a find before it's saved and enforces the app's rules.
function normalizeFind(find) {
  if (!VALID_CATEGORIES.includes(find.category)) {
    throw new Error(
      `Unknown category "${find.category}". Use one of: ${VALID_CATEGORIES.join(', ')}.`
    );
  }

  find.title = String(find.title ?? '').trim();
  find.description = String(find.description ?? '').trim();
  find.aiNotes = String(find.aiNotes ?? '').trim();
  find.beachName = String(find.beachName ?? '').trim();
  find.lat = toNumberOrNull(find.lat);
  find.lng = toNumberOrNull(find.lng);
  find.date = find.date || today();
  find.sample = Boolean(find.sample);

  // Rule: only litter can be marked cleaned.
  find.cleaned = find.category === 'litter' && Boolean(find.cleaned);
  find.cleanedDate = find.cleaned ? find.cleanedDate || today() : null;

  return find;
}

// Newest date first; finds on the same day are ordered by when they were added.
function newestFirst(a, b) {
  return (
    (b.date || '').localeCompare(a.date || '') ||
    (b.createdAt || '').localeCompare(a.createdAt || '')
  );
}

function announce(type, id) {
  window.dispatchEvent(new CustomEvent(FINDS_CHANGED, { detail: { type, id } }));
}

/* ---------- Finds ---------- */

/**
 * Saves a new find. Returns the saved find (with its new id).
 * @param {object} data  title, category, description, beachName, lat, lng, date, aiNotes…
 * @param {Blob} [photo] usually the result of resizePhoto() from image-utils.js
 */
export async function addFind(data, photo = null) {
  const now = new Date().toISOString();
  const find = normalizeFind({
    ...pickEditable(data),
    id: newId(),
    hasPhoto: Boolean(photo),
    createdAt: now,
    updatedAt: now,
  });

  const db = await openDB();
  const tx = db.transaction([FINDS, PHOTOS], 'readwrite');
  tx.objectStore(FINDS).add(find);
  if (photo) tx.objectStore(PHOTOS).put(photo, find.id);
  await transactionDone(tx);

  announce('add', find.id);
  return find;
}

/** Returns one find, or null if it doesn't exist. Does not include the photo. */
export async function getFind(id) {
  const store = await readStore(FINDS);
  return (await promisify(store.get(id))) ?? null;
}

/** Returns every find, newest first. Does not include photos. */
export async function getAllFinds() {
  const store = await readStore(FINDS);
  const finds = await promisify(store.getAll());
  return finds.sort(newestFirst);
}

/**
 * Changes some fields of a find. Only the fields you pass are changed.
 * @param {string} id
 * @param {object} changes  e.g. { title: 'New title', category: 'plant' }
 * @param {Blob|null} [photo]  pass a Blob to replace the photo, or null to remove it;
 *                             leave it out to keep the current photo.
 */
export async function updateFind(id, changes = {}, photo) {
  const db = await openDB();
  const tx = db.transaction([FINDS, PHOTOS], 'readwrite');
  const done = transactionDone(tx);
  const finds = tx.objectStore(FINDS);

  const existing = await promisify(finds.get(id));
  if (!existing) {
    tx.abort();
    await done.catch(() => {});
    throw new Error(`No find with id "${id}".`);
  }

  const updated = normalizeFind({
    ...existing,
    ...pickEditable(changes),
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  });

  if (photo !== undefined) {
    const photos = tx.objectStore(PHOTOS);
    if (photo) photos.put(photo, id);
    else photos.delete(id);
    photos.delete(thumbKey(id)); // the old thumbnail no longer matches
    updated.hasPhoto = Boolean(photo);
  }

  finds.put(updated);
  await done;

  announce('update', id);
  return updated;
}

/** Marks a litter find as cleaned (or un-cleaned). Throws for other categories. */
export async function markCleaned(id, cleaned = true) {
  const find = await getFind(id);
  if (!find) throw new Error(`No find with id "${id}".`);
  if (find.category !== 'litter') {
    throw new Error('Only litter can be marked as cleaned.');
  }
  return updateFind(id, { cleaned, cleanedDate: cleaned ? today() : null });
}

/** Deletes a find and its photo. */
export async function deleteFind(id) {
  const db = await openDB();
  const tx = db.transaction([FINDS, PHOTOS], 'readwrite');
  tx.objectStore(FINDS).delete(id);
  tx.objectStore(PHOTOS).delete(id);
  tx.objectStore(PHOTOS).delete(thumbKey(id));
  await transactionDone(tx);
  announce('delete', id);
}

/* ---------- Photos ---------- */

/** Returns the photo Blob for a find, or null. Prefer lazy-photos.js in pages. */
export async function getPhoto(id) {
  const store = await readStore(PHOTOS);
  return (await promisify(store.get(id))) ?? null;
}

/** Returns the small card-sized copy of a find's photo, or null if not made yet. */
export async function getThumb(id) {
  const store = await readStore(PHOTOS);
  return (await promisify(store.get(thumbKey(id)))) ?? null;
}

/** Saves the small card-sized copy of a find's photo. */
export async function saveThumb(id, blob) {
  const db = await openDB();
  const tx = db.transaction(PHOTOS, 'readwrite');
  tx.objectStore(PHOTOS).put(blob, thumbKey(id));
  await transactionDone(tx);
}

/* ---------- Stats (for the Journal header and Profile) ---------- */

/**
 * Pass in finds you already loaded to skip a second read.
 * Returns { total, litterCleaned, beachesVisited, byCategory: { litter, plant, animal, object } }
 */
export async function getStats(finds) {
  const list = finds ?? (await getAllFinds());
  const byCategory = Object.fromEntries(VALID_CATEGORIES.map((c) => [c, 0]));
  const beaches = new Set();
  let litterCleaned = 0;

  for (const find of list) {
    if (find.category in byCategory) byCategory[find.category] += 1;
    if (find.cleaned) litterCleaned += 1;
    if (find.beachName) beaches.add(find.beachName.toLowerCase());
  }

  return { total: list.length, litterCleaned, beachesVisited: beaches.size, byCategory };
}

/* ---------- Avatar (profile photo) ---------- */

export async function getAvatar() {
  const store = await readStore(META);
  return (await promisify(store.get('avatar'))) ?? null;
}

/** Pass a Blob to save a new avatar, or null to go back to the default. */
export async function setAvatar(blob) {
  const db = await openDB();
  const tx = db.transaction(META, 'readwrite');
  if (blob) tx.objectStore(META).put(blob, 'avatar');
  else tx.objectStore(META).delete('avatar');
  await transactionDone(tx);
  window.dispatchEvent(new CustomEvent(AVATAR_CHANGED));
}

/* ---------- Whole-app ---------- */

/** Deletes every find, photo, and the avatar. For a "Delete all my data" button. */
export async function clearAllData() {
  const db = await openDB();
  const tx = db.transaction([FINDS, PHOTOS, META], 'readwrite');
  tx.objectStore(FINDS).clear();
  tx.objectStore(PHOTOS).clear();
  tx.objectStore(META).clear();
  await transactionDone(tx);
  announce('clear', null);
  window.dispatchEvent(new CustomEvent(AVATAR_CHANGED));
}

/**
 * Asks the browser not to auto-delete our data when the device runs low on space.
 * Safe to call on every app start; returns true if storage is persistent.
 */
export async function requestPersistentStorage() {
  try {
    if (!navigator.storage?.persist) return false;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
