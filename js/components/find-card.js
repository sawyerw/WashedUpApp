// =========================================================
// find-card.js – builds the scrapbook-style card for one find
// Used by the Journal grid (and later, small cards in Map pop-ups).
// =========================================================

// The 4 categories: display label + sticker file.
// To use the teammate's final stickers, just replace the SVG files
// in icons/stickers/ (keep the same names).
export const CATEGORIES = {
  litter: { label: 'Litter', sticker: 'icons/stickers/litter.svg' },
  plant: { label: 'Plant', sticker: 'icons/stickers/plant.svg' },
  animal: { label: 'Animal', sticker: 'icons/stickers/animal.svg' },
  object: { label: 'Object', sticker: 'icons/stickers/object.svg' },
};

export const CLEANED_STICKER = 'icons/stickers/cleaned.svg';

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
 * @param {object} find        – a find (id, title, category, photoUrl, date, beachName, lat, lng, cleaned)
 * @param {object} options
 *   headingLevel: 'h2' | 'h3'  – keeps headings in order on each page
 *   small: true               – smaller card for map pop-ups
 */
export function renderFindCard(find, { headingLevel = 'h2', small = false } = {}) {
  const category = CATEGORIES[find.category] || CATEGORIES.object;
  const title = escapeHtml(find.title || 'Untitled find');
  const h = headingLevel;

  // The category sticker's alt text names the category, so the card's
  // type is never shown by color alone.
  const stickers = `
    <img src="${category.sticker}" alt="${category.label}" width="48" height="48">
    ${find.cleaned ? `<img src="${CLEANED_STICKER}" alt="Cleaned up" width="48" height="48">` : ''}
  `;

  const photo = find.photoUrl
    ? `<img src="${escapeHtml(find.photoUrl)}" alt="Photo of ${title}">`
    : `<span class="polaroid__empty">No photo</span>`;

  return `
    <a class="find-card find-card--${escapeHtml(find.category)}${small ? ' find-card--small' : ''}"
       href="#/find/${encodeURIComponent(find.id)}">
      <span class="find-card__stickers">${stickers}</span>
      <${h} class="find-card__title">${title}</${h}>
      <span class="polaroid">${photo}</span>
      <span class="find-card__meta">
        <span>${formatDate(find.date)}</span>
        <span>${escapeHtml(find.beachName || '')}</span>
        <span>${formatCoords(find.lat, find.lng)}</span>
      </span>
    </a>
  `;
}
