// =========================================================
// profile.js – Profile page (step 6)
//
// 6a: big round avatar, your name (Caveat) and your fun phrase, centered.
//     "Edit profile" swaps in a form: change/remove photo, name, phrase,
//     Save / Cancel (same pattern as Find Detail's Edit)
// 6b: badges, worked out from your finds (see badges.js)
// 6c (this version): "Try it out" box (load / remove sample finds) and
//     About & privacy (privacy note + credits)
// =========================================================

import { setAvatar, getAllFinds, FINDS_CHANGED } from '../db.js';
import { getSetting, setSetting } from '../settings.js';
import { resizePhoto } from '../image-utils.js';
import { avatarSrc, hasCustomAvatar, DEFAULT_AVATAR } from '../avatar.js';
import { escapeHtml } from '../components/find-card.js';
import { confirmDialog } from '../components/confirm-dialog.js';
import { getBadges, badgeIcon, LOCK_ICON } from '../badges.js';
import { loadSampleFinds, removeSampleFinds, SAMPLES } from '../sample-finds.js';

export const title = 'Profile';

const EDIT_ICON = `<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg>`;
const UPLOAD_ICON = `<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M4 15v4h16v-4"/></svg>`;

// Avatars are small, so they're shrunk more than find photos
const AVATAR_SIZE = { maxSize: 512, quality: 0.85 };

/* ---------- Page state (reset every time the page opens) ---------- */

let state = null;

function freshState(main) {
  return {
    root: main,
    editing: false,
    // undefined = photo not changed · null = remove it · Blob = new photo
    pendingAvatar: undefined,
    previewURL: null,
    sampleBusy: false,     // true while sample finds are being added/removed
    refreshTimer: null,
  };
}

/* ---------- Router hooks ---------- */

export function render(main) {
  cleanup();
  state = freshState(main);

  main.innerHTML = `
    <h1>My Profile</h1>
    <section class="profile-card"></section>
    <p class="profile__status" role="status"></p>
    <section class="badges" aria-labelledby="badges-heading">
      <h2 id="badges-heading" class="badges__title">Badges</h2>
      <p class="badges__summary"></p>
      <ul class="badge-grid"></ul>
    </section>

    <section class="profile-section wiggle-box wiggle-box--filled try-it" aria-labelledby="try-heading">
      <h2 id="try-heading" class="profile-section__title">Try it out</h2>
      <p>Want to see Washed Up full of finds? Load ${SAMPLES.length} sample finds from the Outer Banks.
         They show up in your Journal, on the Map, and in your badges.
         Removing them only takes away the samples. Your own finds stay put.</p>
      <div class="button-row try-it__buttons"></div>
      <p class="try-it__status" role="status"></p>
    </section>

    <section class="profile-section about" aria-labelledby="about-heading">
      <h2 id="about-heading" class="profile-section__title">About &amp; privacy</h2>
      <h3>Your data stays with you</h3>
      <p>Your finds, photos, and profile are saved only in this browser, on this device.
         Nothing is uploaded, and no one else can see them. Share only sends what you choose.
         Clearing this site's data in your browser settings erases them.</p>
      <h3>Credits</h3>
      <ul class="about__credits">
        <li>Map data &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors</li>
        <li>Maps drawn with <a href="https://leafletjs.com/">Leaflet</a></li>
        <li>Fonts: Caveat and Work Sans (SIL Open Font License)</li>
        <li>Stickers and app icon drawn by the Washed Up team</li>
        <li>Community finds are made-up examples for this class prototype</li>
      </ul>
    </section>
  `;

  const card = main.querySelector('.profile-card');
  card.addEventListener('click', onClick);
  card.addEventListener('change', onPhotoChosen);
  card.addEventListener('submit', onSave);
  main.querySelector('.try-it').addEventListener('click', onSampleClick);
  drawCard();
  refreshFromFinds();

  // Finds added or removed → re-count the badges and samples
  window.addEventListener(FINDS_CHANGED, scheduleRefresh);
}

// Leaving while editing with changes → ask first
export async function beforeLeave() {
  if (!state?.editing || !hasUnsavedChanges()) return true;
  return confirmDiscard();
}

export function cleanup() {
  window.removeEventListener(FINDS_CHANGED, scheduleRefresh);
  clearTimeout(state?.refreshTimer);
  if (state?.previewURL) URL.revokeObjectURL(state.previewURL);
  state = null;
}

/* ---------- Drawing ---------- */

function drawCard() {
  const card = state.root.querySelector('.profile-card');
  card.innerHTML = state.editing ? editHTML() : viewHTML();
}

function viewHTML() {
  const name = getSetting('name');
  const phrase = getSetting('phrase');
  return `
    <img class="profile-card__avatar js-avatar" src="${avatarSrc()}" alt="Your profile photo" width="128" height="128">
    <h2 class="profile-card__name">${name ? escapeHtml(name) : 'Mystery beachcomber'}</h2>
    ${phrase
      ? `<p class="profile-card__phrase">${escapeHtml(phrase)}</p>`
      : `<p class="profile-card__phrase profile-card__phrase--empty">No fun phrase yet.</p>`}
    <button type="button" class="btn btn--secondary" data-action="edit">${EDIT_ICON}Edit profile</button>
  `;
}

function editHTML() {
  return `
    <h2 class="profile-edit__title">Edit profile</h2>
    <form class="profile-edit" novalidate>
      <div class="profile-edit__photo">
        <img class="profile-card__avatar" src="${previewSrc()}" alt="Profile photo preview" width="128" height="128">
        <div class="button-row button-row--center profile-edit__photo-buttons">${photoButtonsHTML()}</div>
        <!-- Hidden file picker, opened by the photo button -->
        <input class="visually-hidden" type="file" accept="image/*" data-picker tabindex="-1" aria-hidden="true">
      </div>

      <div class="field">
        <label for="profile-name">Name</label>
        <input id="profile-name" name="name" type="text" maxlength="40" autocomplete="nickname"
               placeholder="Sandy" value="${escapeHtml(getSetting('name'))}">
      </div>

      <div class="field">
        <label for="profile-phrase">Fun phrase</label>
        <span class="field__hint" id="profile-phrase-hint">A short status line under your name, like "Sea glass or bust!"</span>
        <input id="profile-phrase" name="phrase" type="text" maxlength="80" autocomplete="off"
               aria-describedby="profile-phrase-hint" value="${escapeHtml(getSetting('phrase'))}">
      </div>

      <div class="button-row profile-edit__actions">
        <button type="button" class="btn btn--secondary" data-action="cancel">Cancel</button>
        <button type="submit" class="btn btn--primary">Save profile</button>
      </div>
    </form>
  `;
}

// What the preview shows: the new photo, the default, or the saved one
function previewSrc() {
  if (state.pendingAvatar === undefined) return avatarSrc();
  return state.pendingAvatar ? state.previewURL : DEFAULT_AVATAR;
}

function photoWillBeCustom() {
  return state.pendingAvatar === undefined ? hasCustomAvatar() : Boolean(state.pendingAvatar);
}

function photoButtonsHTML() {
  const custom = photoWillBeCustom();
  return `
    <button type="button" class="btn btn--secondary" data-action="choose-photo">
      ${UPLOAD_ICON}${custom ? 'Change photo' : 'Add photo'}
    </button>
    ${custom ? '<button type="button" class="btn btn--secondary" data-action="remove-photo">Remove photo</button>' : ''}
  `;
}

// Updates only the photo part, so typed name/phrase aren't lost
function updatePhotoControls() {
  const card = state.root.querySelector('.profile-card');
  card.querySelector('.profile-edit__photo img').src = previewSrc();
  card.querySelector('.profile-edit__photo-buttons').innerHTML = photoButtonsHTML();
}

function focusHeading() {
  const heading = state.root.querySelector('.profile-card h2');
  heading.setAttribute('tabindex', '-1');
  heading.focus();
}

function setStatus(message) {
  state.root.querySelector('.profile__status').textContent = message;
}

/* ---------- Badges ---------- */

// Adding 9 sample finds fires 9 change events, so wait for a quiet
// moment and redraw once
function scheduleRefresh() {
  if (!state) return;
  clearTimeout(state.refreshTimer);
  state.refreshTimer = setTimeout(refreshFromFinds, 60);
}

async function refreshFromFinds() {
  const s = state;
  let finds;
  try {
    finds = await getAllFinds();
  } catch (err) {
    console.error(err);
    finds = [];
  }
  if (s !== state) return; // left the page while loading
  drawBadges(finds);
  if (!s.sampleBusy) drawSampleButtons(finds.filter((f) => f.sample).length);
}

function drawBadges(finds) {
  const s = state;
  const badges = getBadges(finds);
  const earned = badges.filter((b) => b.earned).length;
  const section = s.root.querySelector('.badges');

  section.querySelector('.badges__summary').textContent = earned === 0
    ? `0 of ${badges.length} earned. Add a find to earn your first one!`
    : `${earned} of ${badges.length} earned`;

  // Each badge says "Earned" or "Locked · 2 of 5" in words, so the faded
  // look and the lock are never the only clue.
  section.querySelector('.badge-grid').innerHTML = badges.map((b) => `
    <li class="badge badge--${b.earned ? 'earned' : 'locked'} badge--${b.color}">
      <span class="badge__stamp" aria-hidden="true">
        ${badgeIcon(b.icon)}
        ${b.earned ? '' : `<span class="badge__lock">${LOCK_ICON}</span>`}
      </span>
      <h3 class="badge__title">${b.title}</h3>
      <p class="badge__desc">${b.desc}</p>
      <p class="badge__status">${b.earned ? '✓ Earned' : `Locked · ${b.progress}`}</p>
    </li>`).join('');
}

/* ---------- Try it out (sample finds) ---------- */

function drawSampleButtons(sampleCount) {
  const buttons = state.root.querySelector('.try-it__buttons');
  // Only redraw when switching between Load and Remove, so a late refresh
  // never knocks keyboard focus off the button
  const mode = sampleCount ? 'remove' : 'load';
  if (buttons.dataset.mode === mode) return;
  buttons.dataset.mode = mode;
  buttons.innerHTML = sampleCount
    ? `<button type="button" class="btn btn--secondary" data-sample="remove">Remove sample finds</button>
       <a class="btn btn--primary" href="#/journal">See your journal</a>`
    : `<button type="button" class="btn btn--primary" data-sample="load">Load sample finds</button>`;
}

async function onSampleClick(event) {
  const button = event.target.closest('[data-sample]');
  if (!button || !state || state.sampleBusy) return;

  const s = state;
  const loading = button.dataset.sample === 'load';
  const status = s.root.querySelector('.try-it__status');
  s.sampleBusy = true;
  button.disabled = true;
  button.textContent = loading ? 'Adding samples…' : 'Removing samples…';
  status.textContent = '';

  let message;
  try {
    if (loading) {
      const added = await loadSampleFinds();
      message = added
        ? `Added ${added} sample finds. Check your Journal, the Map, and your badges!`
        : 'The sample finds are already in your journal.';
    } else {
      const removed = await removeSampleFinds();
      message = `Removed ${removed} sample finds. Your own finds are still here.`;
    }
  } catch (err) {
    console.error(err);
    message = loading ? "The sample finds couldn't be added. Try again." : "The sample finds couldn't be removed. Try again.";
  }

  if (s !== state) return; // left the page meanwhile
  s.sampleBusy = false;
  await refreshFromFinds();
  if (s !== state) return;
  status.textContent = message;
  // Keep keyboard focus in the box (the button that was pressed is replaced)
  s.root.querySelector('.try-it__buttons .btn')?.focus();
}

/* ---------- Actions ---------- */

async function onClick(event) {
  const button = event.target.closest('[data-action]');
  if (!button || !state) return;

  switch (button.dataset.action) {
    case 'edit':
      state.editing = true;
      setStatus('');
      drawCard();
      focusHeading();
      break;

    case 'choose-photo':
      state.root.querySelector('[data-picker]').click();
      break;

    case 'remove-photo':
      if (state.previewURL) URL.revokeObjectURL(state.previewURL);
      state.previewURL = null;
      state.pendingAvatar = null;
      updatePhotoControls();
      state.root.querySelector('[data-action="choose-photo"]').focus();
      setStatus('Photo removed. Save to keep this change.');
      break;

    case 'cancel':
      if (hasUnsavedChanges() && !(await confirmDiscard())) return;
      closeEditor('');
      break;
  }
}

async function onPhotoChosen(event) {
  const picker = event.target.closest('[data-picker]');
  if (!picker) return;
  const file = picker.files[0];
  picker.value = ''; // lets the same file be chosen again later
  if (!file) return;

  const s = state;
  setStatus('Getting your photo ready…');
  try {
    const blob = await resizePhoto(file, AVATAR_SIZE);
    if (s !== state || !s.editing) return; // left the page or cancelled meanwhile
    if (s.previewURL) URL.revokeObjectURL(s.previewURL);
    s.pendingAvatar = blob;
    s.previewURL = URL.createObjectURL(blob);
    updatePhotoControls();
    state.root.querySelector('[data-action="choose-photo"]').focus();
    setStatus('Looking good! Save to keep this photo.');
  } catch (err) {
    console.error(err);
    if (s === state) setStatus(err.message || "That photo couldn't be used. Try another one.");
  }
}

async function onSave(event) {
  event.preventDefault();
  const s = state;
  const form = event.target;
  const submit = form.querySelector('[type="submit"]');
  submit.disabled = true;
  submit.textContent = 'Saving…';

  try {
    const savedName = setSetting('name', form.elements.name.value);
    const savedPhrase = setSetting('phrase', form.elements.phrase.value);
    if (!savedName || !savedPhrase) throw new Error('Settings could not be saved');
    if (s.pendingAvatar !== undefined) await setAvatar(s.pendingAvatar);
  } catch (err) {
    console.error(err);
    if (s === state && form.isConnected) {
      submit.disabled = false;
      submit.textContent = 'Save profile';
      setStatus("Your profile couldn't be saved. Try again.");
    }
    return;
  }

  if (s === state) closeEditor('Profile saved.');
}

/* ---------- Editing helpers ---------- */

function hasUnsavedChanges() {
  if (state.pendingAvatar !== undefined) return true;
  const form = state.root.querySelector('.profile-edit');
  if (!form) return false;
  return form.elements.name.value.trim() !== getSetting('name')
    || form.elements.phrase.value.trim() !== getSetting('phrase');
}

function confirmDiscard() {
  return confirmDialog({
    title: 'Discard your changes?',
    message: "The changes to your profile haven't been saved.",
    confirmLabel: 'Discard',
    cancelLabel: 'Keep editing',
    danger: true,
  });
}

function closeEditor(message) {
  if (state.previewURL) URL.revokeObjectURL(state.previewURL);
  state.previewURL = null;
  state.pendingAvatar = undefined;
  state.editing = false;
  drawCard();
  focusHeading();
  setStatus(message);
}
