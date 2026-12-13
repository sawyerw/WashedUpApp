// js/lazy-photos.js — loads find photos only when they're about to scroll into view.
//
// How it works:
//   1. A card renders its photo as an <img> with a data-photo-id and NO src:
//        <img data-photo-id="${find.id}" alt="Photo of ${title}" width="400" height="400">
//   2. The page calls lazyLoadPhotos(container) after rendering.
//   3. When an image gets within 300px of the screen, its photo is read from
//      IndexedDB and shown. Off-screen photos are never read at all.
//   4. When leaving the page, call releasePhotos() to free the memory.
//
// Cards are small, so they show a THUMBNAIL (about 480px) instead of the full
// 1600px photo: roughly 6× less to load and decode. The thumbnail is made the
// first time a card needs it and saved, so later visits are instant.
// Find Detail and Share still use the full photo.
//
// Each <img> gets a data-photo-state of "loading", "loaded", "missing" or "error",
// so CSS can show a placeholder or fade the photo in (styled in step 4).

import { getPhoto, getThumb, saveThumb } from './db.js';
import { resizePhoto } from './image-utils.js';

const THUMB_SIZE = { maxSize: 480, quality: 0.8 };

const activeURLs = new Set();
let observer = null;

function getObserver() {
  if (observer || !('IntersectionObserver' in window)) return observer;
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          observer.unobserve(entry.target);
          loadInto(entry.target);
        }
      }
    },
    { rootMargin: '300px 0px' } // start loading a little before it's visible
  );
  return observer;
}

async function loadInto(img) {
  const id = img.dataset.photoId;
  if (!id || img.dataset.photoState) return;
  img.dataset.photoState = 'loading';

  try {
    const blob = await getThumbnail(id);
    if (!blob) {
      img.dataset.photoState = 'missing';
      return;
    }
    const url = URL.createObjectURL(blob);
    activeURLs.add(url);
    img.addEventListener('load', () => (img.dataset.photoState = 'loaded'), { once: true });
    img.src = url;
  } catch (err) {
    console.warn('[lazy-photos] Could not load photo', id, err);
    img.dataset.photoState = 'error';
  }
}

// The saved thumbnail, or makes one from the full photo (and saves it)
async function getThumbnail(id) {
  const thumb = await getThumb(id);
  if (thumb) return thumb;

  const photo = await getPhoto(id);
  if (!photo) return null;
  try {
    const small = await resizePhoto(photo, THUMB_SIZE);
    saveThumb(id, small).catch((err) => console.warn('[lazy-photos] Could not save thumbnail', id, err));
    return small;
  } catch (err) {
    console.warn('[lazy-photos] Could not make a thumbnail, using the full photo', id, err);
    return photo;
  }
}

/** Watches every not-yet-loaded <img data-photo-id> inside container. */
export function lazyLoadPhotos(container = document) {
  const io = getObserver();
  container
    .querySelectorAll('img[data-photo-id]:not([data-photo-state])')
    .forEach((img) => (io ? io.observe(img) : loadInto(img)));
}

/** Loads one photo right away (e.g. the big photo on Find Detail). Returns a URL or null. */
export async function getPhotoURL(id) {
  const blob = await getPhoto(id);
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  activeURLs.add(url);
  return url;
}

/** Call when leaving a page: stops watching and frees every photo's memory. */
export function releasePhotos() {
  observer?.disconnect();
  activeURLs.forEach((url) => URL.revokeObjectURL(url));
  activeURLs.clear();
}
