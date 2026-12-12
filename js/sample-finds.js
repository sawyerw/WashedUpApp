// js/sample-finds.js — 9 sample finds so the app can be tried out (and graded)
// without going to the beach first.
//
// Used by the Profile page's "Try it out" box (works everywhere, including
// GitHub Pages) and by dev-seed.js's console tools on Live Server.
// Sample finds are saved with `sample: true`, so removing them never
// touches the user's own finds.

import * as db from './db.js';
import { CATEGORIES } from './components/find-card.js';

// Card colors from the style tile: [background, text]
const COLORS = {
  litter: ['#492627', '#FFFDF7'],
  plant: ['#B6E6E9', '#492627'],
  animal: ['#FF7C5F', '#492627'],
  object: ['#2B6778', '#FFFFFF'],
};

// All on the Outer Banks, NC, near the community finds (data/community.json)
export const SAMPLES = [
  { title: 'Blue bottle cap', category: 'litter', beachName: 'Nags Head', lat: 35.9575, lng: -75.6215, date: '2026-11-28', description: 'Half buried near the dunes.', cleaned: true, cleanedDate: '2026-11-28' },
  { title: 'Knotted sea lettuce', category: 'plant', beachName: 'Nags Head', lat: 35.9548, lng: -75.6199, date: '2026-11-28', description: 'Bright green and still wet.' },
  { title: 'Horseshoe crab shell', category: 'animal', beachName: 'Kitty Hawk', lat: 36.0702, lng: -75.6931, date: '2026-11-21', description: 'Just the molt, no crab inside.' },
  { title: 'Green sea glass', category: 'object', beachName: 'Duck', lat: 36.1698, lng: -75.7488, date: '2026-11-14', description: 'Frosted and smooth, about the size of a thumbnail.' },
  { title: 'Tangled fishing line', category: 'litter', beachName: 'Rodanthe', lat: 35.5937, lng: -75.4640, date: '2026-11-07', description: 'Wrapped around a piece of driftwood.' },
  { title: 'Moon snail shell', category: 'animal', beachName: 'Rodanthe', lat: 35.5905, lng: -75.4628, date: '2026-11-07', description: 'Perfect spiral, no chips.' },
  { title: 'Beach grass clump', category: 'plant', beachName: 'Cape Hatteras', lat: 35.2468, lng: -75.5222, date: '2026-10-31', description: 'Pulled up by the last storm.' },
  { title: 'Driftwood branch', category: 'object', beachName: 'Cape Hatteras', lat: 35.2445, lng: -75.5249, date: '2026-10-31', description: 'Bleached white, almost a meter long.' },
  { title: 'Chip bag', category: 'litter', beachName: 'Duck', lat: 36.1725, lng: -75.7502, date: '2026-10-24', description: 'Caught on the beach access fence.' },
];

// Draws a simple placeholder "photo": category color, wavy lines, and the title.
function makePlaceholderPhoto({ title, category }) {
  const size = 800;
  const [bg, fg] = COLORS[category];
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = fg;
  ctx.globalAlpha = 0.18;
  ctx.lineWidth = 10;
  for (let y = 120; y < size; y += 110) {
    ctx.beginPath();
    for (let x = 0; x <= size; x += 20) {
      const wave = y + Math.sin(x / 60) * 18;
      x === 0 ? ctx.moveTo(x, wave) : ctx.lineTo(x, wave);
    }
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 56px "Work Sans", sans-serif';
  ctx.fillText(title, size / 2, size / 2, size - 80);
  ctx.font = '36px "Work Sans", sans-serif';
  // Uses the shown name, so "object" finds say "treasure"
  ctx.fillText(`sample · ${CATEGORIES[category].label.toLowerCase()}`, size / 2, size / 2 + 70);

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.8));
}

/** Returns only the sample finds. Pass finds you already loaded to skip a read. */
export async function getSampleFinds(finds) {
  return (finds ?? (await db.getAllFinds())).filter((f) => f.sample);
}

/**
 * Adds the 9 sample finds (with placeholder photos).
 * If they're already there, does nothing unless force is true.
 * Returns how many were added.
 */
export async function loadSampleFinds({ force = false } = {}) {
  if (!force && (await getSampleFinds()).length) return 0;
  let added = 0;
  for (const sample of SAMPLES) {
    const photo = await makePlaceholderPhoto(sample);
    await db.addFind({ ...sample, sample: true, aiNotes: 'Sample data' }, photo);
    added += 1;
  }
  return added;
}

/** Removes only the sample finds. Returns how many were removed. */
export async function removeSampleFinds() {
  const samples = await getSampleFinds();
  for (const find of samples) await db.deleteFind(find.id);
  return samples.length;
}
