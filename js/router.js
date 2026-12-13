// =========================================================
// router.js – hash-based page switching
//
// URLs look like  index.html#/journal  or  #/find/abc123
// When the hash changes, we look up the matching page module,
// draw it into <main>, highlight the active tab, update the
// tab title, and move keyboard/screen-reader focus to the page.
// =========================================================

// Route name → a function that loads that page's code.
// Pages load only when they're first opened (then they're remembered), so
// e.g. the Journal never downloads the Map page or its map library.
//
// Every page module exports:
//   title  (string)            – used for the browser tab title
//   render(main, params)       – draws the page into <main>
// and can also export (optional):
//   beforeLeave()              – return false (or a Promise of false) to stay
//                                on the page, e.g. "Discard this find?"
//   cleanup()                  – runs after leaving, to free memory/listeners
const routes = {
  journal: () => import('./pages/journal.js'),
  add: () => import('./pages/add-find.js'),
  find: () => import('./pages/find-detail.js'),   // #/find/:id  (opened from Journal or Map, not a tab)
  map: () => import('./pages/map.js'),
  profile: () => import('./pages/profile.js'),
};

const DEFAULT_ROUTE = 'journal';

let currentPage = null;   // the page module on screen now
let currentHash = '';     // its hash, so we can go back to it if leaving is cancelled

// Turns "#/find/abc123" into { name: "find", params: ["abc123"] }
function parseHash() {
  const parts = window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [name = DEFAULT_ROUTE, ...params] = parts;
  return { name, params };
}

// Marks the matching nav link with aria-current="page"
function updateActiveTab(name) {
  // Find Detail belongs to the Journal section, so keep Journal highlighted
  const tabName = name === 'find' ? 'journal' : name;

  document.querySelectorAll('[data-route]').forEach((link) => {
    if (link.dataset.route === tabName) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

// Draws the page for the current hash
async function handleRoute() {
  const main = document.getElementById('main');
  const { name, params } = parseHash();
  const loadPage = routes[name];

  // Unknown route → go to the default page
  if (!loadPage) {
    window.location.hash = `#/${DEFAULT_ROUTE}`;
    return;
  }

  // Let the current page stop the change (e.g. unsaved work)
  if (currentPage?.beforeLeave && window.location.hash !== currentHash) {
    const canLeave = await currentPage.beforeLeave();
    if (!canLeave) {
      // Put the old address back without triggering another page change
      history.replaceState(null, '', currentHash);
      return;
    }
  }

  let page;
  try {
    page = await loadPage();
  } catch (err) {
    console.error(err);
    currentPage?.cleanup?.();
    currentPage = null;
    currentHash = window.location.hash;
    main.innerHTML = `
      <h1>Page didn't load</h1>
      <p>Check your connection and try again.</p>
    `;
    return;
  }

  currentPage?.cleanup?.();
  main.innerHTML = '';
  await page.render(main, params);
  currentPage = page;
  currentHash = window.location.hash;

  updateActiveTab(name);
  document.title = `${page.title} · Washed Up`;
  window.scrollTo(0, 0);

  // Accessibility: move focus to the new page's heading so keyboard and
  // screen-reader users start at the top of the new content
  const heading = main.querySelector('h1');
  if (heading) {
    heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
  }
  document.getElementById('route-announcer').textContent = `${page.title} page`;
}

// Call once from main.js to start the router
export function startRouter() {
  window.addEventListener('hashchange', handleRoute);

  if (!window.location.hash) {
    // replaceState avoids adding an extra entry to the back-button history
    history.replaceState(null, '', `#/${DEFAULT_ROUTE}`);
  }
  handleRoute();
}
