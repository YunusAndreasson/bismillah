# AGENTS.md: the website

The site that promotes **bismillah**, the editor in the repo root ([../AGENTS.md](../AGENTS.md)).
It is built with Astro 7, fully static, and served by Cloudflare as the `bismillah`
Worker's static assets: files only, no Worker script. It lives at https://bismillah.ink
(since 2026-11-08), its only address.

**Status** The app is now called **emotional** (../docs/decisions/0026-emotional.md), and the
site is being remade for it, in blue ink, for https://emotional.ink. The hero, the first quote and
the running ink are new (2026-12-23). What stands under them, this guide, GUIDELINES.md and the
address are still the ones of the dark redesign shipped that morning, so don't ship before they
follow. In order: the hero, a quote, the running ink, the app's six screens, the film, the closing
laptop, the stick, the tower before dawn, the questions and the last line. The film is optional and
plays in place.
The masthead keeps the stick in reach.
While `public/stick/current` reads `none`, explain availability and omit the commands
at build time. Test the published state in a separate build using a sample version.
Never publish an image or deploy the site as part of a design review.

## Read first

| Read | Before |
|---|---|
| [GUIDELINES.md](GUIDELINES.md) | Any design, copy, image, motion or sound work: the intention, the two worlds, the palette, type, words, pictures, and what the site must never do |
| [../DESIGN.md](../DESIGN.md) | Anything that shows the editor itself, which must look as the app does |

## Rules

- **The site keeps its own promises, which are not the app's.** The app keeps the
  writer's: offline, no telemetry, nothing leaves the machine (../PRIVACY.md); this
  site never speaks for them. The site counts its visits with Cloudflare Web Analytics
  (the author, 2026-11-10): cookieless, no personal data, no tracking across sites,
  the beacon in `Base.astro`, disclosed in one folded question (`src/copy.ts`). Nothing else: no other analytics, no trackers, ads,
  pop-ups, cookie walls or chat, and no other request to a third party: fonts, images
  and scripts are served from this site.
- **The film's lines and the manifesto are fixed.** Reuse the lines in GUIDELINES.md
  exactly. Other words may be drafted, plainly and in the site's voice (GUIDELINES.md,
  Words), for the author to review.
- The name is always lowercase: **bismillah**.
- **Static by default.** No adapter, no Pages Functions or Worker script, no
  request-time code. Anything live runs in the browser. Adding `@astrojs/cloudflare`
  or a `functions/` folder is a decision: say why first.
- Use Astro first. The client module `src/scripts/site.ts` enhances the tour, its
  recordings, image zoom, film player, closing caret and install commands. With scripting
  off the six screens stack as stills, each links to its full capture, and the film uses
  native controls.
- Keep visitor-facing copy in `src/copy.ts`. Preserve the film’s wording and the
  source text in `src/content/her-page.md` used for the VM capture.
- Use semantic colour and size tokens from `src/layouts/Base.astro`. Shared styles
  include the page width, typography, focus, hidden state and reduced motion.
  Use native CSS nesting and container queries where they improve clarity.
- Let the page scroll naturally. A recording plays once, when the visitor stops at its screen
  or chooses its name, and only from its button with reduced motion. Check keyboard, touch, reduced motion,
  JavaScript on and off, and the app’s capture quality on desktop and phone.
- Prefer retrieval over memory for Astro and Cloudflare APIs, because both move fast
  (the `docs-lookup` skill and the `astro-docs` MCP; the global `wrangler` and
  `cloudflare` skills).

## Layout

- `src/layouts/Base.astro`: the document shell, the palette and size tokens, the fonts
  and base type, the caret, the reduced-motion rule, the link preview, and the Cloudflare
  Web Analytics beacon (installed by hand: the site is set to "JS snippet" in Cloudflare,
  so nothing is injected; its token is public).
- `src/pages/index.astro` holds the masthead and the order of the page. `Hero.astro` lays a
  recording of the app on her laptop, and `Ink.astro` the film of the running ink over its first
  frame. Both play once (`Once.astro`, `once` in `site.ts`); without scripts or with reduced motion
  a still shows how they end. `Quote.astro` sets a quote from `copy.quotes`, `Wordmark.astro` the
  name with its three ink dots (`src/ink.ts`, written by `../fonts/tools/build_ink.py`).
  `Photograph.astro` writes a picture's sizes, with a separate photograph for a portrait
  window. `Screens.astro` holds the tour, which
  stands still while the page scrolls through its screens (`tour` in `site.ts`),
  its recordings and the zoom dialog; `src/captures.ts` lists its screens, each from a wide
  window and a narrow one for phones. `Line.astro` marks up keys, filenames, transliteration
  and links in captions, setup and answers.
  `Film.astro` holds the player. `Statement.astro` is the large promise under a photograph, `src/stick.ts` says
  whether a stick is published. `Lid.astro` and `Tower.astro` hold the two photographs that
  change with the scroll (CSS only; both are stills with reduced motion). `Commands.astro` is rendered only in published builds. `404.astro` handles unknown
  paths.
- `src/assets/screens/`: the app's real screens. `scripts/headless.sh node
  scripts/site-demos.ts` in the parent project records the desktop app, once wide and once
  `narrow`; `scripts/screens.sh` copies the stills, and `scripts/media.sh demos` encodes the
  recordings. The setup screen comes from the stick (`pnpm os:shots`).
- `src/assets/scenes/` holds the generated photographs with blank displays and their prompts
  (PROMPTS.md), `src/assets/photographs/` the finished ones. `scripts/photographs.py` lays the
  real screens on them, matches their black to `--page`, fades their edges and makes the
  tower's four frames and the film of the running ink (`scripts/media.sh letter` encodes it).
  Run it after either folder changes, or when `--page` does.
- `public/media/`: the film as HLS and one AV1 file, the loops, the app's recordings, and the captions, in
  versioned folders (`scripts/media.sh`). Encoded from the director project's master;
  committed, so a build needs nothing outside `web/`.
- `public/favicon.svg`: the app's icon (a single cursor), copied from `../src-tauri/icons/source.svg`.
  Copy it again when the icon changes.
- `public/install.sh`, `public/install.ps1`: the stick's install commands (macOS and
  Linux; Windows), served as text and run by `curl … | sh` and `irm … | iex`
  (../docs/decisions/0017-published-stick.md). `Stick.astro` writes the commands on the
  `site` address; with the script only the visitor's own computer's shows (both
  without it, or on a phone or tablet). They download from
  `/stick/<version>/`, named by `public/stick/current`, which reads `none` until an image
  is published (hosting, likely R2, is decided later). The app's
  `os/tests/install.test.ts` runs `install.sh` end to end.
- `public/_headers`: response headers (see Delivery).
- `GUIDELINES.md`, `moodboard.jpg`, `palette.jpg`, `media/`: the design brief and the
  film's frames and loops. These are inputs: move what a page uses into `src/assets/`
  (processed and fingerprinted by Astro) or `public/`.
- `scripts/ship.sh`, `scripts/smoke-test.sh`: deploying (see CI and deploy).
- Run `scripts/fonts.sh` after changing the fonts or the Arabic in `src/copy.ts`.
  It runs `scripts/fonts.py` with uv to subset the app’s masters in `../fonts/`, kern
  punctuation in Duo’s headlines and give Amiri’s vowel marks a colour layer.
  A new headline that starts with a letter missing from `[data-lead]` in `Base.astro` needs its
  side bearing there.
  Commit the WOFF2 files in `src/assets/fonts/`. The attributions and licence
  are in `public/NOTICE.md`. A site build needs only the committed files.
- Run `scripts/media.sh` and `scripts/basmallah.sh` by hand when the film or the
  app's Basmallah changes. Commit their output too.

## Delivery

- `astro build` writes flat files to `dist/` (`build.format: "file"`, `trailingSlash:
  "never"`), so Cloudflare serves `/about` from `about.html` with no redirect.
- `wrangler.jsonc`: the `bismillah` Worker, assets only (`./dist`, no `main`), with
  `not_found_handling: "404-page"`, so an unknown path gets `404.html` with status 404.
  `bismillah.ink` is a custom domain in `routes`: `wrangler deploy` makes its DNS record
  and certificate in the account's zone. `workers_dev` and `preview_urls` are off, so
  that is the only address: a workers.dev one would be `<name>.<account>.workers.dev`,
  which names the account. From 2026-11-03 until the domain, the site was the Pages
  project `bismillah-app` at bismillah-app.pages.dev, for that reason; it was deleted
  once bismillah.ink served, so the site has one address.
- **Browsers:** current stable Chrome, Edge, Firefox and Safari, including iOS.
  Vite targets `esnext` for JavaScript and CSS. Use the newest feature that all of these
  ship without flags (check MDN's browser-compat-data), with no fallback for older
  releases: scroll timelines, `sibling-index()`, `alpha()`, `:open`, `:playing`, invoker
  commands. Three workarounds stay because a current engine still needs them: the
  prefixed slider parts, hls.js (Firefox) and `webkitEnterFullscreen` (iPhone).
  TypeScript extends Astro’s strictest settings and checks JavaScript, erasable
  syntax and side-effect imports.
  Astro's `<Font />` and responsive image layouts write inline styles, which the CSP
  refuses, so the fonts are `@font-face` in `Base.astro` and images list their widths.
- `public/_headers`: `nosniff`, `no-referrer`,
  a `same-origin` opener policy, a same-origin `Content-Security-Policy` (no inline
  script or style, so Astro writes stylesheets as files: `inlineStylesheets: "never"`;
  Trusted Types, so no string reaches `innerHTML`, `eval` or another sink) with one
  exception, Cloudflare Web Analytics: its script from `static.cloudflareinsights.com`
  and its beacon to `cloudflareinsights.com`. The beacon is a file, not inline, and
  touches no sink, so `trusted-types` stays `'none'` (checked in Zen and Chromium,
  2026-11-10). `/_astro/*` and `/media/*` are cached for a year, `immutable`. The install scripts and
  `stick/current` are `text/plain` and `no-cache`; each `/stick/:version/*` folder is
  `immutable` (overlapping rules join their values, so that pattern must not match
  `current`).
- **Video and Range:** static assets ignore `Range` and answer 200 with the whole file,
  and Safari won't play an MP4 that way, and no file may exceed 25 MiB. So the film is
  HLS (Safari and Chrome natively; Firefox and Zen through hls.js), and each loop and
  recording has a one-segment HLS before its MP4. The progressive AV1 file under 24 MiB is only the
  last resort, for a browser without H.264: Firefox reads ahead, lets the connection
  idle, Cloudflare drops it about 30 s later, and without `Range` Firefox can't resume,
  so the film stopped half a minute in (found live, 2026-11-03). `media-src` allows
  `blob:` for hls.js's Media Source.
- The site is open to search engines (no `noindex`, since 2026-11-08). If the address
  ever changes, change it together in `wrangler.jsonc` (`routes`), `astro.config.mjs` (`site`),
  `scripts/ship.sh` (`URL`), `BASE` and the usage line in `public/install.sh` and
  `public/install.ps1`, and `../os/README.md`, `../README.md` and `../SECURITY.md`.
- The site builds from `web/` alone; nothing reads from `../`. If it ever must (the
  editor's fonts in `../fonts/`), copy what it needs in, or widen `ship.sh`'s
  clean-tree check to that path.

## Commands

Run them from `web/`. It is its own pnpm root (pnpm 12, its own lockfile), apart from
the app's.

```bash
pnpm install        # pnpm switches itself to the version in packageManager
pnpm dev            # astro dev
pnpm build          # astro build → dist/
pnpm preview        # build, then serve dist/ with `wrangler dev`: production headers and 404 (port 8787)
pnpm check          # Biome lint + format (pnpm check:fix writes the fixes)
pnpm typecheck      # astro check
pnpm verify         # check + typecheck + build: the gate before every commit, the same as CI
pnpm ship           # deploy to production, only when the author asks (see below)
```

## CI and deploy

- **CI** (`../.github/workflows/web.yml`) runs `pnpm verify` on every push to main and
  every pull request that touches `web/`. It never deploys, so no Cloudflare credential
  lives in GitHub.
- **Deploy**: `pnpm ship` from the author's machine is the only path. It refuses unless
  `web/` is clean and on main, then runs `pnpm verify`, `wrangler deploy` (the
  logged-in OAuth session, no API token) with the last site commit as the message, and
  the smoke test against https://bismillah.ink. Never run `wrangler deploy` directly,
  and ship only when the author asks.

## Dependencies

- Latest releases, pinned exactly. pnpm holds back releases younger than a day
  (`minimumReleaseAge`). Exclude a fresh version in `pnpm-workspace.yaml` only when we
  need it now, and remove the entry once it has aged.
- TypeScript stays on 6.x: `@astrojs/check` (Volar) does not support TypeScript 7 yet.
- Add a dependency only for a real problem, and say what it is for. `hls.js` (its light
  build, loaded on demand by `site.ts` only where the browser has no HLS of its own)
  streams the film in Firefox and Zen; see Delivery, Video and Range. Its worker stays
  off, because Trusted Types refuse its `blob:` script.

## Skills and tools

- Third-party skills are tracked in `skills-lock.json`. The files are gitignored:
  restore them with `npx skills experimental_install` and update them with
  `npx skills update`. They are the incluud Astro set: `astro-best-practices`,
  `docs-lookup`, `create-component`, `content-collection`, `add-integration`, `migrate`.
- Written here: `see-site`, which looks at the built site in Zen and Chromium.
- `.mcp.json` registers Astro's documentation server (`astro-docs`), which
  `docs-lookup` uses for current API answers.
- Global skills that apply: `frontend-design`, `web-perf`, `wrangler`, `cloudflare`.
- Start Claude Code in `web/` for site work, so `.mcp.json` applies.
