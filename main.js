// =========================================================
// main.js – entry point (loaded by index.html)
//   1. starts the page router
//   2. registers the service worker so the app is installable
// =========================================================

import { startRouter } from './js/router.js';

startRouter();

// The service worker only works on https:// or localhost
// (Live Server and GitHub Pages both qualify).
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .catch((error) => console.error('Service worker registration failed:', error));
  });
}
