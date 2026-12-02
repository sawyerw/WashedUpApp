# Washed Up

A Progressive Web App for identifying and recording beach litter, plants, and animals.
HCDD 340 class project by Sawyer Wright, Saintecile Johnson, and Riddhi Aitha.

## How to run

- **Locally:** open the folder in VS Code, right-click `index.html`, and choose **Open with Live Server**.
- **Online:** turn on GitHub Pages for the repo (Settings → Pages → Deploy from branch `main`, folder `/root`).
- **Install as an app:** in Chrome, click the install icon in the address bar.

No build step or npm install is needed.

## File structure

| File / folder | What it does |
|---|---|
| `index.html` | App shell: skip link, navigation, and the `<main>` area where pages are drawn |
| `manifest.json` | PWA settings (name, colors, icons) that make the app installable |
| `sw.js` | Service worker: caches app files so the app installs and opens offline |
| `styles.css` | Color tokens, base styles, and the responsive layout (bottom tabs → sidebar at 768px) |
| `main.js` | Entry point: starts the router and registers the service worker |
| `js/components/find-card.js` | Builds the scrapbook find card (`renderFindCard`) plus helpers to format dates/coordinates and escape user text |
| `js/router.js` | Hash-based page switching (`#/journal`, `#/add`, `#/find/:id`, `#/map`, `#/profile`) |
| `js/pages/*.js` | One file per page. Each exports a `title` and a `render(main, params)` function |
| `icons/` | App icon (SVG source + PNG sizes for install) and default avatar |
| `icons/stickers/` | Category stickers (litter, plant, animal, object) + cleaned stamp |
| `fonts/` | Caveat (titles) and Work Sans (body), self-hosted, SIL Open Font License |
| `.vscode/settings.json` | Runs Live Server on port 5501 so this app doesn't share storage with other projects |

## Major functions

- `startRouter()` (`router.js`): listens for URL hash changes and draws the matching page
- `handleRoute()` (`router.js`): renders a page, highlights the active tab, updates the title, and moves focus to the page heading for accessibility
- `renderFindCard(find, options)` (`find-card.js`): returns the HTML for one find card, colored by category
- `render(main, params)` (each page file): builds that page's content

*(This README gets extended as features are added.)*
