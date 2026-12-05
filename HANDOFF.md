# HANDOFF — termic.dev landing page, v5.3 brand

For the coding agent that ports this into the real termic.dev repo. Read it fully before you touch anything.

## What this is

A standalone Astro 5.18.1 project (same Astro version as live termic.dev) that rebuilds the **landing page only**
(`/`) in the new brand: the `t_` mark (the wordmark's own lowercase t from Monaspace Xenon 560 plus a cell-wide
copper underscore cursor), graphite + bone surfaces, Fraunces for display, Monaspace Neon for text, Monaspace Xenon
for code and the wordmark.

Copy, section order, links, image alt texts, the OS-dependent install line and the umami event attributes were
taken 1:1 from live termic.dev on **2026-12-03** (release v2.5.10). Nothing was invented. If live copy changed
since then, live wins: re-sync the text, keep the markup.

Status: builds clean (`astro check`: 0 errors), Playwright 18/18 green at 1440 / 834 / 390,
Lighthouse (mobile, throttled) performance 87 (varies ±2 per run) · accessibility 100 · best practices 100 · SEO 100.

## Run it

```sh
npm ci
npm run dev          # http://localhost:4321
npm run build        # → dist/
npx playwright install chromium && npm test   # builds, serves on :4330, runs tests/page.spec.ts
```

## Map

| Path | What |
|---|---|
| `src/pages/index.astro` | the whole page, sections in live order; data arrays (`DAILY`, `HOOD`, `PHONES`, `FOOT`) at the top |
| `src/layouts/Base.astro` | `<head>`: meta/OG/icons as live; theme-color and color-scheme now dark |
| `src/styles/global.css` | tokens (`:root`), `.light` role overrides for the bone sections, type + layout primitives |
| `src/components/Install.astro` | install line: macOS → brew, Linux → `curl … install.sh`, Windows → installer button; copy button with textarea fallback (same logic as live) |
| `src/components/Lockup.astro` | `t_` mark + `termic.dev` wordmark (live text, Xenon 560 / `.dev` 400 in Stone) |
| `src/components/Tile.astro`, `Glyph.astro` | line icons on small graphite tiles (replace the old 01/02/03 numbers) |
| `src/components/Vendor.astro`, `src/data/vendors.json` | claude / codex / antigravity / Apple / Android / GitHub marks, paths as on live |
| `src/data/release.ts` | version + download URLs — **bump per release** (or wire to whatever live uses today) |
| `public/brand/icon.svg` | app icon (same master as `src-tauri/icons/icon.svg` in the app PR) |
| `public/favicon.*`, `apple-touch-icon.png`, `og-image.png` | new favicons (small optical size) and OG image |
| `public/fonts/` | Latin subsets, SIL OFL 1.1; Monaspace subsets renamed "Termic Neon/Xenon" because of its Reserved Font Name, see `public/fonts/README.md` |
| `public/screenshots/**` | your existing screenshots, downloaded from termic.dev unchanged |
| `src/components/LiveDemo.astro` | hero live demo: poster, "Try it live" swaps in an iframe of `/demo/`, scaled from a 1440 x 900 (down to 1120 wide) logical window; below 760 px a poster with a note instead |
| `public/demo/` | the browser demo build, copied from the Termic repo (`npm run demo:build` there, then `TERMIC_DIR=../termic node scripts/sync-demo.mjs` here) |
| `public/screenshots/demo-poster-*.webp` | poster, a capture of the same demo (refresh it when the UI changes visibly) |
| `tests/page.spec.ts`, `tests/demo.spec.ts` | regression checks (see below) |

## Tokens

| Token | Value | Use |
|---|---|---|
| `--graphite` / `-2` / `-3` | `#151311` / `#1E1B18` / `#2B2723` | page / alt sections + cards / lines |
| `--deep` | `#0F0E0C` | CTA, footer, command field |
| `--bone` / `--bone-2` | `#EFE9DF` / `#E3DBCE` | light sections (Free, Questions) |
| `--stone` | `#A79E91` | `.dev` in the wordmark |
| `--copper` / `-hi` / `-lo` | `#D98752` / `#F6C8A4` / `#9C5530` | cursor, accents, links (`-lo` on bone for contrast) |
| `--patina` | `#6F9C8C` | "Runs locally" |
| vendor colours | `#E2774E` claude · `#3DB874` codex · `#A383F2` antigravity | lifted from live for the dark ground |

Brand rules: never the t without its underscore; never two cursors in one lockup (the hero wordmark has the
blinking cursor, the nav/footer lockup has none); no pixel/dot-matrix lettering; no tracking changes on mono.

## How to port into the real repo

1. Copy `public/brand`, `public/fonts`, the favicons and `og-image.png` into the live project's `public/`.
2. Move `global.css` tokens into the live stylesheet. Live uses Tailwind (`--color-*` vars): map the roles
   (`--bg`, `--ink`, `--body`, `--mute`, `--line`, `--acc`, `--card`) onto your existing variables rather than
   keeping two systems.
3. Replace the live index sections one by one with the markup from `index.astro`; keep live's components where
   they already exist (install line, umami, sitemap, docs layout). Diff against this page with the screenshots.
4. Sub-pages (`/docs/`, `/blog/`, `/vs/…`, `/download/`, `/mobile/` …) are **not** part of this handoff. They
   should pick up the new tokens, fonts and lockup automatically once step 2 is done; check them visually.
5. Keep `color-scheme: dark` and `theme-color #151311` only if the whole site goes dark. If the docs stay light,
   set them per page.
6. Run `tests/page.spec.ts` against the ported page (adjust the h2 list if copy moved).

## Tests in `tests/page.spec.ts`

- no horizontal scroll at 1440 / 834 / 390, no console errors, no 4xx/5xx;
- every image loads and has `alt`;
- exactly one `h1`, the 12 `h2` in live order, every `<a>` has `href`, anchors `#remote` and `#sandbox` exist;
- copy button copies; install line switches for Windows / Linux user agents;
- nav + install tap targets ≥ 32 px.

## Tests in `tests/demo.spec.ts`

- the poster loads before any `/demo/` request, frame stays 16:10;
- phone: no play button, the "needs a laptop-sized screen" note instead;
- the demo boots without page or console errors, the iframe fits the frame, and no IPC command went unanswered (`__demoUnmocked` empty);
- the sidebar reaches working, attention and done; answering the waiting agent with `y` finishes its turn;
- the theme picker stays open and switches; Restart reloads.

## Keeping the demo current

The demo is the app's own frontend (Termic branch `feat/browser-demo`, `docs/demo.md` there), so it follows
the UI on every rebuild. Wire `npm run demo:build` + `scripts/sync-demo.mjs` into the site's deploy (or a
release workflow in the app repo) and it never needs hand edits. In the app repo, `src/demo/defaults.test.ts`
goes red when an IPC command changes without regenerating the demo's defaults.

## Known gaps / decide yourself

- Sponsor logo still hot-links `static.dontpayfull.com` (as live). Self-host it if you prefer.
- LCP on throttled mobile is the hero paragraph (web-font swap). Preloading Neon helps; a `size-adjust`ed
  fallback font would help more.
- The hero H1 wraps to three lines below ~700 px. That is intended; check it reads well on your phones.
- Fonts are subset to Latin-1 + a few punctuation marks. Add ranges if copy gains other characters.
