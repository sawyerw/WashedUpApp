// =========================================================
// map.js – Map page (step 5)
// Your finds (coral stars) + community finds (Deep Cyan pins) on a Leaflet map.
//
// 5a: map tiles, your star pins, zoom-to-fit, small card in a popup
// 5b: community pins from data/community.json,
//     Mine / Community chips + category chips, phone "Filters" button
// 5c (this version):
//   - Phones: tapping a pin opens a bottom sheet with a wide card
//     (desktop/tablet keep the popup)
//   - Map / List switch in the panel. The list is also the
//     screen-reader-friendly way to browse the same finds.
// =========================================================

import { getAllFinds } from '../db.js';
import { renderFindCard, escapeHtml, formatDate, CATEGORIES } from '../components/find-card.js';
import { lazyLoadPhotos, releasePhotos } from '../lazy-photos.js';

export const title = 'Map';

// Leaflet (the map library) is loaded only when the Map page opens, using
// its small minified file. Its CSS goes in just before styles.css, so our
// map styles still win.
let L = null;
let leafletLoading = null;

function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (leafletLoading) return leafletLoading;

  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = 'lib/leaflet/leaflet.css';
  document.head.insertBefore(css, document.querySelector('link[href="styles.css"]'));

  leafletLoading = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'lib/leaflet/leaflet.js';
    script.onload = () => resolve(window.L);
    script.onerror = () => {
      leafletLoading = null; // let the next visit try again
      script.remove();
      reject(new Error('The map library could not be loaded.'));
    };
    document.head.append(script);
  });
  return leafletLoading;
}

// Default view when there's nothing to show: the Outer Banks, NC
const DEFAULT_CENTER = [35.75, -75.6];
const DEFAULT_ZOOM = 9;

// Map tiles.
// CARTO Voyager needs a free key (carto.com/basemaps/apikey, emailed in a
// minute, no account). Paste it between the quotes. Tile keys are meant to
// be public in web pages, so this one is OK in GitHub (unlike a password).
// With no key, the map uses the standard OpenStreetMap tiles instead.
const CARTO_KEY = '';

const OSM_CREDIT = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const TILES = CARTO_KEY
  ? {
      url: `https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=${CARTO_KEY}`,
      options: { attribution: `${OSM_CREDIT} &copy; <a href="https://carto.com/attributions">CARTO</a>`, maxZoom: 20 },
    }
  : {
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      options: { attribution: OSM_CREDIT, maxZoom: 19 },
    };

// Same breakpoint as styles.css: under 768px = phone layout (bottom sheet)
const PHONE_QUERY = window.matchMedia('(max-width: 767px)');
const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)');

// Pin shapes (shape + color differ, so pins never rely on color alone)
// Yours: coral star. Community: Deep Cyan teardrop pin with a porcelain dot.
const STAR_SVG = `
  <svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true" focusable="false">
    <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"
          fill="#FF7C5F" stroke="#492627" stroke-width="1.5" stroke-linejoin="round"/>
  </svg>`;

const PIN_SVG = `
  <svg viewBox="0 0 24 32" width="30" height="40" aria-hidden="true" focusable="false">
    <path d="M12 1C6 1 1.5 5.4 1.5 11.2 1.5 19 12 31 12 31s10.5-12 10.5-19.8C22.5 5.4 18 1 12 1z"
          fill="#2B6778" stroke="#FFFDF7" stroke-width="1.5"/>
    <circle cx="12" cy="11.2" r="4" fill="#FFFDF7"/>
  </svg>`;

// Small versions for the Mine / Community chips and the list rows
const STAR_ICON = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill="#FF7C5F" stroke="#492627" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
const PIN_ICON = `<svg viewBox="0 0 24 32" width="16" height="20" aria-hidden="true" focusable="false"><path d="M12 1C6 1 1.5 5.4 1.5 11.2 1.5 19 12 31 12 31s10.5-12 10.5-19.8C22.5 5.4 18 1 12 1z" fill="#2B6778" stroke="#FFFDF7" stroke-width="2"/><circle cx="12" cy="11.2" r="4" fill="#FFFDF7"/></svg>`;

// Map / List switch + sheet close icons (currentColor follows the text color)
const MAP_ICON = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M9 3l6 2 6-2v16l-6 2-6-2-6 2V5l6-2zm1 2.4v12.2l4 1.3V6.7l-4-1.3zM8 5.4L5 6.4v12.2l3-1V5.4zm8 1.3v12.2l3-1V5.7l-3 1z" fill="currentColor"/></svg>`;
const LIST_ICON = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M4 5h2v2H4V5zm4 0h12v2H8V5zm-4 6h2v2H4v-2zm4 0h12v2H8v-2zm-4 6h2v2H4v-2zm4 0h12v2H8v-2z" fill="currentColor"/></svg>`;
const CLOSE_ICON = `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path d="M6.4 5L12 10.6 17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4z" fill="currentColor"/></svg>`;

// ---------- Page state (reset in cleanup) ----------
let map = null;
let mainEl = null;
let pinLayer = null;     // holds whichever pins are visible right now
let entries = [];        // [{ find, marker, mine }]
let view = 'map';        // 'map' | 'list'
let selected = null;     // the entry shown in the popup or bottom sheet
let currentPopup = null; // desktop popup that's open right now
let needsFit = false;    // pins loaded while the map was hidden (List view)
const filters = {
  mine: true,
  community: true,
  categories: new Set(), // empty = All
};

export async function render(main) {
  mainEl = main;
  main.classList.add('app-main--map'); // the map page fills the whole screen area

  const categoryChips = Object.entries(CATEGORIES)
    .map(([key, { label, sticker }]) => `
      <button type="button" class="chip chip--${key}" data-category="${key}" aria-pressed="false">
        <img src="${sticker}" alt="" width="24" height="24">${label}
      </button>`)
    .join('');

  main.innerHTML = `
    <div class="map-page">
      <div class="map-panel">
        <div class="map-panel__top">
          <h1 class="map-panel__title">Find Map</h1>
          <div class="view-switch" role="group" aria-label="Show finds as">
            <button type="button" class="view-switch__btn" data-view="map" aria-pressed="true">${MAP_ICON}Map</button>
            <button type="button" class="view-switch__btn" data-view="list" aria-pressed="false">${LIST_ICON}List</button>
          </div>
        </div>
        <p class="map-panel__status" role="status"></p>

        <!-- Phones only: opens and closes the filters -->
        <button type="button" class="map-panel__toggle" aria-expanded="false" aria-controls="map-filters">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M3 6h18v2H3V6zm4 5h10v2H7v-2zm3 5h4v2h-4v-2z" fill="currentColor"/></svg>
          <span class="map-panel__toggle-text">Filters</span>
        </button>

        <div class="map-filters" id="map-filters">
          <div class="chip-row" role="group" aria-label="Whose finds">
            <button type="button" class="chip chip--mine" data-source="mine" aria-pressed="true">${STAR_ICON}Mine</button>
            <button type="button" class="chip chip--community" data-source="community" aria-pressed="true">${PIN_ICON}Community</button>
          </div>
          <div class="chip-row" role="group" aria-label="Categories">
            <button type="button" class="chip" data-category="all" aria-pressed="true">All</button>
            ${categoryChips}
          </div>
        </div>
      </div>

      <div class="map-view" id="find-map" role="region" aria-label="Map of finds"></div>

      <!-- List view (same finds, same filters) -->
      <div class="map-list" id="find-list" hidden></div>

      <!-- Phones: bottom sheet for the tapped pin. Covers the dock while open. -->
      <div class="map-sheet" role="dialog" aria-label="Selected find" tabindex="-1" hidden>
        <div class="map-sheet__top">
          <span class="map-sheet__handle" aria-hidden="true"></span>
          <button type="button" class="map-sheet__close">${CLOSE_ICON}<span class="visually-hidden">Close</span></button>
        </div>
        <div class="map-sheet__body"></div>
      </div>
    </div>
  `;

  try {
    L = await loadLeaflet();
  } catch (err) {
    console.error(err);
    if (mainEl !== main) return;
    main.querySelector('.map-panel__status').textContent =
      "The map couldn't load. Check your connection, then open the Map again.";
    return;
  }
  if (mainEl !== main) return; // left the page while the map library loaded

  map = L.map(main.querySelector('#find-map'), {
    center: DEFAULT_CENTER,
    zoom: DEFAULT_ZOOM,
    zoomControl: false, // added below in a spot that doesn't cover the panel
  });
  L.control.zoom({ position: 'bottomright' }).addTo(map);

  const tiles = L.tileLayer(TILES.url, TILES.options).addTo(map);
  // Tiles need internet. If they can't load, say so (once).
  if (!navigator.onLine) setOffline();
  tiles.once('tileerror', setOffline);

  pinLayer = L.layerGroup().addTo(map);

  // Desktop popup: load the card's photo when it opens; forget it when it closes
  map.on('popupopen', (e) => lazyLoadPhotos(e.popup.getElement()));
  map.on('popupclose', (e) => {
    if (e.popup === currentPopup) {
      currentPopup = null;
      selected = null;
    }
  });

  // Phones: tapping the map (not a pin) closes the sheet
  map.on('click', () => closeSheet({ restoreFocus: false }));

  // Rotating a tablet across 768px switches between popup and sheet,
  // so close whichever one is open
  PHONE_QUERY.addEventListener('change', clearSelection);

  setUpFilters();
  setUpViewSwitch();
  setUpSheet();
  loadPins();
}

// ---------- Loading pins ----------

async function loadPins() {
  const [mine, community] = await Promise.all([getAllFinds(), loadCommunity()]);
  if (!map) return; // the user left the page while loading

  const hasSpot = (f) => typeof f.lat === 'number' && typeof f.lng === 'number';

  entries = [
    ...mine.filter(hasSpot).map((find) => ({ find, mine: true })),
    ...community.filter(hasSpot).map((find) => ({ find, mine: false })),
  ];
  unplacedCount = mine.length - mine.filter(hasSpot).length;

  for (const entry of entries) entry.marker = makeMarker(entry);

  applyFilters();

  // A hidden map can't measure itself, so wait until it's shown
  if (view === 'map') fitToPins();
  else needsFit = true;
}

// Zoom to fit every visible pin (but not too close if there's only one)
function fitToPins() {
  const visible = entries.filter(isVisible);
  if (!visible.length) {
    centerOnUser();
    return;
  }
  const { top, bottom } = getPadding();
  map.fitBounds(L.featureGroup(visible.map((e) => e.marker)).getBounds(), {
    paddingTopLeft: [48, top + 24],
    paddingBottomRight: [48, bottom + 24],
    maxZoom: 15,
  });
}

// data/community.json: fake finds from made-up users
async function loadCommunity() {
  try {
    const response = await fetch('data/community.json');
    if (!response.ok) throw new Error(response.status);
    const data = await response.json();
    // The card shows the photo straight from the repo
    return data.finds.map((f) => ({ ...f, photoUrl: f.photo }));
  } catch (err) {
    console.warn('Could not load community finds', err);
    return [];
  }
}

function makeMarker(entry) {
  const { find, mine } = entry;
  const name = escapeHtml(find.title || 'Untitled find');
  const label = mine ? `Your find: ${name}` : `Community find: ${name}, by @${escapeHtml(find.foundBy)}`;

  const icon = L.divIcon({
    className: `map-pin map-pin--${mine ? 'mine' : 'community'}`,
    // The hidden text gives the pin a name for screen readers
    html: `${mine ? STAR_SVG : PIN_SVG}<span class="visually-hidden">${label}</span>`,
    iconSize: mine ? [40, 40] : [30, 40],
    iconAnchor: mine ? [20, 20] : [15, 40],   // the star's middle / the pin's tip
  });

  // Tap or click a pin. Keyboard: Enter or Space on a focused pin (pins are
  // buttons; Leaflet only handles Enter itself for its built-in popups).
  return L.marker([find.lat, find.lng], { icon, title: find.title || 'Untitled find', riseOnHover: true })
    .on('click', () => openFind(entry))
    .on('keypress', (e) => {
      const key = e.originalEvent.key;
      if (key === 'Enter' || key === ' ') {
        e.originalEvent.preventDefault(); // Space would scroll the page
        openFind(entry);
      }
    });
}

// ---------- Showing one find: popup (desktop/tablet) or sheet (phones) ----------

function openFind(entry) {
  if (PHONE_QUERY.matches) openSheet(entry);
  else openPopup(entry);
}

function openPopup(entry) {
  const { find, mine, marker } = entry;
  const { top, bottom } = getPadding();

  const popup = L.popup({
    // The category class colors the close button + pointer to match the card
    className: `map-popup map-popup--${find.category}`,
    minWidth: 180,
    maxWidth: 200,
    // Sits just above the star's top / the pin's head
    offset: mine ? [0, -7] : [0, -29],
    autoPanPaddingTopLeft: [16, top],
    autoPanPaddingBottomRight: [16, bottom],
  })
    .setLatLng(marker.getLatLng())
    .setContent(renderFindCard(find, { small: true, headingLevel: 'h2' }));

  // Set this before opening, so closing the old popup doesn't clear it
  currentPopup = popup;
  popup.openOn(map);
  selected = entry;
}

function openSheet(entry) {
  const sheet = mainEl.querySelector('.map-sheet');
  const body = sheet.querySelector('.map-sheet__body');

  selected = entry;
  body.innerHTML = renderFindCard(entry.find, { wide: true, headingLevel: 'h2' });
  sheet.setAttribute('aria-label', entry.find.title || 'Untitled find');
  sheet.hidden = false;
  lazyLoadPhotos(body);
  sheet.focus({ preventScroll: true });

  // Wait one frame so the sheet has its height, then nudge the pin into view
  requestAnimationFrame(() => keepPinVisible(entry, sheet));
}

function closeSheet({ restoreFocus = true } = {}) {
  const sheet = mainEl?.querySelector('.map-sheet');
  if (!sheet || sheet.hidden) return;

  const pin = selected?.marker?.getElement();
  sheet.hidden = true;
  sheet.querySelector('.map-sheet__body').innerHTML = '';
  selected = null;

  // Keyboard users go back to the pin they opened
  if (restoreFocus && pin?.isConnected) pin.focus({ preventScroll: true });
}

function clearSelection() {
  closeSheet({ restoreFocus: false });
  map?.closePopup();
  selected = null;
}

// If the sheet covers the tapped pin, slide the map so the pin sits in the
// open space between the panel and the sheet
function keepPinVisible({ marker }, sheet) {
  if (!map || sheet.hidden) return;
  const point = map.latLngToContainerPoint(marker.getLatLng());
  const panelBottom = getPadding().top;
  const sheetTop = map.getSize().y - sheet.offsetHeight;
  if (sheetTop - panelBottom < 60) return; // no room to show it anyway

  if (point.y > sheetTop - 24 || point.y < panelBottom) {
    const target = (panelBottom + sheetTop) / 2;
    map.panBy([0, point.y - target], { animate: !REDUCED_MOTION.matches });
  }
}

function setUpSheet() {
  const sheet = mainEl.querySelector('.map-sheet');
  const grab = sheet.querySelector('.map-sheet__top');

  sheet.querySelector('.map-sheet__close').addEventListener('click', () => closeSheet());
  sheet.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeSheet();
  });

  // Swipe the top strip down to close (the ✕ button does the same thing)
  let startY = null;
  let dragY = 0;

  grab.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return; // let the ✕ button work normally
    startY = e.clientY;
    dragY = 0;
    grab.setPointerCapture(e.pointerId);
  });

  grab.addEventListener('pointermove', (e) => {
    if (startY === null) return;
    dragY = Math.max(0, e.clientY - startY);
    sheet.style.transform = `translateY(${dragY}px)`;
  });

  const endDrag = () => {
    if (startY === null) return;
    startY = null;
    sheet.style.transform = '';
    if (dragY > 60) closeSheet({ restoreFocus: false });
  };
  grab.addEventListener('pointerup', endDrag);
  grab.addEventListener('pointercancel', endDrag);
}

// ---------- Map / List switch ----------

function setUpViewSwitch() {
  mainEl.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => setView(btn.dataset.view));
  });
}

function setView(next) {
  if (next === view) return;
  view = next;

  mainEl.querySelector('.map-page').classList.toggle('map-page--list', view === 'list');
  mainEl.querySelector('#find-map').hidden = view === 'list';
  mainEl.querySelector('#find-list').hidden = view !== 'list';
  mainEl.querySelectorAll('[data-view]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.view === view));
  });

  if (view === 'list') {
    clearSelection();
    renderList();
  } else {
    map.invalidateSize(); // the map was hidden, so let Leaflet re-measure
    if (needsFit) {
      needsFit = false;
      fitToPins();
    }
  }
}

// Newest first (same order as the Journal)
function newestFirst(a, b) {
  return (b.find.date || '').localeCompare(a.find.date || '')
    || String(b.find.createdAt ?? '').localeCompare(String(a.find.createdAt ?? ''));
}

function renderList() {
  const list = mainEl?.querySelector('#find-list');
  if (!list || view !== 'list') return;

  const visible = entries.filter(isVisible).sort(newestFirst);
  // Nothing to show: the status line above already says why
  list.innerHTML = visible.length
    ? `<h2 class="visually-hidden">Finds</h2>
       <ul class="find-list">${visible.map(renderRow).join('')}</ul>`
    : '';
}

// One compact row: sticker, title, beach · date, and whose find it is
function renderRow({ find, mine }) {
  const category = CATEGORIES[find.category] || CATEGORIES.object;
  const title = escapeHtml(find.title || 'Untitled find');
  const details = [escapeHtml(find.beachName || ''), formatDate(find.date), find.cleaned ? 'Cleaned up' : '']
    .filter(Boolean)
    .join(' · ');
  const source = mine
    ? `${STAR_ICON}<span>Your find</span>`
    : `${PIN_ICON}<span>Found by @${escapeHtml(find.foundBy)}</span>`;

  const inner = `
    <img class="find-row__sticker" src="${category.sticker}" alt="${category.label}" width="40" height="40">
    <div class="find-row__text">
      <h3 class="find-row__title">${title}</h3>
      ${details ? `<p class="find-row__meta">${details}</p>` : ''}
      <p class="find-row__source">${source}</p>
    </div>`;

  // Your finds open Find Detail; community finds are a plain row
  return mine
    ? `<li><a class="find-row" href="#/find/${encodeURIComponent(find.id)}">${inner}
         <span class="find-row__chevron" aria-hidden="true">›</span></a></li>`
    : `<li><div class="find-row">${inner}</div></li>`;
}

// ---------- Filters ----------

function setUpFilters() {
  const panel = mainEl.querySelector('.map-panel');
  const toggle = panel.querySelector('.map-panel__toggle');
  const filterBox = panel.querySelector('.map-filters');

  // Mine / Community: each turns on and off by itself
  filterBox.querySelectorAll('[data-source]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const key = chip.dataset.source;
      filters[key] = !filters[key];
      chip.setAttribute('aria-pressed', String(filters[key]));
      applyFilters();
    });
  });

  // Categories: same as the Journal. "All" turns the others off; any mix can
  // be on together; turning every category off goes back to All.
  const allChip = filterBox.querySelector('[data-category="all"]');
  const categoryChips = filterBox.querySelectorAll('[data-category]:not([data-category="all"])');

  allChip.addEventListener('click', () => {
    filters.categories.clear();
    syncCategoryChips();
    applyFilters();
  });

  categoryChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const key = chip.dataset.category;
      if (filters.categories.has(key)) filters.categories.delete(key);
      else filters.categories.add(key);
      syncCategoryChips();
      applyFilters();
    });
  });

  function syncCategoryChips() {
    allChip.setAttribute('aria-pressed', String(filters.categories.size === 0));
    categoryChips.forEach((chip) => {
      chip.setAttribute('aria-pressed', String(filters.categories.has(chip.dataset.category)));
    });
  }

  // Phones: the Filters button opens and closes the chips
  toggle.addEventListener('click', () => setFiltersOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setFiltersOpen(false);
      toggle.focus();
    }
  });
}

function setFiltersOpen(open) {
  const panel = mainEl.querySelector('.map-panel');
  const toggle = panel.querySelector('.map-panel__toggle');
  panel.classList.toggle('map-panel--open', open);
  toggle.setAttribute('aria-expanded', String(open));
  updateToggleText();
  if (open) panel.querySelector('.map-filters .chip').focus();
}

function isVisible({ find, mine }) {
  if (mine && !filters.mine) return false;
  if (!mine && !filters.community) return false;
  return filters.categories.size === 0 || filters.categories.has(find.category);
}

function applyFilters() {
  if (!pinLayer) return;
  let shown = 0;
  for (const entry of entries) {
    if (!entry.marker) continue;
    if (isVisible(entry)) {
      pinLayer.addLayer(entry.marker);
      shown++;
    } else {
      pinLayer.removeLayer(entry.marker);
    }
  }
  // The open card's pin was just filtered out, so close the card too
  if (selected && !isVisible(selected)) clearSelection();

  updateStatus(shown);
  updateToggleText();
  renderList();
}

// "Filters" button text on phones: "Done" when open, "Filters (2)" when
// something is turned off, so people know some pins are hidden.
function updateToggleText() {
  const toggle = mainEl?.querySelector('.map-panel__toggle');
  if (!toggle) return;
  const text = toggle.querySelector('.map-panel__toggle-text');
  if (toggle.getAttribute('aria-expanded') === 'true') {
    text.textContent = 'Done';
    return;
  }
  const active = (filters.mine ? 0 : 1) + (filters.community ? 0 : 1) + (filters.categories.size ? 1 : 0);
  text.innerHTML = active
    ? `Filters (${active})<span class="visually-hidden"> on</span>`
    : 'Filters';
}

// ---------- Status line ----------

let unplacedCount = 0;
let offline = false;

let lastShown;

function setOffline() {
  offline = true;
  updateStatus(lastShown);
}

function updateStatus(shown) {
  const status = mainEl?.querySelector('.map-panel__status');
  if (!status) return;

  // The pins still work offline; only the map background needs internet
  const offlineNote = offline ? "The map background needs internet, so it can't load right now. " : '';
  if (shown === undefined) {          // pins haven't loaded yet
    status.textContent = offlineNote.trim();
    return;
  }

  lastShown = shown;
  status.textContent = offlineNote;

  if (entries.length === 0) {
    status.textContent += "No finds with a location yet. Add one and it'll wash up here!";
  } else if (!filters.mine && !filters.community) {
    status.textContent += 'Turn on Mine or Community to see finds.';
  } else if (shown === 0) {
    status.textContent += 'No finds in these categories yet.';
  } else {
    status.textContent += `Showing ${shown} ${shown === 1 ? 'find' : 'finds'}.`;
  }

  if (unplacedCount > 0 && filters.mine) {
    status.textContent += ` ${unplacedCount} of yours ${unplacedCount === 1 ? 'has' : 'have'} no location, so ${unplacedCount === 1 ? "it isn't" : "they aren't"} on the map.`;
  }
}

// ---------- Helpers ----------

// Keep popups and pins out from under the title panel (and the phone dock)
function getPadding() {
  const panel = mainEl.querySelector('.map-panel');
  return {
    top: panel.offsetTop + panel.offsetHeight + 16,
    bottom: PHONE_QUERY.matches ? 140 : 24,
  };
}

// No pins: try the user's location. If that fails, stay on the Outer Banks.
function centerOnUser() {
  if (!('geolocation' in navigator)) return;
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      if (map) map.setView([pos.coords.latitude, pos.coords.longitude], 13);
    },
    () => {}, // denied or failed: keep the default view
    { timeout: 8000, maximumAge: 5 * 60 * 1000 }
  );
}

export function cleanup() {
  PHONE_QUERY.removeEventListener('change', clearSelection);
  if (map) {
    map.remove();
    map = null;
  }
  pinLayer = null;
  entries = [];
  view = 'map';
  selected = null;
  currentPopup = null;
  needsFit = false;
  unplacedCount = 0;
  offline = false;
  lastShown = undefined;
  // Filters reset each visit (Mine + Community on, All categories)
  filters.mine = true;
  filters.community = true;
  filters.categories.clear();
  releasePhotos();
  mainEl?.classList.remove('app-main--map');
  mainEl = null;
}
