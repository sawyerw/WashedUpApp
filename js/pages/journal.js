// =========================================================
// journal.js – Journal (home) page
//
//   - "The Sand Bar": stats tiles (finds, litter cleaned up, beaches)
//     plus the filter chips, with a count on each (multi-select)
//   - Grid of find cards, newest first, with lazy-loaded photos
//   - "Nothing washed up yet!" when there are no finds
// =========================================================

import { getAllFinds, getStats } from '../db.js';
import { renderFindCard, CATEGORIES } from '../components/find-card.js';
import { lazyLoadPhotos, releasePhotos } from '../lazy-photos.js';

export const title = 'Journal';

export async function render(main) {
  let finds;
  try {
    finds = await getAllFinds();
  } catch (err) {
    console.error(err);
    main.innerHTML = `
      <h1>My Beach Journal</h1>
      <p>Your journal couldn't be opened. Try refreshing the page.</p>
    `;
    return;
  }

  if (finds.length === 0) {
    main.innerHTML = `
      <h1>My Beach Journal</h1>
      ${emptyStateHTML()}
    `;
    return;
  }

  const stats = await getStats(finds);

  main.innerHTML = `
    <h1>My Beach Journal</h1>
    ${sandBarHTML(stats)}

    <section aria-labelledby="finds-heading">
      <h2 id="finds-heading" class="visually-hidden">Your finds</h2>
      <p class="journal__count visually-hidden" role="status"></p>
      <p class="journal__no-match" hidden>No finds in these categories yet.</p>
      <ul class="card-grid">
        ${finds.map((find) => `
          <li data-category="${find.category}">
            ${renderFindCard(find, { headingLevel: 'h3' })}
          </li>`).join('')}
      </ul>
    </section>
  `;

  setUpFilters(main);
  lazyLoadPhotos(main.querySelector('.card-grid'));
}

// Called by the router when leaving: frees the photos' memory
export function cleanup() {
  releasePhotos();
}

/* ---------- Pieces of the page ---------- */

function plural(n, one, many) {
  return n === 1 ? one : many;
}

function sandBarHTML(stats) {
  const tiles = [
    [stats.total, plural(stats.total, 'find', 'finds')],
    [stats.litterCleaned, 'litter cleaned up'],
    [stats.beachesVisited, plural(stats.beachesVisited, 'beach', 'beaches')],
  ];
  return `
    <section class="sand-bar" aria-labelledby="sand-bar-heading">
      <h2 id="sand-bar-heading" class="sand-bar__title title-special">The Sand Bar</h2>
      <ul class="sand-bar__stats">
        ${tiles.map(([number, label]) => `
          <li class="stat">
            <span class="stat__number">${number}</span>
            <span class="stat__label">${label}</span>
          </li>`).join('')}
      </ul>
      ${filterChipsHTML(stats)}
    </section>
  `;
}

function filterChipsHTML(stats) {
  const categoryChips = Object.entries(CATEGORIES).map(([key, c]) => `
    <button class="chip chip--${key}" type="button" aria-pressed="false" data-filter="${key}">
      <img src="${c.sticker}" alt="">
      ${c.label}
      <span class="chip__count">${stats.byCategory[key] ?? 0}</span>
    </button>`).join('');

  return `
    <div class="chip-row" role="group" aria-label="Filter by category">
      <button class="chip" type="button" aria-pressed="true" data-filter="all">
        All <span class="chip__count">${stats.total}</span>
      </button>
      ${categoryChips}
    </div>
  `;
}

function emptyStateHTML() {
  return `
    <div class="wiggle-box wiggle-box--filled empty-state">
      <p class="title-special">Nothing washed up yet!</p>
      <p>Add your first find to start your beach journal.</p>
      <a class="btn btn--primary" href="#/add">Add a find</a>
    </div>
  `;
}

/* ---------- Filtering ---------- */

// Several categories can be on at once.
// "All" turns the others off; turning every category off goes back to "All".
function setUpFilters(main) {
  const chips = [...main.querySelectorAll('.chip')];
  const allChip = chips.find((c) => c.dataset.filter === 'all');
  const categoryChips = chips.filter((c) => c !== allChip);
  const items = [...main.querySelectorAll('.card-grid > li')];
  const countText = main.querySelector('.journal__count');
  const noMatch = main.querySelector('.journal__no-match');

  function applyFilter() {
    const selected = categoryChips
      .filter((c) => c.getAttribute('aria-pressed') === 'true')
      .map((c) => c.dataset.filter);

    let shown = 0;
    items.forEach((item) => {
      const visible = selected.length === 0 || selected.includes(item.dataset.category);
      item.hidden = !visible;
      if (visible) shown += 1;
    });

    noMatch.hidden = shown > 0;
    // Screen readers hear how many cards are showing after each change
    countText.textContent = `Showing ${shown} ${plural(shown, 'find', 'finds')}`;
  }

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
      applyFilter();
    });
  });
}
