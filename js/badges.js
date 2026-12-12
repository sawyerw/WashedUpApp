// =========================================================
// badges.js – the Profile page's badges (step 6b)
//
// getBadges(finds) works out which badges are earned from your finds.
// Nothing is saved: badges are re-counted every time, so deleting a
// find can take a badge away again.
//
// Thresholds are kept low on purpose: this is a class prototype, and a
// grader should be able to earn some badges in a short demo.
// =========================================================

// Simple line drawings (48×48). currentColor = the stamp's ink color.
const ICONS = {
  // water drop with a little splash
  splash: `<path d="M24 8c6 9 11 15 11 21a11 11 0 0 1-22 0c0-6 5-12 11-21z"/><path d="M8 40c2-2 4-2 6 0M34 40c2-2 4-2 6 0"/>`,
  // two footprints
  footprints: `<ellipse cx="17" cy="18" rx="5" ry="8"/><ellipse cx="31" cy="28" rx="5" ry="8"/><path d="M14 31h6M28 41h6"/>`,
  // trash bin with a check
  bin: `<path d="M12 14h24M20 14v-4h8v4M15 14l2 26h14l2-26"/><path d="M20 27l3 3 6-6"/>`,
  // shield with a wave
  shield: `<path d="M24 6l15 6v10c0 10-7 17-15 20-8-3-15-10-15-20V12z"/><path d="M15 26c3-3 6-3 9 0s6 3 9 0"/>`,
  // leaf
  leaf: `<path d="M38 10C20 10 10 20 10 38c18 0 28-10 28-28z"/><path d="M10 38L28 20"/>`,
  // binoculars
  binoculars: `<circle cx="14" cy="31" r="7"/><circle cx="34" cy="31" r="7"/><path d="M21 31h6M10 25l4-13h5l2 13M38 25l-4-13h-5l-2 13"/>`,
  // scallop shell
  shell: `<path d="M24 38L8 20a16 16 0 0 1 32 0z"/><path d="M24 38V12M24 38L15 15M24 38l9-23M20 38h8v4h-8z"/>`,
  // island with a palm tree
  island: `<path d="M6 38c6-6 30-6 36 0"/><path d="M24 34c0-8 1-14 4-20"/><path d="M28 14c-4-4-10-3-12 0M28 14c4-4 10-3 12 1M28 14c0-4-3-7-7-7"/>`,
  // two pins joined by a dashed road
  road: `<circle cx="12" cy="34" r="4"/><circle cx="36" cy="14" r="4"/><path d="M15 31c6-4 4-10 10-12s6-2 8-3" stroke-dasharray="3 4"/>`,
  // globe
  globe: `<circle cx="24" cy="24" r="16"/><path d="M8 24h32M24 8c-6 5-6 27 0 32M24 8c6 5 6 27 0 32"/>`,
};

export const LOCK_ICON = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M7 11V8a5 5 0 0 1 10 0v3h1v10H6V11h1zm2 0h6V8a3 3 0 0 0-6 0v3z" fill="currentColor"/></svg>`;

export function badgeIcon(name) {
  return `<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor"
    stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name]}</svg>`;
}

// Stamp color: ties each badge to a color the app already uses
//   coral = finds milestones · espresso = cleanups (litter's color)
//   frosted / coral / deep = plant / animal / treasure (their card colors)
//   sand = travel
const BADGES = [
  { id: 'first-splash', title: 'First Splash', desc: 'Log your first find', icon: 'splash', color: 'coral', goal: 1, count: (s) => s.total },
  { id: 'beachcomber', title: 'Beachcomber', desc: 'Log 5 finds', icon: 'footprints', color: 'coral', goal: 5, count: (s) => s.total },
  { id: 'tide-turner', title: 'Tide Turner', desc: 'Clean up your first litter', icon: 'bin', color: 'espresso', goal: 1, count: (s) => s.cleaned },
  { id: 'shore-keeper', title: 'Shore Keeper', desc: 'Clean up 5 litter finds', icon: 'shield', color: 'espresso', goal: 5, count: (s) => s.cleaned },
  { id: 'botanist', title: 'Botanist', desc: 'Find a plant', icon: 'leaf', color: 'frosted', goal: 1, count: (s) => s.plant },
  { id: 'wildlife-watcher', title: 'Wildlife Watcher', desc: 'Spot an animal', icon: 'binoculars', color: 'coral', goal: 1, count: (s) => s.animal },
  { id: 'treasure-hunter', title: 'Treasure Hunter', desc: 'Find a treasure', icon: 'shell', color: 'deep', goal: 1, count: (s) => s.treasure },
  { id: 'island-hopper', title: 'Island Hopper', desc: 'Visit 3 different beaches', icon: 'island', color: 'sand', goal: 3, count: (s) => s.beaches },
  { id: 'road-tripper', title: 'Road Tripper', desc: 'Two finds 50+ miles apart', icon: 'road', color: 'sand', goal: 50, unit: 'miles', count: (s) => s.farthest },
  { id: 'world-traveler', title: 'World Traveler', desc: 'Two finds 500+ miles apart', icon: 'globe', color: 'sand', goal: 500, unit: 'miles', count: (s) => s.farthest },
];

/**
 * @param {object[]} finds  your finds (from getAllFinds)
 * @returns {object[]} each badge + { earned, progress } where progress is
 *   text like "2 of 5" or "32 of 50 miles"
 */
export function getBadges(finds) {
  const stats = countThings(finds);
  return BADGES.map((badge) => {
    const value = badge.count(stats);
    const shown = Math.min(Math.floor(value), badge.goal);
    return {
      ...badge,
      earned: value >= badge.goal,
      progress: `${shown} of ${badge.goal}${badge.unit ? ` ${badge.unit}` : ''}`,
    };
  });
}

function countThings(finds) {
  const beaches = new Set();
  const spots = [];
  const stats = { total: finds.length, cleaned: 0, plant: 0, animal: 0, treasure: 0 };

  for (const find of finds) {
    if (find.cleaned) stats.cleaned += 1;
    if (find.category === 'plant') stats.plant += 1;
    if (find.category === 'animal') stats.animal += 1;
    if (find.category === 'object') stats.treasure += 1; // "object" is shown as Treasure
    if (find.beachName) beaches.add(find.beachName.trim().toLowerCase());
    if (typeof find.lat === 'number' && typeof find.lng === 'number') spots.push(find);
  }

  stats.beaches = beaches.size;
  stats.farthest = farthestApart(spots);
  return stats;
}

// The biggest distance (in miles) between any two finds with a location
function farthestApart(spots) {
  let farthest = 0;
  for (let i = 0; i < spots.length; i++) {
    for (let j = i + 1; j < spots.length; j++) {
      farthest = Math.max(farthest, milesBetween(spots[i], spots[j]));
    }
  }
  return farthest;
}

// Straight-line ("as the crow flies") distance on the Earth's surface
function milesBetween(a, b) {
  const EARTH_RADIUS_MILES = 3958.8;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_MILES * Math.asin(Math.sqrt(h));
}
