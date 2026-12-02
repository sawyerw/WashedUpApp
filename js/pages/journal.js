// Journal page – list of the user's saved finds (built in step 4)
// For now it shows a DESIGN CHECK: every style from step 2 in one place.
// The design check section gets removed when the real Journal is built.

import { renderFindCard, CATEGORIES } from '../components/find-card.js';

export const title = 'Journal';

// Sample finds, only for the design check (real finds come from the database in step 3)
const SAMPLE_FINDS = [
  { id: 'demo-1', title: 'Purple Sea shell', category: 'animal', date: '2026-07-04', beachName: 'Virginia Beach', lat: 36.8529, lng: -75.978 },
  { id: 'demo-2', title: 'Soda bottle', category: 'litter', date: '2026-07-03', beachName: 'Virginia Beach', lat: 36.8512, lng: -75.9771, cleaned: true },
  { id: 'demo-3', title: 'Sea lettuce', category: 'plant', date: '2026-06-28', beachName: 'Sandbridge', lat: 36.7329, lng: -75.9441 },
  { id: 'demo-4', title: 'Green sea glass', category: 'object', date: '2026-06-20', beachName: 'Cape Henlopen', lat: 38.7998, lng: -75.0938 },
];

export function render(main) {
  main.innerHTML = `
    <h1>My Beach Journal</h1>

    <section class="section" aria-labelledby="cards-heading">
      <h2 id="cards-heading">Design check: find cards</h2>
      <ul class="card-grid">
        ${SAMPLE_FINDS.map((find) => `<li>${renderFindCard(find, { headingLevel: 'h3' })}</li>`).join('')}
      </ul>
    </section>

    <section class="section" aria-labelledby="chips-heading">
      <h2 id="chips-heading">Design check: filter chips</h2>
      <div class="chip-row" role="group" aria-label="Filter by category">
        <button class="chip" type="button" aria-pressed="true" data-filter="all">All</button>
        ${Object.entries(CATEGORIES)
          .map(([key, c]) => `<button class="chip chip--${key}" type="button" aria-pressed="false" data-filter="${key}"><img src="${c.sticker}" alt="">${c.label}</button>`)
          .join('')}
      </div>
    </section>

    <section class="section" aria-labelledby="buttons-heading">
      <h2 id="buttons-heading">Design check: buttons</h2>
      <div class="button-row">
        <button class="btn btn--primary" type="button">Save find</button>
        <button class="btn btn--secondary" type="button">Retake photo</button>
        <button class="btn btn--danger" type="button">Delete</button>
      </div>
    </section>

    <section class="section" aria-labelledby="form-heading">
      <h2 id="form-heading">Design check: form fields</h2>
      <div class="wiggle-box">
        <div class="field">
          <label for="demo-title">Title</label>
          <input id="demo-title" type="text" value="Purple Sea shell">
        </div>
        <div class="field">
          <label for="demo-desc">Description</label>
          <span class="field__hint" id="demo-desc-hint">What did you notice about it?</span>
          <textarea id="demo-desc" aria-describedby="demo-desc-hint"></textarea>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="empty-heading">
      <h2 id="empty-heading">Design check: empty state</h2>
      <div class="wiggle-box wiggle-box--filled empty-state">
        <p class="title-special">Nothing washed up yet!</p>
        <p>Add your first find to start your beach journal.</p>
        <a class="btn btn--primary" href="#/add">Add a find</a>
      </div>
    </section>
  `;

    // Filter chips: several categories can be on at once.
  // "All" turns the others off; turning every category off goes back to "All".
  const chips = [...main.querySelectorAll('.chip')];
  const allChip = chips.find((c) => c.dataset.filter === 'all');
  const categoryChips = chips.filter((c) => c !== allChip);

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      if (chip === allChip) {
        categoryChips.forEach((c) => c.setAttribute('aria-pressed', 'false'));
      } else {
        const isOn = chip.getAttribute('aria-pressed') === 'true';
        chip.setAttribute('aria-pressed', String(!isOn));
      }
      const anyOn = categoryChips.some((c) => c.getAttribute('aria-pressed') === 'true');
      allChip.setAttribute('aria-pressed', String(!anyOn));
    });
  });
}