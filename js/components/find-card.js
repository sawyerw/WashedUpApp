// =========================================================
// find-card.js – builds the scrapbook-style card for one find
// Used by the Journal grid and the small cards in Map pop-ups.
// Community finds (they have a foundBy) aren't in your journal, so their
// card is not a link and shows "Found by @name" instead.
// =========================================================

// The 4 categories: display label + sticker file.
// To use the teammate's final stickers, just replace the SVG files
// in icons/stickers/ (keep the same names).
export const CATEGORIES = {
  litter: { label: 'Litter', sticker: 'icons/stickers/litter.svg' },
  plant: { label: 'Plant', sticker: 'icons/stickers/plant.svg' },
  animal: { label: 'Animal', sticker: 'icons/stickers/animal.svg' },
  // Saved as "object" in the database, but shown as "Treasure" everywhere
  // (shells, sea glass…), so it's never confused with litter.
  // Only the label changed, so finds that are already saved keep working.
  object: { label: 'Treasure', sticker: 'icons/stickers/object.svg' },
};

export const CLEANED_STICKER = 'icons/stickers/cleaned.svg';

// A 1×1 see-through GIF: a placeholder src for lazy photos, so the browser
// never shows a "broken image" icon before the real photo arrives.
const BLANK_IMAGE = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

// Makes user-typed text safe to put inside HTML (stops <script> etc.)
export function escapeHtml(text = '') {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// "2026-07-04" → "July 4, 2026"
export function formatDate(date) {
  if (!date) return '';
  // A plain "YYYY-MM-DD" would be read as UTC and show the day before in
  // US time zones, so read it as local midnight instead.
  const d = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00`) : new Date(date);
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

// 36.8529, -75.978 → "36.8529° N, 75.9780° W"
export function formatCoords(lat, lng) {
  if (lat == null || lng == null) return '';
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(4)}° ${ns}, ${Math.abs(lng).toFixed(4)}° ${ew}`;
}

/**
 * Returns the HTML for one find card.
 * @param {object} find        – a find (id, title, category, hasPhoto or photoUrl, date, beachName, lat, lng, cleaned,
 *                               foundBy for community finds)
 *                               After drawing cards with hasPhoto, call lazyLoadPhotos(container).
 * @param {object} options
 *   headingLevel: 'h2' | 'h3'  – keeps headings in order on each page
 *   small: true               – smaller card for map pop-ups
 *   wide: true                – sideways card (photo left, text right) for the
 *                               map's bottom sheet on phones
 */
export function renderFindCard(find, { headingLevel = 'h2', small = false, wide = false } = {}) {
  const category = CATEGORIES[find.category] || CATEGORIES.object;
  const title = escapeHtml(find.title || 'Untitled find');
  const h = headingLevel;

  // The category sticker's alt text names the category, so the card's
  // type is never shown by color alone.
  const stickers = `
    <img src="${category.sticker}" alt="${category.label}" width="48" height="48">
    ${find.cleaned ? `<img src="${CLEANED_STICKER}" alt="Cleaned up" width="48" height="48">` : ''}
  `;

  // Three kinds of photo:
  //  - photoUrl given (e.g. Add Find's Saved! step): show it right away
  //  - hasPhoto: lazy-loaded from the database by lazy-photos.js once the
  //    card scrolls near the screen. Until then a see-through placeholder
  //    image shows the Frosted Blue square behind it.
  //  - neither: "No photo"
  let photo;
  if (find.photoUrl) {
    photo = `<img src="${escapeHtml(find.photoUrl)}" alt="Photo of ${title}" width="400" height="400">`;
  } else if (find.hasPhoto) {
    photo = `<span class="polaroid__photo"><img src="${BLANK_IMAGE}" data-photo-id="${escapeHtml(find.id)}"
               alt="Photo of ${title}" width="400" height="400" decoding="async"></span>`;
  } else {
    photo = `<span class="polaroid__empty">No photo</span>`;
  }

  // Your finds link to Find Detail; community finds are a plain box
  const isCommunity = Boolean(find.foundBy);
  const tag = isCommunity ? 'div' : 'a';
  const href = isCommunity ? '' : ` href="#/find/${encodeURIComponent(find.id)}"`;
  const classes = `find-card find-card--${escapeHtml(find.category)}${small ? ' find-card--small' : ''}${wide ? ' find-card--wide' : ''}${isCommunity ? ' find-card--static' : ''}`;

  return `
    <${tag} class="${classes}"${href}>
      <span class="find-card__stickers">${stickers}</span>
      <${h} class="find-card__title">${title}</${h}>
      <span class="polaroid">${photo}</span>
      <span class="find-card__meta">
        <span>${formatDate(find.date)}</span>
        <span>${escapeHtml(find.beachName || '')}</span>
        <span>${formatCoords(find.lat, find.lng)}</span>
        ${isCommunity ? `<span class="find-card__by">Found by @${escapeHtml(find.foundBy)}</span>` : ''}
      </span>
    </${tag}>
  `;
}
