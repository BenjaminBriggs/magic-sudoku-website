# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Architecture

Static marketing website for Magic Sudoku, an iPhone, iPad and Mac Sudoku app. No build process — edit HTML/CSS/JS directly, except the Learn pages built from the app's guides (see Learn Pages below).

- **TailwindCSS** via CDN with custom color theme matching the iOS app
- **Vanilla JavaScript** for interactivity
- **Netlify** for hosting
- **Client-side includes** (`js/includes.js`) — elements with `include-html="/includes/foo.html"` attributes get their content fetched and injected at DOMContentLoaded

### Pages

- `index.html` — Landing page with feature bento grid
- `puzzle.html` — Puzzle viewer with deep linking to iOS app via `magic-sudoku://puzzle/{id}`
- `shared.html` — Player-made puzzle page for `/c/<payload>` links: decodes title, author, instructions and grid from the link (`js/shared-puzzle.js`, mirrors the app's `SharedPuzzle.swift`), deep links to `magic-sudoku://c/<payload>`
- `daily.html` — Daily puzzle page for `/daily/<yyyy-MM-dd>` links: names the day and deep links to `magic-sudoku://daily/<date>`. Never shows the grid, so a day that hasn't started can't be given away
- `learn.html` — Hub linking to the lessons in `learn/`
- `learn/how-to-play.html`, `learn/glossary.html` — Hand-written lessons
- `learn/*.html` (the rest) — A page per technique guide, generated: don't edit by hand
- `privacy.html`, `support.html` — Standard pages

`puzzle.html`, `shared.html` and `daily.html` import `js/puzzle-page.js` (an ES module) for the board and the button that opens the link in the app.

### Shared Components

Header and footer are in `includes/` and loaded client-side. Every page must include:
```html
<span include-html="/includes/header.html"></span>
<!-- page content -->
<footer class="bg-tertiaryBg text-secondaryFg py-12">
    <div include-html="/includes/footer.html"></div>
</footer>
<script src="/js/includes.js"></script>
```

### Color System

Tailwind config is defined inline in each page's `<head>`. Colors mirror the iOS app's asset catalog:
- `accent`, `primaryBg`, `secondaryBg`, `tertiaryBg`, `primaryFg`, `secondaryFg`
- `highlight.blue`, `highlight.green`, `highlight.orange`, `highlight.red`, `highlight.yellow`
- `index.html` has the most complete config including `cellPrimary`, `cellAlternate`, `pen`, `pencil`

### Routing (Netlify)

- `/.well-known/*` — served directly (app association files)
- `/puzzle/*` and its short form `/p/*` — rewritten to `puzzle.html?id=:splat`
- `/c/*` — rewritten to `shared.html` (the page reads the payload from the path)
- `/daily/*` — rewritten to `daily.html` (the page reads the date from the path)
- `/og/*` — puzzle link pictures, drawn by an edge function (below)
- Repo files that aren't part of the site (`CLAUDE.md`, `netlify/`, `scripts/`, `data/`, `tests/` and others) answer 404
- Anything else that isn't a file falls through to Netlify's `404.html`

Configured in both `netlify.toml` and `_redirects` (Netlify uses both).

### Link previews (Netlify Edge Functions)

Link crawlers (WhatsApp, Slack, Discord, X, a link pasted into Messages) read `og:` tags without
running the page's scripts, so two edge functions in `netlify/edge-functions/` give each puzzle
link its own preview:

- `puzzle-preview-tags.js` on `/puzzle/*`, `/p/*` and `/c/*` swaps the page's `og:`/`twitter:` tags
  and `<title>` for the puzzle's: a created puzzle's name, otherwise "Expert Sudoku", or just
  "Sudoku" where the rating isn't shown (the app's own previews use the same words). Invalid puzzles keep the static tags.
- `puzzle-preview-image.js` on `/og/*` draws the `og:image`, 1200 × 630: the givens on the app's
  board, tilted and running off the right edge so it doesn't show the whole puzzle, the rating,
  the title, and the app icon. `/og/c/<payload>.png` is the picture for `/c/<payload>`.
  It renders SVG with resvg-wasm (`netlify/edge-functions/vendor/`, wasm in `preview/`) and the
  app's Rubik fonts in `preview/`, and caches each picture for good: the path is the puzzle.
  The icon is `preview/app-icon.png`, 96 px from the app's `Icon Exports/Icon-iOS-Default`
  export in sRGB, not the touch icons in `images/`, which crop it to fill a square.

The words and the drawing are in `js/puzzle-preview.js`, which imports `js/shared-puzzle.js` (an
ES module, also imported by `shared.html`). Only the givens are drawn, never a solution.

Test them with `netlify dev` (`python3 -m http.server` doesn't run edge functions), then
`curl http://localhost:8888/c/<payload>` and open `/og/c/<payload>.png`.

## Development

```bash
python3 -m http.server 8080
```

Note: the include system uses `fetch()`, so you need an HTTP server (not `file://`).

### Tests

```bash
node --test tests/
```

No dependencies. `tests/fixtures/share-links.json` is a copy of the app's golden share links (`PuzzleDistribution/Tests/PuzzleDistributionTests/Fixtures/share-links.json` in the app repo): copy it again whenever the app's changes, and `js/shared-puzzle.js` must read every link in it.

### Learn Pages

The technique guides and rules are written once, in the app's `SudokuGuides` package, and exported to `data/guides.json`. `scripts/build-learn.py` builds the Learn pages from it:

```bash
# In ../magic-sudoku: export the guides
swift run --package-path GuideExport guide-export ../Magic-Sudoku-Website/data/guides.json
# Here: rebuild the pages
python3 scripts/build-learn.py
```

- Each technique page is written whole from `scripts/learn/technique.html`; hand-written sections for a page go in `scripts/learn/extras/<slug>.html`.
- In hand-written files, only the regions marked `<!-- guides:name -->` … `<!-- /guides:name -->` are generated: the lessons in `learn.html` and `sitemap.xml`, and How to Play's rules steps, lesson number and navigation.
- A page's address is set in the script's `SLUGS`; a guide the app adds needs one there.
- Worked examples are drawn by `renderGuideBoard` in `js/learn.js` from each board's `data-frame`.
- To change a technique's copy, change it in the app and re-export.

### App Store ID

`id6742204685` — used in App Store links and `apple-itunes-app` meta tags.

### iOS App Repo

The companion iOS app is at `../magic-sudoku`. Useful for referencing color assets, feature descriptions, and marketing copy.

## Deployment

Automatic via Netlify on push to repository.