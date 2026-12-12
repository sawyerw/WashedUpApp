// js/dev-seed.js — DEV ONLY console tools.
//
// main.js loads this only on Live Server (localhost / 127.0.0.1), never on
// GitHub Pages. Do NOT add this file to APP_FILES in sw.js.
// (The sample finds themselves live in sample-finds.js, which the Profile
// page's "Try it out" box also uses, so they work on GitHub Pages too.)
//
// In the browser console (F12 → Console):
//   await washedUp.seed()           adds 9 sample finds with placeholder photos
//   await washedUp.clearSamples()   removes only the sample finds
//   await washedUp.db.getAllFinds() lists every find
//   await washedUp.stats()          shows the stats numbers

import * as db from './db.js';
import * as settings from './settings.js';
import { loadSampleFinds, removeSampleFinds, getSampleFinds } from './sample-finds.js';

async function seed({ force = false } = {}) {
  const added = await loadSampleFinds({ force });
  if (added) console.info(`[dev] Added ${added} sample finds.`);
  else console.warn('[dev] Sample finds already exist. Run washedUp.clearSamples() first, or washedUp.seed({ force: true }).');
  return getSampleFinds();
}

async function clearSamples() {
  const removed = await removeSampleFinds();
  console.info(`[dev] Removed ${removed} sample finds.`);
  return removed;
}

export function exposeDevTools() {
  window.washedUp = {
    db,
    settings,
    seed,
    clearSamples,
    stats: () => db.getStats(),
  };
  console.info('[dev] Washed Up dev tools ready. Try: await washedUp.seed()');
}
