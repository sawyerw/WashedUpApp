# Washed Up

A Progressive Web App (PWA) for logging what you find at the beach: **litter, plants, animals, and treasures** (shells, sea glass…). Take or upload a photo, tag it, and see your finds in a scrapbook-style journal, on a map, and as badges.

HCDD 340 class project by Sawyer Wright, Saintecile Johnson, and Riddhi Aitha.

**Live app:** https://YOUR-USERNAME.github.io/YOUR-REPO-NAME/ ← *replace with the GitHub Pages link*

---

## Contents

- [Washed Up](#washed-up)
  - [Contents](#contents)
  - [How to run](#how-to-run)
    - [Option 1: online (easiest)](#option-1-online-easiest)
    - [Option 2: locally with VS Code](#option-2-locally-with-vs-code)
    - [Install it as an app](#install-it-as-an-app)
  - [How to test (for graders)](#how-to-test-for-graders)
  - [Features by page](#features-by-page)
  - [Rubric checklist](#rubric-checklist)
  - [Accessibility](#accessibility)
  - [Privacy and data](#privacy-and-data)
  - [Code structure](#code-structure)
    - [How it fits together](#how-it-fits-together)
    - [Files and folders](#files-and-folders)
    - [Data model: a "find"](#data-model-a-find)
  - [Major functions](#major-functions)
    - [App framework](#app-framework)
    - [Data](#data)
    - [Shared components](#shared-components)
    - [Pages](#pages)
  - [Credits](#credits)

---

## How to run

No build step, no `npm install`. The app is plain HTML, CSS, and JavaScript.

> **Important:** don't open `index.html` by double-clicking it. Browsers block JavaScript modules on `file://` pages, so the app must be served by a web server. Use one of the options below.

### Option 1: online (easiest)
Open the **Live app** link above in Chrome (desktop) or Safari (iPhone).

### Option 2: locally with VS Code
1. Open the project folder in VS Code.
2. Install the **Live Server** extension (if you don't have it).
3. Right-click `index.html` → **Open with Live Server**. It opens at `http://127.0.0.1:5501` (the port is set in `.vscode/settings.json`).

Any other static server also works, for example `python -m http.server` in the project folder, then open `http://localhost:8000`.

### Install it as an app
- **Chrome (desktop):** click the **install icon** at the right end of the address bar (or ⋮ menu → **Cast, save, and share → Install page as app**).
- **iPhone:** open the link in **Safari**, tap **Share → Add to Home Screen → Add**. Then open Washed Up from the home-screen icon. (On iPhone, the home-screen app and a Safari tab keep separate data, so add finds in the installed app.)
- **Android:** Chrome ⋮ menu → **Install app**.

After the first visit, the app also opens **offline** (only the map background needs internet).

---

## How to test (for graders)

Your copy of the app starts **empty**, because finds are saved only on the device that made them. The quickest way to see everything:

1. Go to **Profile** (avatar in the top-right on phones, or in the sidebar) → **Try it out** → **Load sample finds**. This adds 9 sample finds from the Outer Banks, NC, with placeholder photos. Watch the **badges** unlock (8 of 10).
2. **Journal:** see the stats ("The Sand Bar") and the cards. Try the category filter chips (several can be on at once).
3. Open a card → **Find Detail:** try **Mark as cleaned** (litter only), **Edit**, **Share**, and **Delete find**.
4. **Add Find** (the coral + button): **Take photo** (uses the camera on phones) or **Upload photo**, allow **location**, fill in the details, and save. Your new find appears in the Journal and as a coral star on the Map.
5. **Map:** coral stars are your finds, blue pins are community finds. Click/tap a pin to see its card (a pop-up on desktop, a bottom sheet on phones). Try the **Mine / Community** and category filters, and the **Map / List** switch.
6. **Profile:** **Edit profile** to add a photo, name, and fun phrase. The small avatars in the navigation update right away.
7. When you're done, **Try it out → Remove sample finds** removes only the samples. Your own finds stay.

**Responsive check:** Chrome DevTools → device toolbar. Phones (under 768px) get a floating bottom dock; tablets and desktops get a left sidebar.

---

## Features by page

| Page | URL | What you can do |
|---|---|---|
| **Journal** (home) | `#/journal` | Stats panel (finds, litter cleaned up, beaches), multi-select category filters with counts, scrapbook cards newest first, friendly empty state |
| **Add Find** | `#/add` | 3 steps: **Photo** (camera or upload) → **Details** (category, title, description, beach, date, "I cleaned this up", GPS location) → **Saved!** Warns before throwing away an unsaved photo |
| **Find Detail** | `#/find/:id` | Big photo + details card. Mark litter as cleaned, edit, share (phone share sheet with the photo, or copy to clipboard), delete with a confirmation |
| **Map** | `#/map` | Your finds (stars) and community finds (pins) on an OpenStreetMap map. Filters, pop-up cards, phone bottom sheet, and a **List** view of the same finds |
| **Profile** | `#/profile` | Avatar photo, name, fun phrase, 10 badges with progress, "Try it out" sample finds, About & privacy |

**Categories:** Litter, Plant, Animal, and Treasure. (In the code and saved data, Treasure is stored as `object`; only the label shown to people says "Treasure".) Only litter can be marked as cleaned.

**Badges** (worked out from your finds, nothing extra is stored):

| Badge | Earned when |
|---|---|
| First Splash | 1 find |
| Beachcomber | 5 finds |
| Tide Turner | 1 litter cleanup |
| Shore Keeper | 5 litter cleanups |
| Botanist | 1 plant find |
| Wildlife Watcher | 1 animal find |
| Treasure Hunter | 1 treasure find |
| Island Hopper | finds at 3 different beaches |
| Road Tripper | two finds at least 50 miles apart |
| World Traveler | two finds at least 500 miles apart |

---

## Rubric checklist

| Requirement | How Washed Up meets it |
|---|---|
| Works as an app and in a browser; installable in Chrome | `manifest.json` + service worker (`sw.js`); install steps above |
| Works on different devices | Phone layout (bottom dock, bottom sheet on the map) under 768px; sidebar layout for tablet and desktop. Checked at 320, 375, 390, 810, and 1280px wide with no sideways scrolling |
| At least 3 non-trivial pages | 5 pages: Journal, Add Find, Find Detail, Map, Profile |
| Stores and retrieves persistent data / online resources | IndexedDB (finds, photos, avatar) + localStorage (name, phrase); OpenStreetMap tiles and `data/community.json` |
| Icon and consistent theme | App icon in `icons/`; one color palette, two fonts, and scrapbook components defined in `styles.css` |
| Accessibility | See [Accessibility](#accessibility). Automated axe checks found no violations on any page |
| Documentation | This file, plus comments at the top of every code file |
| **Bonus:** 5+ pages, camera, location | Add Find uses the camera (`capture="environment"`) and GPS (`navigator.geolocation`) |

---

## Accessibility

- **Keyboard:** everything works with Tab, Enter, Space, and Escape, with a visible focus ring. A **Skip to main content** link comes first. Map pins open with Enter or Space, and pop-ups close with Escape.
- **Screen readers:** semantic HTML (headings in order, landmarks, lists, labeled form fields). On every page change, focus moves to the new page's heading and the change is announced. Status messages use `role="status"`.
- **The map has a text alternative:** the **List** view shows the same finds as plain rows.
- **Never color alone:** categories have a sticker + text label, pins differ by shape (star vs. pin), selected chips show a ✓, errors show ⚠ + text, locked badges say "Locked · 2 of 5".
- **Contrast:** all text meets WCAG AA (4.5:1, or 3:1 for large text). Pairs were checked when the palette was chosen.
- **Touch targets** are at least 44px. Focused items never hide behind the phone dock.
- **Reduced motion:** animations are turned off when the device asks for less motion.
- **Photos** have alt text ("Photo of {title}").

---

## Privacy and data

- Finds, photos, and the profile are saved **only in this browser on this device** (IndexedDB and localStorage). Nothing is uploaded.
- Photos are shrunk before saving, which also removes hidden GPS data (EXIF) from the image file.
- **Share** only sends what the user chooses (text + photo).
- Community finds in `data/community.json` are made-up examples.

---

## Code structure

### How it fits together

```
index.html ─► main.js ─► router.js ─► js/pages/<page>.js ─► components (cards, form, dialog)
                 │                          │
                 │                          └─► data layer: db.js (IndexedDB), settings.js (localStorage)
                 ├─► avatar.js (keeps every avatar picture up to date)
                 └─► sw.js (service worker: installable + offline)
```

- **Routing:** the URL hash (`#/journal`, `#/find/abc123`, …) picks the page. `router.js` loads that page's file only when it's first opened, draws it into `<main>`, updates the tab title, and moves focus to the heading.
- **Pages** are ES modules. Each exports `title` and `render(main, params)`, and optionally `beforeLeave()` (to stop leaving with unsaved work) and `cleanup()` (to free memory).
- **Data changes** fire events on `window` (`washedup:finds-changed`, `washedup:avatar-changed`, `washedup:settings-changed`), so other parts of the page can update.

### Files and folders

| File / folder | What it does |
|---|---|
| `index.html` | App shell: skip link, navigation (dock on phones, sidebar on wider screens), phone top bar, `<main>` where pages are drawn, the "wiggle" SVG filter for the hand-cut paper edges |
| `main.js` | Entry point: starts the router and avatars, registers the service worker, asks the browser to keep data, loads dev tools on localhost only |
| `styles.css` | All styles: design tokens (colors, fonts, spacing), layout, and components, in numbered sections (1 Fonts … 15 Profile) |
| `manifest.json` | PWA settings: name, colors, icons, start page |
| `sw.js` | Service worker. Caches the app files so it installs and opens offline. Network first, so updates show up right away when online |
| `js/router.js` | Hash-based page switching and loading pages on demand |
| `js/db.js` | IndexedDB data layer: finds, photos (+ thumbnails), avatar, stats |
| `js/settings.js` | Name and fun phrase in localStorage |
| `js/image-utils.js` | Shrinks photos before saving (and strips EXIF/GPS) |
| `js/lazy-photos.js` | Loads card photos only when they scroll near the screen, using small thumbnails |
| `js/avatar.js` | Shows the saved profile photo in every avatar image |
| `js/badges.js` | Badge list, counting, distance between finds, badge icons |
| `js/sample-finds.js` | The 9 sample finds for "Try it out" |
| `js/dev-seed.js` | Developer console tools (`washedUp.seed()` etc.), loaded only on localhost |
| `js/components/find-card.js` | Builds a find card (normal, small, and wide versions) + the category list and text helpers |
| `js/components/find-form.js` | The details form shared by Add Find and Edit |
| `js/components/confirm-dialog.js` | Accessible "Are you sure?" pop-up using `<dialog>` |
| `js/pages/journal.js` | Journal page |
| `js/pages/add-find.js` | Add Find page (3 steps, camera, location) |
| `js/pages/find-detail.js` | Find Detail page (cleaned, share, edit, delete) |
| `js/pages/map.js` | Map page (Leaflet map, pins, filters, pop-up / bottom sheet, list view) |
| `js/pages/profile.js` | Profile page (profile card + edit, badges, Try it out, About) |
| `data/community.json`, `data/community/` | Made-up community finds and their photos |
| `lib/leaflet/` | Leaflet map library (`leaflet.js`, `leaflet.css`), loaded only on the Map page |
| `icons/` | App icons, default avatar, category stickers (`stickers/`) |
| `fonts/` | Caveat (titles) and Work Sans (body), saved in the repo |
| `.vscode/settings.json` | Live Server port 5501, so this app has its own storage |

### Data model: a "find"

```
id, title, category (litter | plant | animal | object), description, beachName,
lat, lng, date (YYYY-MM-DD), cleaned, cleanedDate, hasPhoto, createdAt, updatedAt, sample
```

Photos are stored separately (keyed by the find's `id`), so lists can load every find without reading any photos. Community finds also have `foundBy` and a `photo` path.

---

## Major functions

### App framework
- `startRouter()`, `handleRoute()` (`router.js`): watch the URL hash, ask the current page if it's OK to leave, load and draw the new page, highlight the active tab, update the title, and move focus to the heading.
- `render(main, params)`, `cleanup()`, `beforeLeave()` (every page file): draw the page, free memory when leaving, and stop leaving when there's unsaved work.

### Data
- `addFind(data, photo)`, `getFind(id)`, `getAllFinds()`, `updateFind(id, changes, photo)`, `markCleaned(id, cleaned)`, `deleteFind(id)` (`db.js`): save and load finds. Rules are enforced here (valid category, only litter can be cleaned).
- `getPhoto(id)`, `getThumb(id)`, `saveThumb(id, blob)` (`db.js`): full photos and small card thumbnails.
- `getStats(finds)` (`db.js`): totals for the Journal stats.
- `getAvatar()`, `setAvatar(blob)` (`db.js`) and `getSetting()`, `setSetting()` (`settings.js`): profile data.
- `resizePhoto(file, options)` (`image-utils.js`): shrinks a photo to a JPEG and fixes its rotation.
- `lazyLoadPhotos(container)`, `releasePhotos()` (`lazy-photos.js`): load card thumbnails only when needed, and free them afterwards.

### Shared components
- `renderFindCard(find, options)` (`find-card.js`): the HTML for one card, colored by category.
- `mountFindForm(container, options)` (`find-form.js`): builds the details form with validation and accessible error messages.
- `confirmDialog(options)` (`confirm-dialog.js`): shows an "Are you sure?" pop-up and returns `true`/`false`.

### Pages
- **Add Find:** `showStep()` switches between the 3 steps, `onFileChosen()` handles the camera/upload photo, `requestLocation()` gets GPS, `saveFind()` saves.
- **Find Detail:** `toggleCleaned()`, `shareFind()` (Web Share API with a clipboard fallback), `removeFind()`, `mountEditForm()`.
- **Journal:** `setUpFilters()` handles the multi-select category chips.
- **Map:** `loadLeaflet()` loads the map library on demand, `loadPins()` places your finds and community finds, `applyFilters()` shows or hides pins, `openFind()` opens the pop-up (desktop) or bottom sheet (phone), `setView()` switches Map / List, `renderList()` draws the list.
- **Profile:** `drawCard()` / `onSave()` handle the profile and its editing, `drawBadges()` uses `getBadges(finds)` from `badges.js`, `onSampleClick()` loads or removes sample finds (`loadSampleFinds()`, `removeSampleFinds()` in `sample-finds.js`).

---

## Credits

- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors
- Maps drawn with [Leaflet](https://leafletjs.com/) (BSD-2-Clause license)
- Fonts: [Caveat](https://fonts.google.com/specimen/Caveat) and [Work Sans](https://fonts.google.com/specimen/Work+Sans) (SIL Open Font License)
- Stickers and app icon drawn by the Washed Up team
- Community finds are made-up examples for this class prototype
