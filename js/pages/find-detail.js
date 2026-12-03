// =========================================================
// find-detail.js – Find Detail page  (URL: #/find/:id)
//
//   - Big tilted polaroid with the photo
//   - Info card in the find's category color (sticker tab, title,
//     category, description, date / beach / location / cleaned)
//   - Actions: Mark as cleaned (litter only) · Share · Edit
//   - Delete find, set apart below a divider, with a confirm pop-up
//
// Edit swaps the info card for the same form Add Find uses.
// =========================================================

import { getFind, getPhoto, markCleaned, updateFind, deleteFind } from '../db.js';
import { CATEGORIES, CLEANED_STICKER, escapeHtml, formatDate, formatCoords } from '../components/find-card.js';
import { mountFindForm } from '../components/find-form.js';
import { confirmDialog } from '../components/confirm-dialog.js';

export const title = 'Find Details';

const SHARE_ICON = `<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 12v7h14v-7"/></svg>`;
const EDIT_ICON = `<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg>`;

let state = null;

/* ---------- Router hooks ---------- */

export async function render(main, params) {
  cleanup();

  let find = null;
  try {
    find = params[0] ? await getFind(decodeURIComponent(params[0])) : null;
  } catch (err) {
    console.error(err);
  }

  if (!find) {
    main.innerHTML = `
      <a class="back-link" href="#/journal"><span aria-hidden="true">←</span> Back to journal</a>
      <h1>Find not found</h1>
      <p>This find may have been deleted.</p>
    `;
    return;
  }

  // The photo is loaded once here. Keeping the Blob ready also lets Share
  // start instantly (some phones cancel sharing if it waits too long).
  const photoBlob = find.hasPhoto ? await getPhoto(find.id) : null;
  state = {
    find,
    photoBlob,
    photoURL: photoBlob ? URL.createObjectURL(photoBlob) : null,
    editing: false,
    form: null,
    root: main,
  };

  main.innerHTML = `
    <a class="back-link" href="#/journal"><span aria-hidden="true">←</span> Back to journal</a>
    <div class="detail">
      <figure class="snapshot detail__photo">
        ${state.photoURL
          ? `<img class="snapshot__img" src="${state.photoURL}" alt="" width="400" height="400">`
          : `<span class="polaroid__empty">No photo</span>`}
      </figure>
      <div class="detail__info"></div>
    </div>
    <p class="detail__status" role="status"></p>
  `;
  main.querySelector('.detail__info').addEventListener('click', onClick);
  drawInfo();
}

// Leaving while editing with changes → ask first
export async function beforeLeave() {
  if (!state?.editing || !hasUnsavedEdits()) return true;
  return confirmDiscardEdits();
}

export function cleanup() {
  if (state?.photoURL) URL.revokeObjectURL(state.photoURL);
  state = null;
}

/* ---------- Drawing ---------- */

function drawInfo() {
  const info = state.root.querySelector('.detail__info');
  const photo = state.root.querySelector('.detail__photo img');
  if (photo) photo.alt = `Photo of ${state.find.title || 'this find'}`;

  if (state.editing) {
    info.innerHTML = `
      <h1 class="detail__edit-title">Edit find</h1>
      <div class="detail__form"></div>
    `;
    mountEditForm(info.querySelector('.detail__form'));
  } else {
    info.innerHTML = infoHTML(state.find);
  }
}

function infoHTML(find) {
  const category = CATEGORIES[find.category] || CATEGORIES.object;
  const isLitter = find.category === 'litter';
  const facts = [
    ['Found', formatDate(find.date)],
    ['Beach', find.beachName || 'Not added'],
    ['Location', formatCoords(find.lat, find.lng) || 'Not available'],
  ];
  if (find.cleaned) facts.push(['Cleaned up', formatDate(find.cleanedDate)]);

  // Stickers are decorative here (alt=""), because the category and
  // "Cleaned up" are also written out as text right under the title.
  return `
    <article class="detail-card find-card--${escapeHtml(find.category)}">
      <span class="detail-card__stickers">
        <img src="${category.sticker}" alt="" width="56" height="56">
        ${find.cleaned ? `<img src="${CLEANED_STICKER}" alt="" width="56" height="56">` : ''}
      </span>
      <h1 class="detail-card__title">${escapeHtml(find.title || 'Untitled find')}</h1>
      <p class="detail-card__category">${category.label}${find.cleaned ? ' · Cleaned up' : ''}</p>
      ${find.description ? `<p class="detail-card__description">${escapeHtml(find.description)}</p>` : ''}
      <dl class="detail-card__facts">
        ${facts.map(([label, value]) => `
          <div>
            <dt>${label}</dt>
            <dd>${escapeHtml(value)}</dd>
          </div>`).join('')}
      </dl>
    </article>

    <div class="button-row detail__actions">
      ${isLitter ? `
        <button type="button" class="btn ${find.cleaned ? 'btn--secondary' : 'btn--primary'}" data-action="clean">
          ${find.cleaned ? 'Mark as not cleaned' : 'Mark as cleaned'}
        </button>` : ''}
      <button type="button" class="btn btn--secondary" data-action="share">${SHARE_ICON}Share</button>
      <button type="button" class="btn btn--secondary" data-action="edit">${EDIT_ICON}Edit</button>
    </div>

    <hr class="detail__divider">
    <button type="button" class="btn btn--danger" data-action="delete">Delete find</button>
  `;
}

function focusHeading() {
  const heading = state.root.querySelector('.detail__info h1');
  heading.setAttribute('tabindex', '-1');
  heading.focus();
}

function setStatus(message) {
  state.root.querySelector('.detail__status').textContent = message;
}

/* ---------- Actions ---------- */

function onClick(event) {
  const button = event.target.closest('[data-action]');
  if (!button || !state) return;

  switch (button.dataset.action) {
    case 'clean': toggleCleaned(); break;
    case 'share': shareFind(); break;
    case 'delete': removeFind(); break;
    case 'edit':
      state.editing = true;
      setStatus('');
      drawInfo();
      focusHeading();
      break;
    // "back" is the edit form's Cancel button; the form handles it itself
  }
}

async function toggleCleaned() {
  const s = state;
  const nowCleaned = !s.find.cleaned;
  try {
    s.find = await markCleaned(s.find.id, nowCleaned);
  } catch (err) {
    console.error(err);
    setStatus("That didn't save. Try again.");
    return;
  }
  if (s !== state) return;
  drawInfo();
  state.root.querySelector('[data-action="clean"]').focus();
  setStatus(nowCleaned ? 'Marked as cleaned. Thanks for helping the beach!' : 'Marked as not cleaned.');
}

// Uses the phone's share sheet (with the photo when the browser allows it).
// Browsers without sharing get the text copied instead.
// Finds live only on this device, so we share text + photo, not a link.
async function shareFind() {
  const find = state.find;
  let text = `Look what washed up: ${find.title || 'a find'}`;
  if (find.beachName) text += ` at ${find.beachName}`;
  text += ` on ${formatDate(find.date)}.`;
  if (find.cleaned) text += ' I cleaned it up!';

  if (!navigator.share) {
    await copyText(text);
    return;
  }

  const data = { title: find.title || 'My find', text };
  if (state.photoBlob) {
    const file = new File([state.photoBlob], 'washed-up-find.jpg', { type: 'image/jpeg' });
    if (navigator.canShare?.({ files: [file] })) data.files = [file];
  }

  try {
    await navigator.share(data);
  } catch (err) {
    if (err.name === 'AbortError') return; // they closed the share sheet
    console.warn(err);
    await copyText(text);
  }
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    setStatus('Copied to your clipboard. Paste it anywhere to share.');
  } catch {
    setStatus("Sharing isn't available in this browser.");
  }
}

async function removeFind() {
  const name = state.find.title || 'This find';
  const ok = await confirmDialog({
    title: 'Delete this find?',
    message: `"${name}" and its photo will be removed from your journal. This can't be undone.`,
    confirmLabel: 'Delete',
    cancelLabel: 'Keep it',
    danger: true,
  });
  if (!ok || !state) return;

  try {
    await deleteFind(state.find.id);
  } catch (err) {
    console.error(err);
    setStatus("That find couldn't be deleted. Try again.");
    return;
  }
  window.location.hash = '#/journal';
}

/* ---------- Editing ---------- */

const EDITABLE = ['category', 'title', 'description', 'beachName', 'date', 'cleaned'];

function hasUnsavedEdits() {
  if (!state.form) return false;
  const values = state.form.getValues();
  return EDITABLE.some((key) => (values[key] ?? '') !== (state.find[key] ?? (key === 'cleaned' ? false : '')));
}

function confirmDiscardEdits() {
  return confirmDialog({
    title: 'Discard your changes?',
    message: "The changes you made to this find haven't been saved.",
    confirmLabel: 'Discard',
    cancelLabel: 'Keep editing',
    danger: true,
  });
}

function mountEditForm(container) {
  const find = state.find;
  state.form = mountFindForm(container, {
    find,
    location: find.lat != null ? { lat: find.lat, lng: find.lng } : 'unavailable',
    submitLabel: 'Save changes',
    backLabel: 'Cancel',
    onBack: async () => {
      if (hasUnsavedEdits() && !(await confirmDiscardEdits())) return;
      closeEditor('');
    },
    onSubmit: async (values) => {
      const s = state;
      s.find = await updateFind(s.find.id, values); // errors show in the form
      if (s === state) closeEditor('Changes saved.');
    },
  });
}

function closeEditor(message) {
  state.editing = false;
  state.form = null;
  drawInfo();
  focusHeading();
  setStatus(message);
}
