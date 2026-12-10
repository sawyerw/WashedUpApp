// =========================================================
// map.js – Map page (step 5)
// Shows your finds as coral star pins on a Leaflet map.
//
// Step 5a (this version): map tiles, your star pins, zoom-to-fit,
//   and a small card in a popup when a pin is tapped.
// Coming next:
//   5b – community pins (data/community.json) + Mine/Community + category filters
//   5c – bottom sheet on phones + Map / List switch
// =========================================================

import * as L from '../../lib/leaflet/leaflet-src.esm.js';
import { getAllFinds } from '../db.js';
import { renderFindCard, escapeHtml } from '../components/find-card.js';
import { lazyLoadPhotos, releasePhotos } from '../lazy-photos.js';

export const title = 'Map';

// Default view when there's nothing to show: the Outer Banks, NC
const DEFAULT_CENTER = [35.75, -75.6];
const DEFAULT_ZOOM = 9;

// Map tiles.
// CARTO Voyager needs a free key (carto.com/basemaps/apikey, emailed in a
// minute, no account). Paste it between the quotes. Tile keys are meant to
// be public in web pages, so this one is OK in GitHub (unlike an AI key).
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

// Coral star pin for your own finds (shape + color, so it never relies on color alone)
const STAR_SVG = `
  <svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true" focusable="false">
    <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"
          fill="#FF7C5F" stroke="#492627" stroke-width="1.5" stroke-linejoin="round"/>
  </svg>`;

let map = null;
let mainEl = null;

export function render(main) {
  mainEl = main;
  // The map page fills the whole screen area (no page padding)
  main.classList.add('app-main--map');

  main.innerHTML = `
    <div class="map-page">
      <div class="map-panel">
        <h1 class="map-panel__title">Find Map</h1>
        <p class="map-panel__status" role="status"></p>
      </div>
      <div class="map-view" id="find-map" role="region" aria-label="Map of your finds"></div>
    </div>
  `;

  const status = main.querySelector('.map-panel__status');

  map = L.map(main.querySelector('#find-map'), {
    center: DEFAULT_CENTER,
    zoom: DEFAULT_ZOOM,
    zoomControl: false, // added below in a spot that doesn't cover the panel
  });

  L.control.zoom({ position: 'bottomright' }).addTo(map);

  const tiles = L.tileLayer(TILES.url, TILES.options).addTo(map);

  // Tiles need internet. If they can't load, say so (once).
  const showOffline = () => {
    status.textContent = "The map needs internet to load. Your pins will show up once you're back online.";
  };
  if (!navigator.onLine) showOffline();
  tiles.once('tileerror', showOffline);

  // Load the photo in a card when its popup opens
  map.on('popupopen', (e) => lazyLoadPhotos(e.popup.getElement()));

  addMyFinds(status);
}

async function addMyFinds(status) {
  const finds = await getAllFinds();
  if (!map) return; // the user left the page while finds were loading

  const placed = finds.filter((f) => typeof f.lat === 'number' && typeof f.lng === 'number');
  const unplaced = finds.length - placed.length;

  // Status line (skipped if the offline message is already showing)
  if (!status.textContent) {
    if (placed.length === 0) {
      status.textContent = "No finds with a location yet. Add one and it'll wash up here!";
    } else {
      status.textContent = `Showing ${placed.length} ${placed.length === 1 ? 'find' : 'finds'}.`;
    }
    if (unplaced > 0) {
      status.textContent += ` ${unplaced} ${unplaced === 1 ? 'find has' : 'finds have'} no location, so ${unplaced === 1 ? "it isn't" : "they aren't"} on the map.`;
    }
  }

  // Keep popups and pins out from under the title panel (and the phone dock)
  const panel = mainEl.querySelector('.map-panel');
  const topPad = panel.offsetTop + panel.offsetHeight + 16;
  const isPhone = window.matchMedia('(max-width: 767px)').matches;
  const bottomPad = isPhone ? 140 : 24;

  const pins = placed.map((find) => {
    const name = escapeHtml(find.title || 'Untitled find');
    const icon = L.divIcon({
      className: 'map-pin map-pin--mine',
      // The hidden text gives the pin a name for screen readers
      html: `${STAR_SVG}<span class="visually-hidden">Your find: ${name}</span>`,
      iconSize: [40, 40],
      iconAnchor: [20, 20],
      popupAnchor: [0, -14],
    });

    return L.marker([find.lat, find.lng], { icon, title: find.title || 'Untitled find', riseOnHover: true })
      .bindPopup(renderFindCard(find, { small: true, headingLevel: 'h2' }), {
        // The category class colors the close button + pointer to match the card
        className: `map-popup map-popup--${find.category}`,
        minWidth: 180,
        maxWidth: 200,
        autoPanPaddingTopLeft: [16, topPad],
        autoPanPaddingBottomRight: [16, bottomPad],
      })
      .addTo(map);
  });

  if (pins.length) {
    // Zoom to fit every pin (but not too close if there's only one)
    const bounds = L.featureGroup(pins).getBounds();
    map.fitBounds(bounds, {
      paddingTopLeft: [48, topPad + 24],
      paddingBottomRight: [48, bottomPad + 24],
      maxZoom: 15,
    });
  } else {
    centerOnUser();
  }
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
  if (map) {
    map.remove();
    map = null;
  }
  releasePhotos();
  mainEl?.classList.remove('app-main--map');
  mainEl = null;
}
