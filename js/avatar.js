// js/avatar.js — keeps every profile picture in the app up to date.
//
// Any <img class="js-avatar"> (the phone header button, the sidebar's Profile
// link, the big one on the Profile page) shows the saved avatar photo, or the
// default avatar when there isn't one. When the photo changes (db.js fires
// AVATAR_CHANGED), they all update at once.

import { getAvatar, AVATAR_CHANGED } from './db.js';

export const DEFAULT_AVATAR = 'icons/avatar-default.svg';

let currentURL = null; // a temporary blob: URL for the saved photo

/** The src to use for an avatar <img> right now. */
export function avatarSrc() {
  return currentURL || DEFAULT_AVATAR;
}

/** True when the user has uploaded their own photo. */
export function hasCustomAvatar() {
  return Boolean(currentURL);
}

async function refresh() {
  let blob = null;
  try {
    blob = await getAvatar();
  } catch (err) {
    console.warn('[avatar] Could not load the profile photo', err);
  }

  const oldURL = currentURL;
  currentURL = blob ? URL.createObjectURL(blob) : null;
  document.querySelectorAll('.js-avatar').forEach((img) => {
    img.src = avatarSrc();
  });
  if (oldURL) URL.revokeObjectURL(oldURL); // free the old photo's memory
}

/** Called once by main.js when the app starts. */
export function startAvatars() {
  refresh();
  window.addEventListener(AVATAR_CHANGED, refresh);
}
