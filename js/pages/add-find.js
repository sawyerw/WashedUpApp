// =========================================================
// add-find.js – Add Find page, a 3-step flow:
//   1. Photo   – take a photo or upload one
//   2. Details – category, title, description, beach, date
//   3. Saved!  – shows the new card, then Journal or Add another
//
// The steps switch inside this page (the URL stays #/add).
// If you leave after choosing a photo but before saving, the
// router asks "Discard this find?" (see beforeLeave below).
//
// Step 6 adds AI identification between steps 1 and 2; it will
// fill in the same form, so nothing here has to be rebuilt.
// =========================================================

import { addFind } from '../db.js';
import { resizePhoto } from '../image-utils.js';
import { renderFindCard } from '../components/find-card.js';
import { mountFindForm } from '../components/find-form.js';
import { confirmDialog } from '../components/confirm-dialog.js';

export const title = 'Add Find';

const STEP_NAMES = ['Photo', 'Details', 'Saved!'];
const STEP_HEADINGS = ['Add a photo', 'Add details', 'Saved!'];
const PLACEHOLDER_IMAGE = 'icons/apple-touch-icon.png';

// Simple outline icons; currentColor makes them match the button text on hover
const CAMERA_ICON = `<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/></svg>`;
const UPLOAD_ICON = `<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M4 15v4h16v-4"/></svg>`;

/* ---------- Page state (reset every time the page opens) ---------- */

let state = null;
let root = null; // the .add-find wrapper inside <main>

function freshState() {
  return {
    step: 1,
    photo: null,          // resized JPEG Blob
    photoURL: null,       // temporary URL to show the photo
    location: 'idle',     // 'idle' | 'loading' | { lat, lng } | 'unavailable'
    draft: {},            // form values kept when going Back to step 1
    form: null,           // the mounted details form (step 2)
    savedFind: null,
  };
}

// True when leaving would throw away work
function hasUnsavedWork() {
  return Boolean(state && state.photo && !state.savedFind);
}

/* ---------- Router hooks ---------- */

export function render(main) {
  cleanup();
  state = freshState();

  main.innerHTML = `
    <div class="add-find">
      <h1>Add a Find</h1>
      <div class="add-find__progress"></div>
      <section class="add-find__step" aria-labelledby="add-step-heading"></section>
      <p class="add-find__status" role="status"></p>
    </div>
  `;
  root = main.querySelector('.add-find');
  root.addEventListener('click', onClick);
  root.addEventListener('change', onFileChosen);
  window.addEventListener('beforeunload', onBeforeUnload);

  showStep(1, { focus: false }); // the router focuses the h1 on page load
}

// Called by the router before going to another page.
// Returning false keeps the user here.
export async function beforeLeave() {
  if (!hasUnsavedWork()) return true;
  return confirmDialog({
    title: 'Discard this find?',
    message: "Your photo and details haven't been saved yet.",
    confirmLabel: 'Discard',
    cancelLabel: 'Keep editing',
    danger: true,
  });
}

// Called by the router after leaving this page
export function cleanup() {
  if (state?.photoURL) URL.revokeObjectURL(state.photoURL);
  window.removeEventListener('beforeunload', onBeforeUnload);
  state = null;
  root = null;
}

// Closing the tab or refreshing: the browser shows its own warning
function onBeforeUnload(event) {
  if (hasUnsavedWork()) {
    event.preventDefault();
    event.returnValue = '';
  }
}

/* ---------- Drawing the steps ---------- */

function showStep(step, { focus = true } = {}) {
  state.step = step;
  setStatus('');
  root.querySelector('.add-find__progress').innerHTML = progressHTML(step);

  const section = root.querySelector('.add-find__step');
  const heading = `
    <h2 id="add-step-heading" class="add-find__heading" tabindex="-1">
      <span class="visually-hidden">Step ${step} of 3: </span>${STEP_HEADINGS[step - 1]}
    </h2>`;

  if (step === 1) section.innerHTML = heading + photoStepHTML();
  if (step === 2) {
    section.innerHTML = heading + detailsStepHTML();
    mountDetailsForm(section.querySelector('.add-details__form'));
  }
  if (step === 3) section.innerHTML = heading + savedStepHTML();

  if (focus) section.querySelector('h2').focus();
}

// Progress stamps: done = deep cyan + ✓, current = coral, upcoming = outline
function progressHTML(current) {
  const items = STEP_NAMES.map((name, i) => {
    const n = i + 1;
    const status = n < current ? 'done' : n === current ? 'current' : 'todo';
    return `
      <li class="steps__item steps__item--${status}"${status === 'current' ? ' aria-current="step"' : ''}>
        <span class="steps__stamp" aria-hidden="true">${status === 'done' ? '✓' : n}</span>
        <span class="steps__label">${name}${status === 'done' ? '<span class="visually-hidden"> (done)</span>' : ''}</span>
      </li>`;
  }).join('');
  return `<ol class="steps" aria-label="Progress">${items}</ol>`;
}

function photoStepHTML() {
  const hasPhoto = Boolean(state.photo);
  return `
    <figure class="snapshot">
      <img class="snapshot__img" src="${hasPhoto ? state.photoURL : PLACEHOLDER_IMAGE}"
           alt="${hasPhoto ? 'Your chosen photo' : ''}" width="400" height="400">
      <figcaption class="snapshot__caption">${hasPhoto ? 'Looking good!' : 'Your find goes here'}</figcaption>
    </figure>

    <div class="button-row button-row--center">
      <button type="button" class="btn ${hasPhoto ? 'btn--secondary' : 'btn--primary'}" data-action="camera">
        ${CAMERA_ICON}${hasPhoto ? 'Retake photo' : 'Take photo'}
      </button>
      <button type="button" class="btn btn--secondary" data-action="upload">
        ${UPLOAD_ICON}${hasPhoto ? 'Choose another' : 'Upload photo'}
      </button>
    </div>

    <!-- Hidden file pickers, opened by the buttons above.
         capture="environment" opens the back camera directly on phones. -->
    <input class="visually-hidden" type="file" accept="image/*" capture="environment"
           data-picker="camera" tabindex="-1" aria-hidden="true">
    <input class="visually-hidden" type="file" accept="image/*"
           data-picker="upload" tabindex="-1" aria-hidden="true">

    ${hasPhoto ? `
      <div class="add-find__next">
        <button type="button" class="btn btn--primary btn--full" data-action="next">Next: add details</button>
      </div>` : ''}
  `;
}

function detailsStepHTML() {
  return `
    <div class="add-details">
      <figure class="snapshot snapshot--small">
        <img class="snapshot__img" src="${state.photoURL}" alt="Your chosen photo" width="400" height="400">
      </figure>
      <div class="add-details__form"></div>
    </div>
  `;
}

function savedStepHTML() {
  // Shows the real journal card for the new find
  const card = renderFindCard(
    { ...state.savedFind, photoUrl: state.photoURL },
    { headingLevel: 'h3' }
  );
  return `
    <p class="add-saved__text">Your find is in your journal.</p>
    <div class="add-saved__card">${card}</div>
    <div class="button-row button-row--center">
      <a class="btn btn--secondary" href="#/journal">Go to journal</a>
      <button type="button" class="btn btn--primary" data-action="again">Add another find</button>
    </div>
  `;
}

function mountDetailsForm(container) {
  state.form = mountFindForm(container, {
    find: state.draft,
    location: state.location === 'idle' ? 'unavailable' : state.location,
    submitLabel: 'Save find',
    backLabel: 'Back',
    onBack: () => {
      state.draft = state.form.getValues(); // keep what they typed
      showStep(1);
    },
    onSubmit: saveFind,
  });
}

/* ---------- Actions ---------- */

function onClick(event) {
  const button = event.target.closest('[data-action]');
  if (!button) return;

  switch (button.dataset.action) {
    case 'camera':
    case 'upload':
      root.querySelector(`[data-picker="${button.dataset.action}"]`).click();
      break;
    case 'next':
      showStep(2);
      break;
    case 'again':
      if (state.photoURL) URL.revokeObjectURL(state.photoURL);
      state = freshState();
      setStatus('');
      showStep(1);
      break;
  }
}

async function onFileChosen(event) {
  const picker = event.target.closest('[data-picker]');
  if (!picker) return;
  const file = picker.files[0];
  picker.value = ''; // lets the same file be chosen again later
  if (!file) return;

  const s = state;
  setStatus('Getting your photo ready…');
  try {
    const blob = await resizePhoto(file);
    if (s !== state) return; // the user left the page meanwhile
    if (s.photoURL) URL.revokeObjectURL(s.photoURL);
    s.photo = blob;
    s.photoURL = URL.createObjectURL(blob);
    requestLocation();
    showStep(1, { focus: false });
    setStatus('Photo added.');
    root.querySelector('[data-action="next"]').focus();
  } catch (err) {
    console.error(err);
    if (s === state) setStatus(err.message || "That photo couldn't be used. Try another one.");
  }
}

// Asks for GPS once per find, right after a photo is chosen
function requestLocation() {
  const s = state;
  if (s.location !== 'idle') return;
  if (!('geolocation' in navigator)) {
    s.location = 'unavailable';
    return;
  }
  s.location = 'loading';
  navigator.geolocation.getCurrentPosition(
    (position) => {
      s.location = {
        lat: Number(position.coords.latitude.toFixed(5)),
        lng: Number(position.coords.longitude.toFixed(5)),
      };
      s.form?.setLocation(s.location);
    },
    () => {
      s.location = 'unavailable';
      s.form?.setLocation(s.location);
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
  );
}

async function saveFind(values) {
  const s = state;
  s.savedFind = await addFind(values, s.photo); // throws on failure; the form shows the error
  if (s !== state) return;
  showStep(3);
}

function setStatus(message) {
  root.querySelector('.add-find__status').textContent = message;
}
