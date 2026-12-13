// =========================================================
// confirm-dialog.js – a friendly in-app "Are you sure?" pop-up
//
// Uses the built-in <dialog> element, which handles the hard
// accessibility parts for us: it traps keyboard focus inside,
// closes on Esc, and hides the page behind it from screen readers.
//
// Usage:
//   const ok = await confirmDialog({
//     title: 'Discard this find?',
//     message: 'Your photo and details will be lost.',
//     confirmLabel: 'Discard',
//     cancelLabel: 'Keep editing',
//     danger: true,
//   });
//   if (ok) { ... }
//
// Used by Add Find (leaving halfway), Find Detail (delete, discard edits)
// and Profile (discard edits).
// =========================================================

import { escapeHtml } from './find-card.js';

let dialogCount = 0;

export function confirmDialog({
  title,
  message = '',
  confirmLabel = 'OK',
  cancelLabel = 'Cancel',
  danger = false,
} = {}) {
  return new Promise((resolve) => {
    const id = `dialog-${++dialogCount}`;
    const previousFocus = document.activeElement;

    const dialog = document.createElement('dialog');
    dialog.className = 'dialog';
    dialog.setAttribute('aria-labelledby', `${id}-title`);
    if (message) dialog.setAttribute('aria-describedby', `${id}-message`);

    // The safe choice (cancel) comes first and gets focus, so pressing
    // Enter by accident never throws work away.
    dialog.innerHTML = `
      <div class="dialog__body">
        <h2 class="dialog__title title-special" id="${id}-title">${escapeHtml(title)}</h2>
        ${message ? `<p id="${id}-message">${escapeHtml(message)}</p>` : ''}
        <div class="button-row dialog__actions">
          <button type="button" class="btn btn--secondary" data-answer="no" autofocus>${escapeHtml(cancelLabel)}</button>
          <button type="button" class="btn ${danger ? 'btn--danger' : 'btn--primary'}" data-answer="yes">${escapeHtml(confirmLabel)}</button>
        </div>
      </div>
    `;

    function close(answer) {
      dialog.close();
      dialog.remove();
      // After "cancel", put focus back where the user was.
      // After "confirm", the page usually changes, so leave focus alone.
      if (!answer && previousFocus && previousFocus.isConnected) previousFocus.focus();
      resolve(answer);
    }

    dialog.addEventListener('click', (event) => {
      const button = event.target.closest('[data-answer]');
      if (button) close(button.dataset.answer === 'yes');
      else if (event.target === dialog) close(false); // clicked the dark backdrop
    });

    // Esc key
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      close(false);
    });

    document.body.append(dialog);
    dialog.showModal();
  });
}
