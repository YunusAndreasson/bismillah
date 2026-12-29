# AGENTS.md: the website

The site of **emotional**, the writing app in the repo root ([../AGENTS.md](../AGENTS.md)).
It is built with Astro 7, fully static, and served by Cloudflare as the `bismillah`
Worker's static assets, with one small script for the 404s. Its one address is https://bismillah.ink for now,
and will be https://emotional.ink.

**Status** The app was called bismillah until 2026-12-23 (../docs/decisions/0026-emotional.md), and
the site was remade for the new name, in blue ink. It is shipped to the old address for now (the
author, 2026-12-24), because emotional.ink isn't the author's yet. One commit put the address back,
“web: serve the site from bismillah.ink for now”, and nothing on the site may name emotional.ink as an
address meanwhile, neither for mail nor for the install commands. **To move:** once emotional.ink is on
Cloudflare and takes mail, revert that commit, give `Base.astro` the new address's own Web Analytics
token (it has the old one's), and ship. That moves the Worker and leaves the old address without a site,
so the author redirects bismillah.ink the same day, and keeps it. Until the domain is the author's,
don't push either: the README and ../os/README.md give an install command that runs a script from it.

The page says first what this is, a typewriter one can download, and what it does, each thing by its
name. Only then does it say why anybody writes. In order: the pen and its lake of ink, which turns into a
typewriter that types its own headline, the app’s own page, white, which rises out of that ink and becomes
the first screen of the tour, the tour of six features, six smaller things, what *zuhd* means,
dark mode at a sleeping boy's door, privacy and the closing laptop, the running ink, a quotation,
the stars that are full stops, the film, the book with its two stains, the pen shavings, the charcoal
letter, the tower before dawn, a mother's letter typed at daybreak and signed by hand in her son's shoe,
the morning, in which the night ends and the page turns to white paper for the visitor,
the download with the stick and the app side by side, how to make a stick, the questions, and the name with its dots (GUIDELINES.md, The
page, in order). The film is optional and plays in place. The masthead keeps the download in reach.
While `src/downloads.ts` is empty and `public/stick/current` reads `none`, the page says that neither
is out yet, and omits the commands at build time. Test the published state in a separate build using a
sample version. Never publish an image or deploy the site as part of a design review.

## Read first

| Read | Before |
|---|---|
| [GUIDELINES.md](GUIDELINES.md) | Any design, copy, image, motion or sound work: the idea of ink, the page in order, the palette, type, words, the source of every quotation, pictures, and what the site must never do |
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
- **Every quotation and story has its source** in GUIDELINES.md. Read the passage in Arabic
  before changing a word of one, and don't add one without it.
- The name is “emotional”, always lowercase and with its blue dots in every text (GUIDELINES.md, The
  idea), and the stick is “the ink stick”. The Worker, the packages and the repository are still
  `bismillah`: never rename those (ADR-0026).
- **Static by default.** No adapter, and no request-time code but `src/worker.ts`, which
  answers an address that isn't a file with the 404 page. Anything live runs in the
  browser. Adding `@astrojs/cloudflare` or more to the Worker is a decision: say why first.
- Use Astro first. The client module `src/scripts/site.ts` adds the tour's recordings, the two films
  that play once, image zoom, the film's player and the install
  commands, and keeps the visitor's place when a phone is turned or a window resized (`keep`). Without it
  the tour still goes from screen to screen, each links to its full capture, and the film uses
  native controls.
- **Give every `@keyframes` its own name**, or use the shared `appear`, `fade`, `vanish` and `soak` from
  `Base.astro`. Astro scopes selectors but not keyframes, so of two with
  one name the later wins on the whole page, without a warning. This lists any that clash:
  `grep -rhno "@keyframes [a-z-]*" src | cut -d: -f2 | sort | uniq -d`. Uncover a
  picture with a mask and not with `clip-path`, because Chromium doesn't fetch a lazy picture that is
  clipped away, and a clip can't run to `none`.
- Keep visitor-facing copy in `src/copy.ts`. Preserve the film’s wording, and the
  source text in `src/content/her-page.md`, which the README’s first screen and
  `pnpm os:shots` photograph.
- **A colour has two values, by day and by night**, in one token (`light-dark()` in `Base.astro`). What lies
  on paper is in a `.day`, and the night (`main`) keeps its own. The window and the masthead turn from one to
  the other (`dawn` in `site.ts`, because WebKit doesn't animate `color-scheme`). An animation must not hold a token's colour at its end where that can
  happen: Chromium keeps the colour it had when the animation began.
- Use semantic colour and size tokens from `src/layouts/Base.astro`. What sections share is there too,
  in `@layer shared`, so a component's own rule always wins: the space between sections, `.wrap` (the
  page's width), `.split` (two columns), `.laid` (words on a photograph), `.prose`, `.note`, `.control`
  and `.actions`. Set a custom property that they or a shared component read (`--shape`, `--look`,
  `--measure`, `--room`, `--headline`) before writing a rule again.
  Use native CSS nesting and container queries where they improve clarity.
- **The shapes of window have names.** Each is defined once, on `:root` in `Base.astro`, and asked for with
  `@container style()`, because browsers have no `@custom-media` yet: `--window` (`wide` or `narrow`),
  `--shots` (`dissolve`, or `follow` where nothing may move) and `--tour` (`held`, `row`, or `follow`).
  On paper both follow, so the sheet, the tour and the stills are printed one after the other.
  `(orientation: portrait)` alone is for what follows a photograph made for a tall window. The other widths
  are the tour's, which `site.ts` repeats, and what one component's own text needs.
- **CSS decides the layout and what shows, never the script.** While the
  script held the tour, the page got 2,000 pixels shorter when it arrived, and Firefox lost the place of a
  link to the questions. Nor does `scripting: enabled` say that there is one: it is true for a visitor whose
  blocker stops the script as well.
- **On paper, and in a visitor's own colours** (`print` and `forced-colors: active`) a background isn't
  there. So nothing may be said by one alone: the name's dots, the ink in a line of Arabic, the chosen
  tab and the player's timeline each have a rule for it. On paper the edge of a sheet cuts nothing either.
  A sheet is a tall window, or a wide one when it lies down, but Chromium keeps the photographs that the
  window took. So look at a print both ways, on A4 and on Letter, and in Firefox as well (WebDriver BiDi's
  `browsingContext.print`), which keeps only a block whole and cuts through the text of a grid.
- **What a mouse passes over changes only where there is one:** put `:hover` in `@media (hover: hover)`. A
  finger would leave it that way.
- **What scrolls sideways is `position: relative`.** Otherwise the hidden text of a name inside it isn't held
  by it, and the whole page becomes that wide, but only on a phone. So check phones in a phone's context
  (Playwright's `isMobile`), where `innerWidth` has to equal `clientWidth`, and not in a small window.
- **Scroll animations** take the `animation` shorthand first, then `animation-timeline: var(--timeline)`,
  then the range. Never write `view()` or a name there: the minifier folds a plain one into the
  shorthand, which browsers refuse. A section that names its own timeline sets `--timeline` to it. A timeline
  begins under the masthead (`scroll-padding`), so a section that fills the whole window needs
  `view-timeline-inset: 0px`. Where one thing goes exactly as the next comes, each has two animations that
  begin at the same number (`comes` and `goes` in `Screens.astro`), because Firefox counts the end of a range
  as still in it. Declare an animation always and on something that has a box, and not only in the layout that
  uses it: after `display: none` or `contents` the engines don't start it reliably.
- Let the page scroll naturally. A recording plays once, when the visitor stops at its screen
  or chooses its name, and only from its button with reduced motion. Check keyboard, touch, reduced motion,
  JavaScript on and off, and the app’s capture quality on desktop and phone.
- Prefer retrieval over memory for Astro and Cloudflare APIs, because both move fast
  (the `docs-lookup` skill and the `astro-docs` MCP; `cf docs search`; the global
  `cloudflare` skill).

## Layout

- `src/layouts/Base.astro`: the document shell, the palette and size tokens, the fonts
  and base type, the shared layouts and keyframes, the reduced-motion rule, the link preview, and the Cloudflare
  Web Analytics beacon (installed by hand: the site is set to "JS snippet" in Cloudflare,
  so nothing is injected; its token is public).
- `src/pages/index.astro` holds the masthead and the order of the page.
  `Shot.astro` fills the window with the sheet of paper, always from the same camera, and the
  words stand in its black sky. The scroll of the opening is measured in `svh`, from where the page begins to
  stand still. It is there twice, and both times one picture dissolves into another
  while the page stands still (`from`, CSS only). In `Opening.astro` the pen turns into the typewriter,
  whose hammer falls once for each letter of the headline (`Typed.astro`, `writes`). Then (`.dives`) the camera goes down to the window that is reflected in the ink. The app in
  its light theme (`Sheet.astro`, `data-rises`) lies exactly on that window and grows with it, until it stands
  in the middle of `lake.jpg`, the ink from above. `--x` and `--y` are the window’s place in `ribbon.jpg`, so
  measure them again if that picture changes. While it lasts the masthead has no ground of its own
  (`--opening` in `index.astro`). Where the tour is held, the sheet goes on to the place of its first screen
  (`settle`, with `--wrap`, `--screen` and `--settle` from `Base.astro`) and its light goes out. The tour has
  lain behind it all the time (`--lead` in `Screens.astro`). What the camera makes larger than the window has
  to be clipped (`overflow-x`), or the whole page scrolls sideways, so check that at every place in the page
  and not only at the top. In `Tracks.astro` the typewriter, hours later in the light of a
  lamp, turns to daybreak while the rest of the letter is typed. With reduced motion or in a low window
  nothing dissolves or falls: the pen and the typewriter follow each other, and the sheet and the lamp stay
  away.
  `Morning.astro` is the first picture by day, and stands still in the same way: the night's black fades from
  the blue hour, and that from the white sheet, which all fill the window behind the masthead. The masthead
  fades away meanwhile and comes back on paper (`withdraw` in `index.astro`), and shows itself at once to
  somebody who tabs into it. Everything from there on is in a `.day`. With reduced motion or in a low window
  it is one still, and the night ends over its words.
  `Hers.astro` sets what the mother puts on paper herself, always in blue ink. Her hand: “To my son,” in
  `Tracks.astro`, and the last lines and her name in `Shoe.astro`, which are written as one scrolls. Her
  typewriter: the four lines in `Tracks.astro`. Nothing else is set like that. Each is a picture of the
  line with its text as the description, and is uncovered from the left, the typed ones a letter at a time.
  `Feature.astro` is a feature's name beside the caret's line, over the headline of `Door.astro`,
  `Lid.astro` and `Ink.astro`. `Also.astro` lists the smaller things, `Zuhd.astro` lights one half of its
  quotation at a time, as the mode does, and `Why.astro`, one quotation and no words of ours, turns the
  page from the app to writing.
  The pen and the letter in `Ink.astro` each hold a film of the ink moving over the picture, played once
  (`Once.astro`, `once` in `site.ts`), and so does the sheet, once it has risen. Without scripts, with reduced
  motion or where it is refused, the picture shows how it ends (`before` in `Photograph.astro`).
  `Sky.astro` shows the stars first and then the page they are holes in, one photograph over the
  other. The caret behind the typed headline is `caret` in `site.ts`.
  `Headline.astro` is every headline: a statement, or with `title` a section's plain heading, moved out by
  its first letter's side bearing. In it `Words.astro` sets a line or more for each phrase, with *ink* in
  ink and, when asked, a drop for its full stop (`Dot.astro`). `Kicker.astro` is the narrator, a line in
  italics over a headline, or the heading of a list. `Wordmark.astro` is the name as a drawing, large and with its dots explained in
  `Signature.astro`, and `Name.astro` the name in
  a sentence, which `Line.astro` puts wherever a text says “emotional”. The drawings are in
  `src/ink.ts`, written by `../fonts/tools/build_ink.py`. `Quote.astro` sets a quotation from
  `copy.quotes`, and lets the ink run through its Arabic. `Photograph.astro` writes a picture's
  sizes, all of them AVIF, with a separate photograph for a portrait window. Its `sizes` are written by
  hand, because `sizes="auto"` counts the box and not what a cut picture needs to fill it; only
  `Hers.astro`, which cuts nothing, can use it.
  `Screens.astro` holds the tour, which stands still while the page scrolls through its screens. The scroll
  itself shows them and lights their names, which are links to their places in it (`.steps`; CSS only), and
  `tour` in `site.ts` plays the recordings and makes tabs of the names. It also holds the zoom dialog, which
  grows out of the screen's frame (`gallery`, a view transition); `src/captures.ts` lists its screens,
  each from a wide window and a narrow one for phones, as WebP that loses nothing.
  In a tall or narrow window the screens lie side by
  side in a row one can swipe, under a list of their six names (CSS only). Until its recording plays, a
  screen shows the captured still, in which the feature can be seen. The first one shows how its recording
  begins, because the sheet has just become that page (`begins` in `src/captures.ts`).
  `Line.astro` also marks up keys, filenames, transliteration and links in every running text, and
  keeps a last word from standing alone on its line.
  `Film.astro` holds the player. `Statement.astro` is what nearly every photograph says, under it or laid
  on its dark part: a name or a kicker, the headline, its lines, the book they are from, and in its slot a
  quotation beside them. A section with a photograph sets only how that is cut, where its words stand and
  what the scroll does to it. The photographs in `Lid.astro` and `Tower.astro` change with the scroll too (CSS
  only; with reduced motion every picture on the page is a still). `Download.astro` says what emotional makes of
  a laptop and offers the stick and the app, and `Make.astro` says how to make a stick. `src/downloads.ts`
  lists the app's packages (none yet), `src/stick.ts` says whether a stick is published, and
  `Commands.astro` is rendered only when one is. `404.astro` handles unknown paths.
- `src/assets/screens/`: the app's real screens. `scripts/headless.sh node
  scripts/site-demos.ts` in the parent project records the desktop app, once wide and once
  `narrow`, in windows no wider than the text needs (960 and 480 pixels), so that it is as large here as in
  the app. The demo called `letter` is the sheet, in the light theme; `scripts/screens.sh` copies the stills, here and to the README's pictures
  (`../.github/readme/`), and `scripts/media.sh demos` encodes the recordings. The stick's setup screen comes from `scripts/headless.sh node
  scripts/site-setup.ts`, also in the parent project.
- `src/assets/scenes/` holds the generated photographs and their prompts (PROMPTS.md),
  `src/assets/photographs/` the finished ones. `scripts/photographs.py` matches their black to
  `--page`, fades their edges, evens out their ink and makes the stars, the fallen hammer (`struck`),
  the tower's five frames and the two films of moving ink (`scripts/media.sh ink` encodes them). Run it
  after changing a scene (with the picture's name it writes only that one), or `--page`. The pen, the
  ribbon, the lamp, the two of them struck and the tracks have to lie on each other to the pixel, so
  write all six. So do the morning and its blue hour, once for a wide window and once for a tall one
  (`morning-phone`). The pictures by day are graded to `--page` by day (`by_day`).
  Her hand (`hand.jpg`) and her typing (`typed.jpg`) are scans. They are lifted off their
  paper as transparent PNGs for `Hers.astro` (`hand-*`, `typed-*`) and laid onto the letter in the shoe, and
  the first typed line also onto the sheet in `lamp`, `lamp-struck` and `tracks`. So after changing one,
  write all of those. The letters of the scan are equally wide, and `Tracks.astro` counts on it.
- `public/media/`: the film as HLS and one AV1 file, the loops, the app's recordings, and the captions, in
  versioned folders (`scripts/media.sh`). Encoded from the director project's master;
  committed, so a build needs nothing outside `web/`. The recordings and the two films of ink lie on the
  page, so they say that their colours are a picture's (`page` in `media.sh`). Safari's engine
  showed their black as grey while they said nothing.
- `public/favicon.svg`: the app's icon (a single cursor), copied from `../src-tauri/icons/source.svg`.
  Copy it again when the icon changes.
- `public/install.sh`, `public/install.ps1`: the stick's install commands (macOS and
  Linux; Windows), served as text and run by `curl … | sh` and `irm … | iex`
  (../docs/decisions/0017-published-stick.md). `Make.astro` writes the commands on the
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
  It runs `scripts/fonts.py` with uv to subset the app’s masters in `../fonts/` and kern
  punctuation in Duo’s headlines.
  A new headline that starts with a letter missing from `BEARINGS` in `Headline.astro` needs its
  side bearing there, and the build stops until it has one.
  Commit the WOFF2 files in `src/assets/fonts/`. The attributions and licence
  are in `public/NOTICE.md`. A site build needs only the committed files.
- Run `scripts/media.sh` and `scripts/basmallah.sh` by hand when the film or the
  app's Basmallah changes. Commit their output too.

## Delivery

- `astro build` writes flat files to `dist/` (`build.format: "file"`, `trailingSlash:
  "never"`), so Cloudflare serves `/about` from `about.html` with no redirect.
- `cloudflare.config.ts`: the `bismillah` Worker. Files are answered from `dist/`
  (`wrangler.config.ts`) without running any code. `src/worker.ts` answers an unknown path with
  `404.html`, status 404 and `no-store`. Don't set `notFoundHandling` instead: it gives a missing
  `/_astro/` or `/media/` file the year-long caching in `public/_headers`.
  `bismillah.ink` is a custom domain in `domains`: `cf deploy` makes its DNS record
  and certificate in the account's zone. `workersDev` and `previewUrls` are off, so
  that is the only address: a workers.dev one would be `<name>.<account>.workers.dev`,
  which names the account.
- **Browsers:** current stable Chrome, Edge, Firefox and Safari, including iOS.
  Vite targets `esnext` for JavaScript and CSS. Use the newest feature that all of these
  ship without flags (check MDN's browser-compat-data), with no fallback for older
  releases: scroll timelines, `sibling-index()`, typed `attr()`, `alpha()`, `:open`, `:playing`,
  `:buffering`, invoker commands, view transitions, `ariaNotify()` (`src/dom.d.ts` has what TypeScript
  doesn't know yet). WebKitGTK has Safari's engine: drive it with `WebKitWebDriver` through
  `../scripts/headless.sh`, without the `WEBKIT_DISABLE_DMABUF_RENDERER` that script sets, or every view
  transition crashes it. A few prefixed things stay because a current engine still needs them: the
  slider's parts, `-webkit-text-size-adjust` and `webkitEnterFullscreen` (iPhone) and
  `-webkit-tap-highlight-color`; and hls.js (Firefox).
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
  HLS (Safari and Chrome natively; Firefox through hls.js), and each loop and
  recording has a one-segment HLS before its MP4. The progressive AV1 file under 24 MiB is only the
  last resort, for a browser without H.264: Firefox reads ahead, lets the connection
  idle, Cloudflare drops it about 30 s later, and without `Range` Firefox can't resume,
  so the film stopped half a minute in (found live, 2026-11-03). `media-src` allows
  `blob:` for hls.js's Media Source.
- The site is open to search engines (no `noindex`, since 2026-11-08). If the address
  ever changes, change it together in `cloudflare.config.ts` (`domains`), `astro.config.mjs` (`site`),
  `scripts/ship.sh` (`DOMAIN`), `BASE` and the usage line in `public/install.sh` and
  `public/install.ps1`, the mail address in `src/copy.ts` and `../CODE_OF_CONDUCT.md`, and
  `../os/README.md`, `../README.md` and `../SECURITY.md`.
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
pnpm preview        # build, then serve dist/ in workerd: production headers and 404 (port 8787)
pnpm check          # Biome lint + format (pnpm check:fix writes the fixes)
pnpm typecheck      # astro check
pnpm deadcode       # knip: files, exports and packages that nothing uses (knip.jsonc)
pnpm verify         # check + typecheck + deadcode + build: the gate before every commit, the same as CI
pnpm ship           # deploy to production, only when the author asks (see below)
```

## CI and deploy

- **CI** (`../.github/workflows/web.yml`) runs `pnpm verify` on every push to main and
  every pull request that touches `web/`. It never deploys, so no Cloudflare credential
  lives in GitHub.
- **Deploy**: `pnpm ship` from the author's machine is the only path. It refuses unless
  bismillah.ink is on Cloudflare and takes mail (cf uploads the site before it attaches
  a domain, so a deploy without the zone would end on the old address) and `web/` is clean and
  on main. Then it runs `pnpm verify`, `cf-wrangler build` and `cf deploy --prebuilt` (the logged-in OAuth session, no API
  token) with the last site commit as the message, and the smoke test against
  https://bismillah.ink. Never run `cf deploy` directly,
  and ship only when the author asks.
- **cf and wrangler:** `cf` deploys. `wrangler` stays only for `pnpm preview`, because in an
  Astro project `cf dev` starts `astro dev`, which has no `_headers`, 404 status or flat-file URLs.

## Dependencies

- Latest releases, pinned exactly. pnpm holds back releases younger than a day
  (`minimumReleaseAge`). Exclude a fresh version in `pnpm-workspace.yaml` only when we
  need it now, and remove the entry once it has aged.
- TypeScript stays on 6.x: `@astrojs/check` (Volar) does not support TypeScript 7 yet.
- Add a dependency only for a real problem, and say what it is for. `hls.js` (its light
  build, loaded on demand by `site.ts` only where the browser has no HLS of its own)
  streams the film in Firefox; see Delivery, Video and Range. Its worker stays
  off, because Trusted Types refuse its `blob:` script.

## Skills and tools

- Third-party skills are tracked in `skills-lock.json`. The files are gitignored:
  restore them with `npx skills experimental_install` and update them with
  `npx skills update`. They are the incluud Astro set: `astro-best-practices`,
  `docs-lookup`, `create-component`, `content-collection`, `add-integration`, `migrate`.
- Written here: `see-site`, which looks at the built site in Chromium and Firefox.
- `.mcp.json` registers Astro's documentation server (`astro-docs`), which
  `docs-lookup` uses for current API answers.
- Global skills that apply: `frontend-design`, `web-perf`, `cloudflare`.
- Start Claude Code in `web/` for site work, so `.mcp.json` applies.
