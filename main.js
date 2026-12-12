// =========================================================
// main.js – entry point (loaded by index.html)
//   1. starts the page router
//   2. registers the service worker so the app is installable
//   3. keeps every avatar picture up to date (js/avatar.js)
// =========================================================

import { startRouter } from './js/router.js';
import { requestPersistentStorage } from './js/db.js';
import { startAvatars } from './js/avatar.js';

startRouter();
startAvatars(); // every .js-avatar shows the saved profile photo

// The service worker only works on https:// or localhost
// (Live Server and GitHub Pages both qualify).
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .catch((error) => console.error('Service worker registration failed:', error));
  });
}

requestPersistentStorage();

// Dev-only console tools: Live Server only, never on GitHub Pages
if (['localhost', '127.0.0.1'].includes(location.hostname)) {
  import('./js/dev-seed.js').then((m) => m.exposeDevTools());
}