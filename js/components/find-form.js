// =========================================================
// find-form.js – the "Review & details" form for a find
//
// Used by Add Find (step 2) now, and later by Find Detail's
// Edit button, so both always look and behave the same.
// In step 6, the AI fills in these same fields.
//
// Usage:
//   const form = mountFindForm(container, {
//     find: { category, title, description, beachName, date, cleaned },
//     location: { lat, lng } | 'loading' | 'unavailable',
//     submitLabel: 'Save find',
//     backLabel: 'Back',
//     onSubmit: async (values) => { ... },   // values include lat + lng
//     onBack: () => { ... },
//   });
//   form.setLocation({ lat, lng });   // update the location line later
//   form.getValues();                 // read the fields without saving
// =========================================================

import { CATEGORIES, escapeHtml, formatCoords } from './find-card.js';
import { today } from '../db.js';

let formCount = 0;

export function mountFindForm(container, {
  find = {},
  location = 'unavailable',
  submitLabel = 'Save find',
  backLabel = 'Back',
  onSubmit,
  onBack,
} = {}) {
  // Unique ids, so two forms on one page never clash
  const id = `find-form-${++formCount}`;
  const date = find.date || today();
  let currentLocation = location;

  const categoryChips = Object.entries(CATEGORIES).map(([value, info]) => `
    <label class="chip chip--${value}">
      <input class="visually-hidden" type="radio" name="category" value="${value}"
             aria-describedby="${id}-category-error"${find.category === value ? ' checked' : ''}>
      <img src="${info.sticker}" alt="" width="24" height="24">
      ${info.label}
    </label>`).join('');

  container.innerHTML = `
    <form class="find-form" novalidate>
      <fieldset class="field">
        <legend>What is it? <span class="field__req">(required)</span></legend>
        <div class="chip-row">${categoryChips}</div>
        <p class="field__error" id="${id}-category-error" hidden></p>
      </fieldset>

      <div class="field" data-litter-only${find.category === 'litter' ? '' : ' hidden'}>
        <label class="check">
          <input type="checkbox" name="cleaned"${find.cleaned ? ' checked' : ''}>
          I cleaned this up
        </label>
      </div>

      <div class="field">
        <label for="${id}-title">Title <span class="field__req">(required)</span></label>
        <input id="${id}-title" name="title" type="text" maxlength="60" autocomplete="off"
               placeholder="Blue bottle cap" aria-describedby="${id}-title-error"
               value="${escapeHtml(find.title || '')}">
        <p class="field__error" id="${id}-title-error" hidden></p>
      </div>

      <div class="field">
        <label for="${id}-description">Description</label>
        <textarea id="${id}-description" name="description" maxlength="500"
                  placeholder="What does it look like? Anything interesting about it?">${escapeHtml(find.description || '')}</textarea>
      </div>

      <div class="field">
        <label for="${id}-beach">Beach name</label>
        <input id="${id}-beach" name="beachName" type="text" maxlength="80" autocomplete="off"
               placeholder="Cape May Beach" value="${escapeHtml(find.beachName || '')}">
      </div>

      <div class="field">
        <label for="${id}-date">Date found <span class="field__req">(required)</span></label>
        <input id="${id}-date" name="date" type="date" max="${today()}"
               aria-describedby="${id}-date-error" value="${escapeHtml(date)}">
        <p class="field__error" id="${id}-date-error" hidden></p>
      </div>

      <div class="field">
        <span class="field__label">Location</span>
        <p class="find-form__location" aria-live="polite"></p>
      </div>

      <p class="field__error find-form__save-error" role="alert" hidden></p>

      <div class="button-row find-form__actions">
        <button type="button" class="btn btn--secondary" data-action="back">${escapeHtml(backLabel)}</button>
        <button type="submit" class="btn btn--primary">${escapeHtml(submitLabel)}</button>
      </div>
    </form>
  `;

  const form = container.querySelector('form');
  const submitButton = form.querySelector('[type="submit"]');
  const litterOnly = form.querySelector('[data-litter-only]');
  const locationText = form.querySelector('.find-form__location');
  const saveError = form.querySelector('.find-form__save-error');

  /* ----- helpers ----- */

  function getValues() {
    const category = form.elements.category.value || '';
    return {
      category,
      title: form.elements.title.value.trim(),
      description: form.elements.description.value.trim(),
      beachName: form.elements.beachName.value.trim(),
      date: form.elements.date.value,
      cleaned: category === 'litter' && form.elements.cleaned.checked,
    };
  }

  function validate(values) {
    const errors = {};
    if (!values.category) errors.category = 'Choose what kind of find this is.';
    if (!values.title) errors.title = 'Give your find a title.';
    if (!values.date) errors.date = 'Add the date you found it.';
    else if (values.date > today()) errors.date = "The date can't be in the future.";
    return errors;
  }

  // Shows (or clears) one field's error. Errors use text + a ⚠ icon + a
  // thicker border, never color alone.
  function setError(name, message) {
    const errorEl = form.querySelector(`#${id}-${name}-error`);
    errorEl.textContent = message || '';
    errorEl.hidden = !message;

    const inputs = name === 'category'
      ? form.querySelectorAll('input[name="category"]')
      : [form.elements[name]];
    inputs.forEach((input) => {
      if (message) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    });
    if (name === 'category') {
      form.querySelector('fieldset').classList.toggle('is-invalid', Boolean(message));
    }
  }

  function setLocation(loc) {
    currentLocation = loc;
    if (loc === 'loading') {
      locationText.textContent = 'Finding your location…';
    } else if (loc && typeof loc === 'object' && loc.lat != null) {
      locationText.textContent = formatCoords(loc.lat, loc.lng);
    } else {
      locationText.textContent = 'Location not available. Your find will still be saved, just without a map pin.';
    }
  }

  /* ----- events ----- */

  form.addEventListener('change', (event) => {
    if (event.target.name === 'category') {
      litterOnly.hidden = form.elements.category.value !== 'litter';
      setError('category', '');
    }
  });

  form.addEventListener('input', (event) => {
    if (event.target.name === 'title' || event.target.name === 'date') {
      setError(event.target.name, '');
    }
  });

  form.querySelector('[data-action="back"]').addEventListener('click', () => onBack?.());

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    saveError.hidden = true;

    const values = getValues();
    const errors = validate(values);
    ['category', 'title', 'date'].forEach((name) => setError(name, errors[name]));

    // Move focus to the first problem so keyboard/screen-reader users hear it
    const firstProblem = ['category', 'title', 'date'].find((name) => errors[name]);
    if (firstProblem) {
      const target = firstProblem === 'category'
        ? form.querySelector('input[name="category"]')
        : form.elements[firstProblem];
      target.focus();
      return;
    }

    const coords = currentLocation && typeof currentLocation === 'object'
      ? currentLocation
      : { lat: null, lng: null };

    submitButton.disabled = true;
    submitButton.textContent = 'Saving…';
    try {
      await onSubmit?.({ ...values, lat: coords.lat, lng: coords.lng });
    } catch (err) {
      console.error(err);
      saveError.textContent = "Your find couldn't be saved. Try again.";
      saveError.hidden = false;
    } finally {
      if (form.isConnected) {
        submitButton.disabled = false;
        submitButton.textContent = submitLabel;
      }
    }
  });

  setLocation(location);
  return { form, getValues, setLocation };
}
