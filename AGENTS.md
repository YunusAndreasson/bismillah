# AGENTS.md

**emotional** (always lowercase) is a free, offline, minimal Markdown editor in the spirit of the original iA Writer, built with Tauri 2, Svelte 5, CodeMirror 6 and a Rust core. It has two features beyond typing (spelling in English and Arabic, grammar suggestions in English), so the quality of its typography, interaction and reliability *is* the product.

**Two names (ADR-0026, 2026-12-23).** The app was called bismillah. Everything a writer reads now says emotional (or “the app”, where the bare word would read as a feeling), and everything the computer uses still says `bismillah`: the command, package, folders, identifiers, window class, labels, theme id, `BISMILLAH_*`, crates and this repository. Never rename those, because settings, recovery copies and sticks are found by them. Only the iPhone app's ID is new: `ink.emotional.app`. The accent is ink blue, and `fonts/tools/build_ink.py` draws the icon and the wordmark.

**Status:** Phase 6 (personal 1.0) was built on 2026-10-19 and waits for the author's acceptance check ([PLAN.md](PLAN.md)): version 1.0.0, the polished local package (`packaging/check.sh`), the guide inside the app (Help › Guide, `F1`), the bāʾ icon, the accessibility audit (`pnpm a11y`), the measured performance budgets (`pnpm perf`), and the 1.0 audit (docs/audits/2026-10-19-personal-1.0.md). Phases 4 and 5 were built the same day and the author moved on; Phases 2 and 3 were accepted on 2026-10-18; Phase 1 was built that day and the author moved on; the earlier phases' manual checks are still listed in PLAN.md. Phase 0's spikes were accepted on 2026-10-18 ([docs/spikes/](docs/spikes/README.md)). Keep this file accurate as commands and layout change. bismillah has no published release yet and is installed only on the author's Linux machine. macOS and iOS development started on the author's Mac on 2026-11-03 (ARCHITECTURE.md §12.3, mobile/PLAN.md). There `pnpm verify` runs the checks natively, bundles the app, and then runs the whole gate again on Linux in a container (`scripts/linux.sh`, Docker Desktop with at least 6 CPUs and 8 GB), so commits can be made from either machine. A signed macOS `.dmg` for other writers is planned but not built (ADR-0024, PLAN.md *macOS release*). The repo is YunusAndreasson/bismillah on GitHub. Its CI (`.github/workflows/verify.yml`) runs the checks of `pnpm verify --fast`; the full `pnpm verify` stays the gate before every commit. `mobile.yml` builds the iPhone app on one of GitHub's Macs and sends it to TestFlight. It runs in a private copy of this repository, and only when it's started by hand (`pnpm mobile:testflight`). The website that promotes the app lives in `web/`, with its own guide ([web/AGENTS.md](web/AGENTS.md)), tools, CI and deploy.

**The phone app** (ADR-0022, ADR-0027) is the same writing page on a phone, which also reads the stick's animated QR codes: [mobile/PLAN.md](mobile/PLAN.md) says what's next, under *Where we are*. Read it first when asked to continue that work.

**Working mode:** build each phase end to end (code, tests, specimen screenshots, docs) and stop at the phase's acceptance check for the author's review. Within a phase, proceed without asking about decisions already recorded in DESIGN.md, ARCHITECTURE.md or an ADR.

## Where things are decided

| Read | Before |
|---|---|
| [DESIGN.md](DESIGN.md) | UI, copy, typography, colour or interaction work |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Files, saving, IPC, linting, settings or security work |
| [PLAN.md](PLAN.md) | Choosing what to build; work outside the current phase waits |
| [docs/decisions/](docs/decisions/) | Changing anything an ADR covers. Supersede it with a new ADR rather than diverging quietly |
| `.claude/rules/*.md` | Editing code in that area: per-language and per-area conventions. Claude Code loads these automatically; other agents should read the matching file |

## The writer's trust

These five rules protect the people who write in bismillah. Each one is a promise made in the README and PRIVACY.md, so breaking one breaks the product.

1. **Keep the app fully offline.** We promise that nothing leaves the writer's machine (ADR-0003). Solve problems with local code and bundled assets; network crates and plugins are banned in `deny.toml` and blocked by a project hook.
2. **Keep document contents out of logs.** Logs may be shared in bug reports. Log only error kinds and, at debug level, paths.
3. **Save exactly what the writer typed.** Writers quote scripture and vocalised Arabic, where one mark changes meaning. Open, paste and save without normalising Unicode, diacritics, punctuation or frontmatter. Spell-lookup normalisation works on a temporary copy with an offset map (ARCHITECTURE.md §7.3). The typing aids (smart punctuation, transliteration mode) are the only transformations: they act at the caret on just-typed characters, and an immediate Backspace undoes them (DESIGN.md §11.3). On a phone its own keyboard may correct a word as it's typed, but never one with a vowel mark of Arabic or a letter of transliteration in it (ADR-0031).
4. **Report save state honestly.** Show "Saved" only after the durable write in ARCHITECTURE.md §5 completes, and keep failures visible until resolved, because a writer who trusts a false "Saved" can lose work.
5. **Validate every path in Rust** against the library root, including `..` and symlinks (ARCHITECTURE.md §6). The frontend asks; Rust decides. This keeps a bug in the UI from touching files the writer never chose.

## Standing decisions

- **The desktop app and the stick are desktop only, never web or mobile** (ADR-0009). The phone app is a separate shell in `mobile/` that shares `src/editor`, the styles, the fonts and the modules of `src/core` that know nothing of the desktop; phone code stays out of `src-tauri` and the rest of `src/` (ADR-0022). Write for the Tauri webviews and use Tauri APIs directly: persistence through Rust, no browser fallbacks or `isTauri()` guards, no responsive mobile layouts or touch handling. Follow desktop conventions (native menu, native dialogs, file opening, window state). Mobile, simulator and browser-automation tooling doesn't apply here; run the real app with `pnpm tauri dev` and test it with `tauri-driver`.
- **No generative AI** (ADR-0004, author's decision 2026-10-18): nothing may write, rewrite or summarise the writer's text or do their thinking. Grammar checking smarter than a spell checker, including small local models, is fine when it only flags and suggests and the writer accepts each change. Apple's own Writing Tools stay in an iPhone's menu, as part of the phone (ADR-0032).
- **Extensibility is declarative themes only.** Loading user JavaScript would give it the app's full authority, so executable plugins wait for an ADR on isolation (ADR-0005).
- **Live preview never renders raw HTML** (it shows as text), so a document can never run script (ADR-0012).
- **No links, file manager or rich copy** (ADR-0015): links never open, and there is no *Show in file manager* or *Copy as rich text*, because the stick has no browser, file manager or other app. Plain copy and paste stay. The phone app alone hands something on: a text that its writer shares, to the app they pick (ADR-0028), and the address of a link that's tapped, to the phone's browser or mail app (ADR-0033).
- **The Basmallah opening is a presentation element**, outside the file, the CodeMirror document, counts and linting (ADR-0008).
- **Arabic and mixed-script text are first-class.** Check every editor or typography change against RTL, vocalised Arabic and mixed lines in `docs/specimen.md`.
- **Add a dependency only for a hard problem**: correctness, accessibility or security work we would otherwise hand-write. Record its job in ARCHITECTURE.md §2.
- **Quiet text uses `text-secondary`**, never opacity, so contrast stays measurable (DESIGN.md §9).

## Open source

The repository is public. The code and docs are GPL-3.0-or-later; [NOTICE.md](NOTICE.md) lists the film, the site's pictures and the author's writing, which aren't.

- **A new dependency's licence has to be compatible with the GPL.** On the Rust side `cargo deny check` enforces it (`deny.toml`); on the JavaScript side, check it yourself. Fonts and other assets need a redistributable licence and a line in NOTICE.md.
- **Dependabot opens grouped pull requests weekly.** `.github/dependabot.yml` says what it holds back and why: TypeScript (typescript-eslint, svelte-check and astro check don't support the native compiler yet) and `@codemirror/view` (pinned by its patch).
- **The `zip` crate's advisories come through harper-core**, which opens archives only for rule packs that the app never loads (`deny.toml`), and through candle-core, which is in `Cargo.lock` but never built. They clear when those move to a fixed zip (9.0.5 or later); bumping zip ourselves can't, since both pin older majors.

## Commands

All of these exist. Real-app commands need `pnpm app:build` first and run headless through `scripts/headless.sh`.

```bash
pnpm install && pnpm tauri dev   # run the app
pnpm check && pnpm lint          # svelte-check + tsc strict; eslint + prettier
pnpm deadcode                    # knip: files, exports and packages that nothing uses (knip.ts)
pnpm test                        # vitest
pnpm test:e2e                    # tauri-driver against the real app
pnpm test:visual                 # screenshot regression in the real app (UPDATE_BASELINES=1 to rewrite)
pnpm app:build                   # debug build with the frontend embedded (needed by the real-app commands)
pnpm app:mac                     # macOS: debug emotional.app in target/debug/bundle/macos (icon, .md associations)
pnpm app:shot                    # specimen screenshots at 640/1280/1920/2560; --open files|commands|settings[:row]|about (see run-app skill)
pnpm test:offline                # e2e suite with no network, under strace
pnpm a11y                        # the accessibility tree (AT-SPI, as Orca reads it) in every screen
pnpm perf                        # §14 budgets, editing/scrolling, Node word-count comparison; release build
pnpm perf -- --parts restore --runs 3  # launch with 50,000 hidden folders and check external edits
packaging/check.sh <package>     # a built package: files, desktop entry, Open with, --version, depends
cargo test --workspace           # includes the checking fixtures (crates/bismillah-lint/tests/)
cargo clippy --workspace --all-targets -- -D warnings && cargo fmt --all --check
cargo deny check                 # banned crates, licences, advisories
pnpm verify                      # all checks incl. build, e2e and visual; the gate before every commit (--fast skips the real-app suites)
pnpm verify --online             # also require fresh Rust advisories + pnpm audit; accepts --fast
scripts/linux.sh [command]       # on a Mac: a command (default pnpm verify) on Linux, in a container; visual diffs in target/linux/visual
pnpm os:fetch && pnpm os:verify  # the bismillah stick (os/PLAN.md): fetch inputs once, then build offline and test in VMs
pnpm os:perf                     # the stick's boot stages, sizes and RAM against os/perf-baseline.json (--sizes, --update)
pnpm os:shots                    # the stick's real screens from a VM (2880×1800 at 2×) into os/out/shots
pnpm os:installer && pnpm os:publish  # bismillah-install for each OS (--native: this machine's), then the downloadable bundle in os/out/publish (ADR-0017)
os/scripts/trace.sh              # re-record the stick's allowlist (os/mkosi/allowlist.txt) from a traced VM run
cd packaging/arch && makepkg -si # build the committed HEAD and install it on this machine
pnpm mobile:host [receive|write] # the phone app's suites on this machine: no Android, no window (mobile/PLAN.md)
pnpm mobile:host shots <dir>     # its screens in both themes, from the same window
pnpm mobile:dev                  # the phone app: debug build, installed and opened on the emulator
pnpm mobile:show                 # the installed phone app, on an emulator with a window
pnpm mobile:build                # release APK, refused if it declares INTERNET
pnpm mobile:shot <dir> [pages]   # its screens in both themes, on the emulator; clears the app's texts there
pnpm mobile:test                 # the same suites on the emulator; clears the app's texts there
pnpm mobile:ios                  # checks the types of the iPhone's Rust on Linux, without Apple's SDK
pnpm mobile:testflight           # the iPhone app, as committed: built on GitHub's Mac and sent to TestFlight; only when the author asks
```

TypeScript's strict compiler options and ESLint's type-aware checks cover the app,
Svelte components, tests and scripts. ESLint warnings fail the gate. Both Rust crates
inherit workspace lints (panic-prone calls, unfinished code, unsafe documentation);
tests may panic, and `bismillah-lint` forbids unsafe code. See ARCHITECTURE.md §13
for the policy and the reason ESLint/Prettier are retained over Biome. Normal
verification can use cached Rust advisories offline; `--online` requires live
registries and fails if they are unavailable. Use `pnpm install --frozen-lockfile`
when setting up a clean environment; Cargo checks and builds enforce its lockfile.

For persistent project-scoped Codex approvals, the author can run
`python3 scripts/setup-codex-rules.py`, then restart Codex. `--check` validates
without installing. Invoke approved pnpm/Cargo commands directly: shell wrappers,
redirections and substitutions can prevent prefix rules from matching.

## Running and seeing the app

Under the harness the app opens the bundled specimen as a *sample* (never saved) and uses private config, data and trash directories. E2e tests open real files with the `open(path)` test hook, make a scratch copy of `tests/fixtures/library` the library with `setLibrary(path)`, answer the next native dialog with `nextDialog(path)` and inject save failures with `fault(kind)` (debug builds only; see `src/core/testHooks.ts`). Visual tests use `setFolderLabels` for stable display-only paths; it never changes Rust’s storage locations. WebDriver reads any script result with an `error` key as its own failure, so probes name such fields differently.

**Never launch the app outside `scripts/headless.sh` for automated work** (`pnpm app:shot`, `pnpm test:e2e` and the spike scripts already use it); a bare launch opens a window on the author's desktop. Use the `run-app` skill: headless runs by default (`xvfb-run`), webview screenshots via `tauri-driver` that you inspect yourself, window-only captures on the live Hyprland session when native behaviour matters, and offline proof runs (`unshare -rn`, `strace`). Never capture the author's full screen. The harness uses `xvfb-run --auto-display`
so Xvfb allocates each display atomically; the older `--auto-servernum` can race
when a screenshot and a test start together.

## Definition of done

The follow-up [exploratory QA audit](docs/audits/2026-10-19-exploratory-qa.md)
records the frontmatter, narrow-window and closed-document command regressions found
while driving the real app. Their reproductions live in `tests/e2e/regressions.e2e.ts`.
The subsequent [UI review](docs/audits/2026-10-19-ui-review.md) adds minimum-window,
long-filename, native-menu and actual keyboard/focus checks in
`tests/e2e/ui-review.e2e.ts`. Pending spelling responses are covered in
`src/core/checking.test.ts`. The [scrolling follow-up](docs/audits/2026-10-20-scrolling.md)
adds a pinned CodeMirror default-metrics correction and four-profile scroll
regressions. The [framework follow-up](docs/audits/2026-10-20-frameworks.md) bounds
checker traversal, maps safe inline-code prose edits, avoids deep library snapshot
proxies and dispatches library queries off the UI thread. The
[resource-use follow-up](docs/audits/2026-10-20-resource-use.md) demand-loads English,
bounds quick-open ranking and skips identical metadata writes while retrying failures.
The document-navigation follow-up adds CodeMirror Find/Replace and line/percentage
navigation, bulk native-menu construction and an isolated reactive settings bridge.
Search regressions are in `src/editor/search.test.ts` and
`tests/e2e/search.e2e.ts`; the accessibility audit also covers both editor panels.
The heuristic UI follow-up adds visible panel exits, explicit toggle states, useful
empty-library actions, search feedback and discoverable help. Its evidence and
complete change list are in [the usability audit](docs/audits/2026-10-20-usability.md).
The Norman-inspired UX follow-up explains immediate Settings changes, limits and
font defaults, keeps invalid navigation correctable, exposes settings-save retry
inside the modal, and acknowledges explicit document saves honestly. Evidence:
[the experience audit](docs/audits/2026-10-20-experience.md).
The [stick QA pass](docs/audits/2026-10-22-stick-qa.md) drove the editor in the
stick's VM by keyboard: pickers that died after the library had focus, focus left in
the tree after quick open, dialogs that scrolled long texts to the top, and frames
shown late on software rendering.
Search (ADR-0018, updated by ADR-0025 for direct status-line access, current and recent files and named creation) is one palette on `Ctrl+K`
for files, commands and settings, narrowed by `Ctrl+P`, `Ctrl+Shift+P` and `Ctrl+,`:
what each scope lists is unit-tested in `src/core/panels.test.ts`, `fuzzy.test.ts`
and `settingEntries.test.ts`, Search in `tests/e2e/panels.e2e.ts` and
`tests/e2e/library.e2e.ts`, and its look in `tests/visual/panels.visual.ts`
([the Search audit](docs/audits/2026-10-29-search.md)). `Shift Shift` (unit-tested in
`src/core/doubleShift.test.ts`) opens Search. Tests must not tap Shift on its own
twice: that opens Search. WebKitGTK sends Shift+Tab as `Unidentified` with code `Tab`.
The daily-polish follow-up tightens opening spacing, balances ordinary Arabic in Latin profiles, refines diagnostic strokes and appliance controls, and keeps panel/save transitions still. Evidence and design review: [the daily-polish audit](docs/audits/2026-10-25-daily-polish.md). Its five real-app regressions are in `tests/e2e/polish.e2e.ts`.
The recovery-failure follow-up reports whether a failed save actually reached
durable recovery and keeps unprotected edits open. Tests cover blocked navigation,
quitting, failed retries and Save elsewhere in
`tests/e2e/recovery-unavailable.e2e.ts`; the protocol and revision tracking are tested
in `src-tauri/src/app.rs` and `src/core/session.test.ts`. Evidence:
[the recovery audit](docs/audits/2026-10-27-recovery-failure.md).
Recovery retention also preserves completed journal files without renaming them;
read-only journal and generation-isolation tests live in `src-tauri/src/recovery.rs`.
Missing-original recovery is covered in `tests/e2e/recovery-missing.e2e.ts` and
`src-tauri/src/app.rs`, including explicit recreation, unavailable folders and
conflicts with reappearing files.
Save elsewhere preserves edits made while its dialog/write/IPC is pending;
additions, deletion to empty text, cancellation, caret, BOM and CRLF are covered in
`tests/e2e/save-as-race.e2e.ts`.
Load theirs also retains edits arriving during its reload; the shared reload loop
is covered in `src/core/reload.test.ts` and the restore result in
`tests/e2e/load-theirs-race.e2e.ts`.
A failed follow-up recovery write retains the live backend ID and local text;
session tests cover the explicit conflict hold, and the real-app reload suite
checks rescue after exceeding the recovery size cap without filling a disk.
Recovery metadata also retains precise write timestamps; same-millisecond restore,
file-age, legacy-entry and pruning regressions live in `src-tauri/src/recovery.rs`.
The formatting bar (ADR-0019) writes only Markdown, checked with the app's own parser
before each mark: `src/editor/format.test.ts`, `src/editor/formatBar.test.ts`,
`tests/e2e/format-bar.e2e.ts` and `tests/visual/format-bar.visual.ts`.
Search's lighter look, measured against Notion (ADR-0020), keeps its description band
only in Settings and marks matches with `matchRanges` and the CSS Custom Highlight API,
never spans: `src/core/fuzzy.test.ts`, `tests/e2e/panels.e2e.ts` and
[the Search polish audit](docs/audits/2026-10-30-search-polish.md).
Typing while opening a different document keeps the original editor and flushes
the late edit to its own file. The disk-full retry is in `tests/e2e/open-race.e2e.ts`.
Recovery offers are matched by token so an unrelated file with the same name
cannot dismiss them (`tests/e2e/recovery-missing.e2e.ts`).
The [checking and idle CPU audit](docs/audits/2026-12-21-checking.md) covers
checker batch progress, viewport underlines, Linux caret repainting and memory.
Use `pnpm perf -- --parts checking,boundary` for sustained edits and long-paragraph idle CPU.

- Tests added or updated, and all suites, clippy, fmt, check and lint pass.
- File-handling changes include a failure-path test (disk full, read-only, conflict, killed process).
- Editor or typography changes are checked against `docs/specimen.md`, including Arabic and mixed lines, **in the real Tauri app**, because each platform's webview renders differently.
- UI changes pass the design review (run the `design-review` skill, or follow DESIGN.md §18): keyboard-only use, and contrast in both themes.
- Changes in `src/editor`, `src/mobile`, `crates/bismillah-text` or `mobile/` also pass `pnpm mobile:host` and `cargo test --locked --manifest-path mobile/src-tauri/Cargo.toml`. The phone runs the desktop's editor, and neither is part of `pnpm verify`.
- Docs updated where behaviour or decisions changed (DESIGN, ARCHITECTURE, PLAN, AGENTS, ADRs).

## Working style

- Make the smallest change that fully solves the problem, within the current phase.
- When a request conflicts with DESIGN.md or an ADR, say so and propose an ADR update.
- For typography or interaction questions, build the specimen case first and look at it in the real webview.
- Commit messages: imperative summary of at most 72 characters, optional scope (`editor: hang list markers in RTL`), and a body explaining *why*.
