// js/settings.js — small profile settings, saved in localStorage.
// (The avatar photo is too big for localStorage, so it lives in IndexedDB: see db.js.)
//
// The Gemini key is only ever stored here, on this device. It is never in the
// code, never on GitHub, and only sent to Google when identifying a photo.

const PREFIX = 'washedUp.';
const DEFAULTS = {
  name: '',
  phrase: '', // fun public status line
  geminiKey: '',
};

// Fired on `window` whenever a setting changes, so every .js-avatar / name can update.
export const SETTINGS_CHANGED = 'washedup:settings-changed';

function checkKey(key) {
  if (!(key in DEFAULTS)) {
    throw new Error(`Unknown setting "${key}". Use one of: ${Object.keys(DEFAULTS).join(', ')}.`);
  }
}

/** Returns one setting, or its default ('') if it was never set. */
export function getSetting(key) {
  checkKey(key);
  try {
    return localStorage.getItem(PREFIX + key) ?? DEFAULTS[key];
  } catch {
    return DEFAULTS[key]; // storage blocked (e.g. some private-browsing modes)
  }
}

/** Returns every setting as one object: { name, phrase, geminiKey } */
export function getSettings() {
  return Object.fromEntries(Object.keys(DEFAULTS).map((key) => [key, getSetting(key)]));
}

/** Saves a setting. An empty value removes it. Returns false if saving failed. */
export function setSetting(key, value) {
  checkKey(key);
  const clean = String(value ?? '').trim();
  try {
    if (clean) localStorage.setItem(PREFIX + key, clean);
    else localStorage.removeItem(PREFIX + key);
  } catch (err) {
    console.warn('[settings] Could not save', key, err);
    return false;
  }
  window.dispatchEvent(new CustomEvent(SETTINGS_CHANGED, { detail: { key } }));
  return true;
}

export function hasGeminiKey() {
  return getSetting('geminiKey') !== '';
}

/** Removes every setting. Pairs with clearAllData() in db.js. */
export function clearSettings() {
  Object.keys(DEFAULTS).forEach((key) => setSetting(key, ''));
}
