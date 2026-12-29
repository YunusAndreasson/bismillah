# emotional — Architecture

*emotional* is what the writer sees; `bismillah` is its name in the code, on disk and on this page (ADR-0026).

This document describes how bismillah is built and the contracts each part must keep. Product and visual decisions live in [DESIGN.md](DESIGN.md). Lasting decisions are recorded as ADRs in [docs/decisions/](docs/decisions/). If code and this document disagree, fix one of them in the same change.

> **Status:** Phase 6 (personal 1.0). The file-safety contract, the recovery journal, settings, the desktop basics, the library (path checks, listing, watcher, file actions), checking (`bismillah-lint`, its thread, the suggestions and the personal dictionary), live preview (with local images), colour themes, `keybindings.toml`, the watched configuration folder, the bundled guide and the local package are real; the performance budgets are measured (§14).

---

## 1. Overview

```
┌──────────────────────── Tauri window (system webview) ────────────────────────┐
│  Svelte 5 UI (Search, Settings, status)             CodeMirror 6 editor       │
│  Bits UI primitives + plain CSS tokens              live preview (Phase 4)    │
│                │                                          │                   │
│                └──────────── core/ (commands, state, bridge) ─────────────┘    │
│                                        │  Tauri IPC (typed commands + events)  │
└────────────────────────────────────────┼──────────────────────────────────────┘
┌────────────────────────────────────────┼──────────────────────────────────────┐
│ Rust (src-tauri)                       ▼                                      │
│  library (path validation) · documents (save contract) · recovery · watch    │
│  settings · themes                    bismillah-lint (Harper + Arabic speller)│
└──────────────────────────────────────────────────────────────────────────────┘
```

**Rust owns** everything that touches the disk or needs real computation: library access and validation, saving, recovery, watching, settings, linting. **The frontend owns** presentation and editing. The frontend never builds file-system paths on its own authority; it asks Rust, and Rust validates.

## 2. Stack and dependency policy

A dependency is added only when it replaces difficult correctness, accessibility or security work. Each one is listed here with its job. Adding a dependency means adding a row (and an ADR if it is architectural).

| Dependency | Job |
|---|---|
| Tauri 2 | Desktop shell, IPC, packaging, system webview |
| Svelte 5 + TypeScript + Vite | Small UI with compile-time reactivity |
| Bits UI | Unstyled, accessible primitives (dialog, popover, menu, listbox, select): focus management and keyboard behaviour we would otherwise hand-write |
| CodeMirror 6 + `@codemirror/lang-markdown` (Lezer) + `@codemirror/search` | Editing, IME, bidi, undo, search, accessibility |
| `harper-core` | English spelling and grammar, offline. Embeds a small chunking model via `burn` (allowed by ADR-0004's AI policy); build without the thesaurus feature. Its `zip` and `burn` dependencies carry advisories that can't apply here (`deny.toml` gives the reason for each ignore; drop them when Harper updates) |
| `spellbook` | Arabic spelling behind the `ArabicSpeller` adapter (ADR-0004; chosen in Phase 0). The Ayaspell dictionary (`dictionaries/ar/`, 7 MB) is compiled into the binary and parsed on the first Arabic word that needs checking |
| `notify` | File watching |
| `flate2`, `sha2`, `crc32fast`, `getrandom` | `bismillah-install` only (ADR-0017): inflating the published image, checking it and its parts, the GPT's CRCs, and each stick's random GUIDs. All were already in the tree |
| `trash` (not on macOS) | Move to the system trash instead of deleting, and restore from it for Undo (freedesktop.org trash on Linux) |
| `objc2-app-kit` (macOS only, already in Tauri's tree) | The close button's dot for unsaved changes (`NSWindow.setDocumentEdited`), which Tauri doesn't offer (`platform.rs`, `show_edited`) |
| `objc2-foundation` (macOS only, already in Tauri's tree) | Move to the Trash with `NSFileManager`, which says where the item went, so Undo can put it back, and asks no permission; the `trash` crate's default goes through Finder by AppleScript, so macOS first asks to let the app control Finder (`platform.rs`) |
| `icu_normalizer`, `icu_properties` (the phone only, already in Tauri's tree) | Unicode's decomposition and its table of marks, so that a search finds words however they're vocalised (`mobile/src-tauri/src/search.rs`) |
| `objc2`, `objc2-core-foundation`, `objc2-foundation`, `objc2-ui-kit`, `block2` (the iPhone only, already in Tauri's tree) | What Tauri doesn't offer on the iPhone: its own list of apps for a text that's shared (ADR-0028, `UIActivityViewController`, `mobile/src-tauri/src/share.rs`), its haptics, its status bar, which goes while somebody writes and says when it's tapped (ADR-0030, ADR-0033, `phone.rs`), and opening a link in the browser or the mail app (ADR-0033, `links.rs`), for which Tauri's plugin would bring a file manager's as well |
| `icu_normalizer` (already in Tauri's tree, through URL handling) | Canonical decomposition for the library's sort order, on a copy of each name (§6) |
| `libc` (Linux only, already in the tree) | `renameat2(RENAME_NOREPLACE)`, so a rename can never replace a file (`platform.rs`) |
| `dirs` / Tauri path API | Platform config, data and cache directories |
| `tauri-plugin-dialog` | Native open-folder and save-as dialogs |
| `serde`, `serde_json`, `thiserror` | IPC payloads, the recovery sidecars and typed errors |
| `toml_edit` | `settings.toml` rewritten without losing the writer's comments, layout or unknown keys (§9) |
| `gtk` (Linux only, already in Tauri's tree) | Focus the native menu bar on `Alt`/`F10`; follow the keyboard layout and its direction; close native dialogs when the stick locks (`platform.rs`) |
| `webkit2gtk` (Linux only, already in Tauri's tree; wry pins the version) | Turn off the webview's sound, media, speech, microphone, WebRTC and WebGL, which wry or WebKit turn on (`platform.rs`, §10) |
| `zeroize` (the stick only, `crates/bismillah-appliance`) | Clears passphrases from memory once the helper or the app has used them (os/PLAN.md, OS-2) |
| `dbus` (the stick's helper only; already in Tauri's tree, through tao) | logind's sleep signal and its delay inhibitor, so the helper can lock the app before the system sleeps (os/PLAN.md, OS-3). D-Bus over the system bus's Unix socket |
| `zxcvbn` (the stick only) | Rates a passphrase at setup, so the stick refuses a guessable one; strength estimation is a hard problem we would otherwise get wrong. The six-word suggestions come from the EFF large word list (CC BY 3.0 US), bundled in the crate |
| `ur` (`crates/bismillah-print`) | Print to Phone's fountain code (ADR-0021): any frame helps, so a camera's misses cost only time. The format is docs/print-format.md |
| `qrcode` (`crates/bismillah-print`) | Reed-Solomon and masking for each frame, with no image or SVG output |
| `minicbor`, `flate2`, `sha2` (`crates/bismillah-print`) | The print's envelope, its compression and the digest behind *Exact* |
| `hpke` (with `getrandom`), `bech32` (`crates/bismillah-print`) | Sealing a print to the phone's key (ADR-0023), a typed key whose checksum catches a slip, and the system's randomness for each seal |

**Development only** (never shipped): WebdriverIO + `tauri-driver` (real-app e2e), `pixelmatch` + `pngjs` (screenshot comparison), Vitest + jsdom (isolated VM contexts reuse the environment per worker), ESLint + Prettier, svelte-check, knip (files, exports and packages that nothing uses; `knip.ts`, and `web/knip.jsonc` for the website). Spike and font tooling run through `uv`: fontTools (font build), `uharfbuzz` (rendering reference, and the pre-shaped Basmallah outlines in `src/editor/basmallahInk.ts`), `python-xlib` (raw X input and clipboard).

The editor's Markdown language is built from `@codemirror/lang-markdown`'s own parser and language data (`src/editor/dialect.ts`), not with its `markdown()`, which would also bundle and load the HTML, CSS and JavaScript grammars at every launch to highlight HTML that bismillah shows as text. Its Enter/Backspace keymap for lists and quotes and its link on pasting an address over a selection are kept as they were.

`@codemirror/view@6.44.5` has a pinned pnpm patch in
`patches/@codemirror__view.patch` (ESM and CommonJS). Its default text-size probe
always uses its existing undecorated measuring line. Sampling a short heading or
code line instead can give unseen prose the heading's padding/font metrics, causing
viewport estimates to oscillate and leaving visible virtual spacers after the
measure retry limit. The patch changes only the default estimate, preserving actual
per-line measurements, typography and virtualization. A second change (2026-12-25)
keeps the place to scroll to within the document that the edit made, where CodeMirror
cuts it to the one before the edit. Without it typewriter scrolling lost the caret when the
text grew past its old end: a long paste stayed out of sight, and after Enter the caret
was a line too low. The scrolling regression (`tests/e2e/scrolling.e2e.ts`) covers all
four bundled profiles and both kinds of growth. A third change, of the same day, is for
phones: a page drawn while nothing on it is selected no longer has its next selection set
a second time, which took Android's handles and menu off the first word that was chosen in
a received text (§12.5). A fourth (2026-12-28) came with 6.44, which leaves the page's
selection alone for a second when a change of it looks like a drag of Android's handles, because
Chrome ends a drag when the page sets the selection. That's right while a finger drags on through
a long text. But Cut, Paste, Bold, a letter or the caret that *Copy* leaves behind within that
second redraw the line as well, the caret went with it, and what was typed next came in at the
wrong place. The wait now ends with the first change that isn't the drag's own
(`src/mobile/keys.test.ts`, `tests/mobile/write.ts`). Re-evaluate this
patch when upgrading CodeMirror, and run `pnpm mobile:test` then, because `pnpm verify` runs
no real Android; do not silently carry it to a new version.


Whether the writer's *Another font* is installed is asked of fontconfig's `fc-list -q` (`platform.rs`), a program that comes with fontconfig, which WebKitGTK needs anyway; the webview can't tell, because WebKitGTK draws an unknown family in a substitute font.

A later launch hands its file to the running app over a socket in the user's private runtime directory (`platform.rs`, std only), rather than `tauri-plugin-single-instance`, whose D-Bus stack (`zbus` 5) is flagged unmaintained. Window size and the last document are remembered by `state.rs` in one small JSON file, rather than `tauri-plugin-window-state`, so everything bismillah stores sits in its own two folders (§9); on Wayland the compositor places windows anyway.

No CSS framework, state-management library, layout library, icon font or component kit. CSS is plain and uses tokens (DESIGN.md §9). No browser test stack: bismillah is desktop-only (ADR-0009), so it is tested in the real app.

## 3. Repository layout

Real since Phase 0 unless marked *(planned)*.

```
bismillah/
├─ AGENTS.md  DESIGN.md  ARCHITECTURE.md  PLAN.md  README.md  CONTRIBUTING.md
├─ PRIVACY.md  SECURITY.md  LICENSE  deny.toml  Cargo.toml (workspace)  package.json
├─ .claude/                  agent config: path-scoped rules/, hooks/, skills/ (design-review, run-app)
├─ index.html                carries the CSP nonce element CodeMirror's styles need (§10)
├─ src-tauri/
│  ├─ src/
│  │  ├─ main.rs, lib.rs      app setup, navigation guard, window events (drop, close), menu commands
│  │  ├─ app.rs               app state and the document, recovery and settings commands (§4)
│  │  ├─ documents.rs         the save contract: atomic write, conflicts (§5)
│  │  ├─ recovery.rs          the recovery journal (§5.7)
│  │  ├─ settings.rs          settings.toml (§9)
│  │  ├─ state.rs             remembered window size and last document
│  │  ├─ platform.rs          all cfg(target_os) code (menu-bar focus, directory fsync, permissions,
│  │  │                       no-replace rename, the system trash)
│  │  ├─ library.rs           the library boundary: path checks, listing, natural order, new folder,
│  │  │                       rename, trash (§6)
│  │  ├─ watch.rs             the debounced file watcher (§5.4)
│  │  ├─ app/library_commands.rs  the library's state and commands (§4)
│  │  ├─ lint.rs              the checker's thread and the personal dictionary file (§7)
│  │  ├─ images.rs            local images for live preview: resolved and checked (§6)
│  │  ├─ themes.rs            colour themes: read, checked, contrast-tested (§8)
│  │  ├─ keybindings.rs       reading keybindings.toml, and its starting file (§9)
│  │  ├─ config.rs            which configuration file changed; folders named from ~ (§9)
│  ├─ themes/                 bismillah's built-in colour themes, in the theme-file format
│  └─ capabilities/           minimal Tauri capability set
├─ crates/bismillah-lint/     spelling and grammar, pure Rust with no Tauri dependency (§7): offsets
│                             (UTF-16 ↔ chars), segment (script runs, Qur'anic trigger,
│                             transliteration), routing (lang:), english (Harper), arabic
│                             (spellbook), personal; fixture suites in tests/
├─ crates/bismillah-text/     a file's bytes as the editor's text and back, and the save errors, for
│                             the desktop and the phone (§5.3)
├─ mobile/                    the phone app's shell (§12.5), a Cargo workspace of its own; mobile/PLAN.md
├─ src/
│  ├─ core/                   command registry, native menu, typed IPC bridge, workspace (open,
│  │                          save, notices, library actions), save session, settings, copy (all
│  │                          interface sentences), appearance, library store, tree (paths),
│  │                          fuzzy matching, Search (what each scope lists), setting entries (every
│  │                          setting as a row), checking (the suggestions and what
│  │                          was ignored), colour themes, shortcuts (the rules of keybindings.toml)
│  │                          and keybindings (the writer's shortcuts now), about (the credits),
│  │                          test hooks (only with BISMILLAH_TEST=1)
│  ├─ editor/                 CodeMirror setup + one extension per concern: dialect (frontmatter),
│  │                          markdownStyling, hangingMarks, bidi, scriptRuns, basmallah, typewriter,
│  │                          zuhd, typingAids (smart punctuation, transliteration mode), paragraphs
│  │                          (Enter as a paragraph break), rest (Escape puts the pen down), lintBlocks
│  │                          (what is prose), linter (when to check), diagnostics, livePreview
│  │                          (what is revealed, the rendered look, the mouse), previewBlocks
│  │                          (folded frontmatter, images, addresses on hover), previewTables
│  │                          (tables as grids, clicks and arrows into them);
│  │                          wordCount
│  ├─ mobile/                 the phone app's screens and state (§12.5); nothing else imports it
│  ├─ ui/                     Svelte components: status line, notices, first screen, Search
│  │                          (files, commands, settings) and a setting's controls, About, name
│  │                          prompt, suggestions
│  └─ styles/                 tokens.css, fonts.css, profiles.css, editor.css
├─ fonts/  source/ (upstream) · build/ (Bismillah Duo/Mono) · tools/ (build + verify scripts,
│                             the icon)
├─ dictionaries/              Arabic dictionary + licence
├─ scripts/                   headless.sh, verify.sh, offline.sh, app-shot.ts, perf.ts (§14),
│                             a11y.ts + a11y_tree.py (the accessibility audit, §13)
├─ packaging/                 arch/PKGBUILD (local install), linux/bismillah.desktop, check.sh
├─ tests/                     e2e/ (incl. spikes/), visual/ (baselines), fixtures/ (bidi, profiles,
│                             quran, library)
├─ spikes/                    webview/: Phase 0's native-input and live-preview test tools, still in use
└─ docs/  decisions/ · spikes/ · specimen.md · guide.md (also Help › Guide) · audits/
```

## 4. IPC surface

All commands are typed on both sides (Rust structs ↔ TS types in `src/core/ipc.ts`). **The frontend never sends an absolute path.** Files come from the command line, a native dialog Rust shows, a drop on the window or a second launch; the frontend refers to the open document by an id. Inside the library it names entries by their path relative to the library root (`/`-separated), and every such path is checked in Rust before anything is touched (§6). The capability file grants the main window only the core event system, the menu, and the window calls it needs (title, close, fullscreen).

| Command | Purpose |
|---|---|
| `startup()` → document, first screen or failure | What to show at launch (DESIGN.md §15) |
| `doc_open_dialog()` / `doc_new_dialog(folder?, suggested?)` → document or `null` | File › Open… and New file… through the native dialogs (New validates the optional Markdown leaf name separately from the library folder and never replaces a file) |
| `doc_open_requested()` / `doc_open_recovered(token)` | Open the file a drop or second launch asked for, or one with recovered text |
| `doc_open_guide()` → document | Help › Guide: the bundled guide as a sample, never saved |
| `doc_resume(replacing, original)` → relative path or `null` | Resume the immediately preceding file once if the writer edited it during a switch (§5.5) |
| `doc_save(id, text, revision, force)` → `revision` or a typed `SaveError` | Save (§5); `force` is "Keep mine" |
| `doc_save_as(id, text)` · `doc_check(id)` · `doc_reload(id, local_text?)` | Save mine as…, the focus check, and reloading (Load theirs keeps the local text in recovery) |
| `recovery_settle(id)` | The writer restored or discarded recovered text |
| `app_info()` → test mode, process id, version, the configuration and data folders as the writer reads them | About and Settings › Files & privacy |
| `settings_get()` / `settings_set(patch)` / `settings_reload()` | Settings (§9) |
| `themes_list()` → every colour theme, each with its tokens per variant and its problems | Settings › Appearance and applying the chosen theme (§8) |
| `keybindings_get()` → the lines of `keybindings.toml` · `keybindings_create(text)` | The writer's shortcuts (§9); the starting file is never written over an existing one |
| `font_installed(family)` → `true`, `false` or `null` (unknown) | *Another font* (DESIGN.md §8.2) |
| `library_get(refresh)` → the listing | Search's files (refresh: on focus, or *Try again*) |
| `library_open_dialog()` → listing or `null` | File › Open folder… |
| `library_open_file(path)` → document, generation, recent | Open a file from the library and refresh recent paths for that generation |
| `library_new_folder(parent, name)` · `library_rename(path, name)` | New folder…, Rename… (never replaces; the open document, recovered text and remembered files follow a rename) |
| `library_trash(path)` → token · `library_untrash(token)` | Move to trash and its Undo (the open document closes if it went too) |
| `lint_check(request)` → one list of diagnostics per block, with the request's revision | Spelling and grammar for some blocks, as the settings say (§7) |
| `lint_suggest(word, lang, doc_lang)` → corrections | Spelling corrections, only when the writer asks (an Arabic search stops after ~300 ms) |
| `lint_add_word(word)` · `lint_refresh()` → changed | *Add to dictionary*; re-reading `dictionary.txt` on focus |
| `test_open(path)`, `test_fault(kind)`, `test_dialog(path)`, `test_library(path)` | Debug builds under the test harness only: stand-ins for the native dialogs and fault injection (§13) |

Images reach the webview through one custom scheme, not a command: `bismillah-image://localhost/<document id>/<destination as written>` (built with `convertFileSrc`). Rust answers with the checked image or an empty 404 (§6).

Events (Rust → UI): `open-requested` (a drop or a second launch), `library-changed` (a new listing, sent whenever it differs from the last), `document-changed` (the watcher found the open file changed or removed on disk), `config-changed` (which of `settings.toml`, `keybindings.toml`, `themes/` and `dictionary.txt` another program changed). A listing carries a generation that changes with the folder; within one folder the frontend keeps track of the open file itself, because a listing sent before a file opened may arrive after it.

## 5. File-safety contract (amanah)

The writer's text is a trust. These rules are requirements, each with a test.

### 5.1 Revisions and serialised writes
- Every edit increments the in-memory document revision.
- Writes to a given file are **serialised**: at most one in flight, and the newest pending content replaces any queued older content. A save carries the revision it represents. The UI shows *Saved* only when the latest revision has been durably written.

### 5.2 Durable atomic write
1. Write to a temporary file in the **same directory**.
2. Copy the original's permissions to the temporary file.
3. `fsync` the temporary file.
4. `rename` it over the target.
5. `fsync` the directory (where the platform supports it).

If any step fails, the original file is untouched, the temporary file is removed, and the typed error is surfaced.

Temporary basenames have bounded length: a stable local path identifier plus process
and counter values, opened with `create_new`. They do not append to the document's
basename, so a legal 255-byte filename can still be saved. Opening a document cleans
up its interrupted-save temporaries, including the earlier basename-based pattern;
other documents' temporaries and malformed names are retained. Tests cover maximum
ASCII and Arabic filename lengths, a rename-stage failure and retry, and cleanup.

### 5.3 Preserving the file
- Text is written back **byte-for-byte as edited**: no Unicode normalisation, no diacritic stripping, no punctuation or whitespace rewriting, no frontmatter rewriting.
- **Line endings** (LF/CRLF) are detected on open and preserved on save. A UTF-8 BOM is preserved if present. `crates/bismillah-text` does this for the desktop and the phone alike.
- **Encoding:** UTF-8 only. A non-UTF-8 file opens read-only with a clear notice; it is never re-encoded silently.

### 5.4 External changes and conflicts
- Before replacing a file, the save checks that its mtime and size still match what was last read or written; if either differs, the bytes are read and their hash compared, so a `touch` alone is not a conflict.
- If they don't:
  - No local edits: reload quietly, keeping the caret and scroll as close as possible. Reading the new version takes a moment; text the writer types meanwhile is kept in recovery and the new version opens with it on offer (*Restore* · *Discard*), so it is never replaced unseen (`src/core/reload.ts`; found by the offline run in Phase 5).
  - Local edits: **do not overwrite**. Show the persistent conflict bar: *Keep mine* (save over) · *Load theirs* (local text goes to recovery first) · *Save mine as…* *Load theirs* uses the same guarded reload loop: the initial local text and any edits arriving while it reloads are kept in recovery before the disk version is shown. Repeated edits and deletion to empty text are included.
- If keeping later edits fails after a reload has already reopened the file, the frontend adopts the last confirmed backend ID while keeping the latest local text visible. It hides older recovery offers and requires an explicit conflict action before writing over the newly read disk version. Autosave, blur, switching and closing cannot discard those unkept edits; Save mine as remains available. A read-only external replacement does not make the local text safe to close.
- Regaining window focus runs the same check, and the watcher (`watch.rs`, `notify`) runs it as soon as another program changes the library: bursts of events are gathered until the folder is quiet for 150 ms, hidden names and our own save temporaries are ignored, and the open file is reported only if it no longer matches what we last read or wrote, so our own saves never are. Only changes count: `notify` also reports files and folders being opened and closed unwritten, and the listing opens every folder, so counting reads made each listing set off the next for as long as a library was open (found in Phase 6: 5 % of a core with 1,000 files, 60 % with this repository as the library). In the library only Markdown files and folders count, so a build writing thousands of other files there costs no listing. No polling: an idle library costs nothing. Links are not followed by the watcher, so changes in a linked folder are found on focus. The save-time check is the authority.
- A file removed while open is reported (*Save it again* · *Save elsewhere…*), never silently recreated.

### 5.5 Autosave and Save now
- Autosave runs about 500ms after typing pauses, when switching documents, on window blur and when quitting.
- `Mod-S` (`file.save`) flushes immediately and confirms visibly. Quitting waits for pending writes; after its timeout it closes only if the latest edits were already confirmed in durable recovery, otherwise the window stays open.
- `Workspace.saveNow` acknowledges an explicit request only after `DocumentSession.save` succeeds and the same session still has state `saved`. Edits/document switches clear passing feedback. Samples and non-UTF-8 files instead receive an explanatory notice. This does not alter the durable-write or recovery protocol.

- Opening or creating a document flushes the current session first. If the writer edits it before the reply, the original editor stays open with its selection and undo history. Rust retains at most one previous file handle, including its save lock, encoding and disk fingerprint. Both document IDs must match to restore it. The editor then flushes the late edits through the normal conflict and recovery checks. A newly created destination stays empty. A second launch during a switch waits for it to finish.
- Save elsewhere captures a snapshot for the native dialog and durable write. If typing continues before its reply, the newer text and selection carry into the destination as unsaved edits; only a subsequent durable write marks them saved. Cancelling leaves those edits in the original document.

### 5.6 Failures
- Disk full, read-only volume, permission denied, file removed or volume unmounted: each has a typed error and a plain message (DESIGN.md §14).
- A failed `doc_save` also reports whether recovery was made durable. The frontend tracks this per revision and invalidates it before any retry can overwrite the mirror. If neither saving nor recovery protected the latest edits, opening or creating another document and closing, powering off or restarting are refused; Save elsewhere remains available. A timeout alone never proves that recovery succeeded.
- The failure state persists until a save succeeds or the writer acts. Text is placed in recovery.

### 5.7 Recovery journal
- Before every save, the text is mirrored to `<app-data>/recovery/<file-id>.<entry-key>.md` plus a small JSON sidecar (original path, revision, timestamp); a clean save removes the mirror, a failed or refused save makes it durable (fsync). A completed recovery copy protects against a failing document save or a conflict. If the recovery write also fails, the failed-save reply says so and the window retains the text (§5.6). Files get `0600` and the folder `0700` permissions where supported.
- Entry keys combine the app session and a mirror generation, so a new session's mirrors never overwrite earlier text. Leaving a document advances the generation in memory: completed text and sidecar files stay together, even if the journal has become read-only. Future mirrors and clean-save cleanup use the new key. *Load theirs* keeps the writer's version as its own entry.
- Opening a pending recovery entry whose original file or folder is missing creates only an in-memory document and offers Restore/Discard. Restore uses normal save protection: a missing file requires explicit recreation or Save elsewhere; a missing folder is never created. Permission and other open errors remain errors, and a reappearing file is a conflict even when empty.
- When a file is opened, the newest earlier entry that is newer than the file and differs from it is offered (*Restore* · *Discard*); other files with entries are mentioned. Opening a document removes only the notice whose token Rust matched by path, even if several files share the same name. *Restore* is one undoable edit, and the entries go only once the restored text is saved.
- Journal metadata keeps a precise write timestamp alongside the millisecond display time when available. Recovery selection, file-age comparison and budget pruning use that precision, so distinct timestamps within one millisecond remain ordered. Older sidecars remain readable; when their millisecond time equals the file time, differing text is offered because the actual ordering is unknown.
- A rename in the library moves the entries of the renamed file, or of every file in a renamed folder, to the new path (`Recovery::moved`). It durably copies the text and updated sidecar before removing the old pair. If either write fails, the original pair remains discoverable under its old path and the failure is logged by kind; recovery migration can be retried without losing the text.
- Bounded: per-file and total size caps, and a maximum age.
- This is the one deliberate exception to "no hidden files". It lives outside the writing folder and is documented in PRIVACY.md.

### 5.8 Destructive actions
- Delete means move to the system trash (`trash` crate; `NSFileManager` on macOS). The session keeps each trashed path and when it went; *Undo* finds the newest trash entry from that path and puts it back, refusing if something new now has its name. macOS has no API to list the Trash, so there Undo puts back what this run moved, from where `NSFileManager` reported it.
- Rename never replaces anything: on Linux the check and the rename are one atomic step (`renameat2` with `RENAME_NOREPLACE`); elsewhere it checks first. A file name without `.md` or `.markdown` gets `.md`.
- Renaming or trashing a link acts on the link, never on what it points to.
- Before the open document is renamed or trashed, the frontend saves it and refuses if its changes still aren't on disk or recovered text for it is still on offer. A trashed open document closes.

## 6. Library boundary

- The library root is chosen by the writer through the native dialog (or the command line, a dropped folder, a second launch), then stored canonicalised. Opening a file outside it makes the file's folder the library (§12.2). A remembered root that has gone missing is shown as unavailable and tried again on focus.
- Every incoming path must be made of plain names: no empty parts, `.`, `..`, absolute paths or NUL. It is then resolved against the root and canonicalised, and rejected if it ends up outside (`Outside`), which catches **symlinks resolving outside the root**. Entries that are renamed or trashed resolve their folder this way and act on the final name itself, so a link is never followed for them. Symlinks inside the root are followed; symlinks pointing outside, and links back up the tree, are listed but marked unavailable. Each check happens just before its operation; a race with another program swapping links at that moment is outside the local, single-user threat model.
- Only folders and `.md`/`.markdown` files are listed. Hidden names (a leading dot: `.git`, our save temporaries) are not, nor are names that aren't UTF-8 (they can't cross the IPC boundary). A listing stops at 20,000 entries or 64 levels and says so.
- **Order:** folders first, then natural order on a sort key: canonical decomposition, combining marks (Latin diacritics, Arabic vocalisation and Qur'anic marks) dropped, ʿ ʾ, apostrophes and tatweel skipped, lower case, numbers compared by value (ASCII and Arabic-Indic digits). Names equal under that key fall back to their exact text. Search folds the same way (`src/core/fuzzy.ts`). Names themselves are never changed.
- New names are checked (`validate_name`): not empty, no `/`, no leading dot (it would hide the entry), no control characters, at most 255 bytes. Spaces, Arabic and every other printable character are kept exactly as typed.
- **Local images shown by live preview** come through the `bismillah-image` scheme (`images.rs`), not Tauri's asset protocol, so they pass the same checks as every other path: the destination as the document writes it (relative to the document, absolute, or a `file:` URL; `%`-escapes decoded) is canonicalised and served only if it is inside the library root and has an image ending (PNG, JPEG, GIF, WebP, AVIF, BMP, SVG), up to 64 MiB. Links out of the library are refused like `..`. Anything refused gets the same empty "not found", so a document can't probe what lies outside the library. Responses carry `Cache-Control: no-store` and a sandboxing CSP. Web addresses never reach Rust: the editor shows a note instead (DESIGN.md §11).

## 7. Spelling and grammar pipeline

Detailed in ADR-0004. The checker is the `bismillah-lint` crate (pure Rust, no Tauri); the app runs it on one long-lived thread (`src-tauri/src/lint.rs`), because Harper's rule group mutates its caches as it works.

### 7.1 Request and response
```text
LintRequest  { revision, lang?, blocks: [{ text, skip: [[from, to]], marks: [[from, to]] }] }
LintResponse { revision, blocks: [[Diagnostic]] }          // one list per block, in order
Diagnostic   { from_utf16, to_utf16, kind: spelling|grammar, lang: en|ar, message, suggestions[], rule_id }
```
- **The editor decides what is prose** (`src/editor/lintBlocks.ts`), from its own syntax tree, so the checker and the editor share one dialect (§11). Paragraphs, headings, task items and table cells are sent, each as its exact text with two kinds of ranges: `skip` for text that stands for words but isn't prose (inline code, URLs, autolinks, HTML, entities, link labels and titles, footnote references) and `marks` for Markdown punctuation (`#`, `**`, `>`, `[`, `](`, `|`, task boxes, hard breaks, the backslash of an escape). Code blocks, frontmatter, HTML blocks and link definitions are never sent, and the Basmallah isn't in the document. `lang` is the frontmatter `lang:`.
- **When** (`src/editor/linter.ts`): a newly opened document is checked from the visible blocks outwards, about 6,000 UTF-16 units per request, so a long document never holds up the first results; afterwards only blocks that changed, about 300 ms after typing pauses. A change to fences, HTML or frontmatter marks everything after it (unchanged blocks come from the cache), and text that stopped being prose loses its results.
- With both checking switches off the editor cancels pending work and clears marks. Re-enabling either checks the current document. A full recheck supersedes any outstanding answer.
- **At most one request is in flight.** What changes meanwhile waits for the next request, so nothing superseded is ever queued in Rust.
- **Offsets crossing the boundary are UTF-16 code units, relative to the block.** Rust converts (UTF-16 ↔ chars) in one tested module, `offsets.rs`, with tests for emoji, combining marks, Arabic diacritics and CRLF.
- **Stale results are discarded:** the editor keeps the edits made while a request was out; a block they touched is dropped (and checked again), and an untouched block's results are moved to where it now is. A diagnostic is mapped through later edits only while its own text is untouched; an edit touching it removes it. A result is never put on text it didn't see.
- **Cache:** results are kept per block (text, ranges, settings, dictionary generation) for the session, so reopening a document or undoing costs nothing.
- A checker panic costs that block's underlines, never the app (`catch_unwind` per block).
- **Size limits:** grammar is checked in blocks up to 20,000 UTF-16 units (about 3,000 words, under half a second) and spelling up to 100,000; a longer block isn't checked. Harper's cost grows faster than the text (8,000 words in one block: 1.1 s; a whole novel pasted as one paragraph: minutes), and only pasted text without blank lines makes paragraphs this long.

### 7.2 Language routing
- Text is segmented into **script runs** (`segment.rs`): Arabic-script runs go to the Arabic speller; the rest of the prose goes to Harper.
- Script alone does not establish language, so a frontmatter `lang:` routes **the runs of its own script**: `lang: fa` (or another Arabic-script language) leaves Arabic-script runs unchecked, `lang: de` leaves Latin runs unchecked, and `lang: en-US`/`en-GB`/`en-CA`/`en-AU`/`en-IN` chooses the English dialect over the setting (`english_dialect`, British by default). An English document still has its Arabic phrases checked. Grammar runs only on English.
- Text in other scripts (Greek, Cyrillic, Hebrew, Devanagari, CJK…) is left unchecked; it is never flagged.
- **Qur'anic text is skipped automatically.** Any Arabic run containing alef wasla (U+0671) or Qur'anic annotation characters (U+0610–U+061A, U+06D6–U+06ED, U+08D3–U+08FF) is not spellchecked, because Uthmani orthography differs from modern spelling. The test is purely on characters, so no text is ever classified by meaning. (`src/editor/scriptRuns.ts` uses the same alef wasla and annotation-mark trigger to set such runs in Amiri Quran.)
- **IJMES transliteration is the writer's own:** a word (with its hyphenated compound, *al-Raḥmān*, *wa-l-ʿilm*) containing ʿ ʾ, a macron or a letter with a dot, line or breve below is never checked as English. ʿ and ʾ split Harper's tokens, and its suggestions for such words are absurd (Fātiḥa → Fatima). Plain Latin names (*Ibn*, *Taymiyya*) are ordinary words: unknown until added to the dictionary. The article of "al-Jawziyya" is never flagged.
- **Harper sees only allowed text** (`english.rs`): its `Mask` parser reads the block minus skipped text, marks, Arabic runs, transliterated words and other scripts, with spans still in block offsets. Grammar suggestions that touch text standing for words (skipped text, an Arabic run, a transliterated word), spaces included, are dropped: "The word أمانة means trust" would otherwise read as a missing "to". A correction whose span contains a Markdown mark is offered without replacements, so applying it can never delete the mark.
- **English spelling** is our own pass over Harper's word tokens, with Harper's own test (in the dictionary, in this dialect, in this case or lower case) plus the personal dictionary. Words in capitals (acronyms), single letters and words with digits are never flagged. Of a possessive only the word is flagged, so *Add to dictionary* adds "Taymiyya", not "Taymiyya’s". Corrections are computed only when the writer asks, from the same dictionary, in the dialect, capitalised like the word.
- **Grammar** is Harper's curated rule set without its opinionated rules: `SpellCheck` (replaced above), `UseTitleCase`, `OxfordComma`, `NoOxfordComma`, `LongSentences`, `BoringWords`, `AvoidCurses`, `CompoundNouns` (open compounds such as "lower case" are standard British usage), and the dash and ellipsis rules that duplicate smart punctuation. Lints of kind Enhancement, Readability or Style ("very good" → "excellent") are advice on style, not grammar, and are dropped. Two lints on one span ("Their is": there / they're) become one diagnostic with both corrections; a grammar hint on exactly a misspelled word ("blockquote" → "block quote") becomes one more correction of the spelling diagnostic.

### 7.3 Arabic analysis
- Lookup normalisation happens on a **temporary analysis copy**. The document is never changed, and a diagnostic keeps the word's own range, so no offset map is needed for whole-word lookups.
- Strip only what the dictionary's rules allow: the `.aff` file's `IGNORE` characters (harakat, tatweel, dagger alif), read from the file.
- **No unconditional alef or hamza normalisation**, which would hide real spelling mistakes. Ayaspell spells hamza strictly, so a bare alef for أ or إ is flagged.
- The `ArabicSpeller` trait is implemented with `spellbook` (Phase 0 benchmark: same verdicts as Hunspell, faster, pure Rust). Words are letters, marks, tatweel and joiners; Arabic punctuation and digits end a word.
- **Common misspellings** that Ayaspell's affix rules accept by accident (حتي، متي، ذالك، الرحمان، قالو…, also after و or ف) are refused, with their correction offered first. Only forms that are no word in any reading are listed; real words such as لدية or مدرسه are left alone.
- Corrections run off the request thread: the quick edit-based search first, the thorough similarity search only if it finds nothing, the whole within ~300 ms; whatever hasn't finished is left out.
- The dictionary is compiled into the binary and parsed (about 0.5 s, 45 MiB) on the first Arabic word that needs checking, never at launch.
- Tests: the Phase 0 benchmark (414 correct words, all accepted; 157 misspellings, the known misses listed; corrections for at least 80%) and a differential test against the system `hunspell` CLI as oracle, where installed.

### 7.4 Personal dictionary
- `<config>/bismillah/dictionary.txt`, one word per line, shared across languages; blank lines and lines starting with `#` are the writer's notes. bismillah only appends to it (atomically, keeping the rest byte for byte) and re-reads it when the window regains focus.
- A lower-case entry also accepts the word capitalised; any entry accepts the word in capitals; an Arabic entry matches with or without vocalisation.
- A failed write shows a notice and changes nothing.
- *Ignore* is per document and per app session, in memory only: the word (spelling) or the rule and text (grammar).

### 7.5 Threads and warm-up
- The checker's thread builds Harper's dictionary and rule group on the first block containing unmasked English prose. Punctuation, numbers and whitespace around masked runs alone do not load English. There is no speculative idle warm-up: empty, disabled and Arabic-only sessions retain no English checker. Once English is used it stays warm for fast subsequent checks and navigation. Memory: about 200 MiB after warm-up (§14), plus 45 MiB once Arabic is checked.
- Corrections are found on a second long-lived thread through a `Suggester` handle that shares the dictionaries. Harper keeps its search automata per thread (1–2 s to build), so that thread is warmed after the first English check, once the dictionary exists, and serves every popover; a fresh thread per request would pay the cost again.

## 8. Extensibility

See ADR-0005.

- **v1 ships declarative themes only.** A theme is a JSON or TOML file in `<config>/bismillah/themes/` that sets **semantic token values** (DESIGN.md §9.2) for light and/or dark.
  - Rust validates it (`themes.rs`): known keys only, colours parsed, contrast checked against the rules. Failures produce a warning and are listed in Settings.
  - No CSS, no selectors, no code.
- **The format** (Phase 5): optional `schema = 1` and `name`, then `[light]` and/or `[dark]` tables of tokens as `#rgb` or `#rrggbb` (opaque, so contrast can be measured):
  ```toml
  schema = 1
  name = "Sepia"
  [light]
  surface-editor = "#f4ecdd"
  text-primary = "#2b2117"
  ```
  JSON has the same shape. The file's name without its ending is the theme's id, which `colour_theme` holds. Files up to 64 KiB, at most 100 listed, hidden names skipped.
- **Checking:** each problem is typed (`Problem` in `themes.rs`, worded by `src/core/copy.ts`): unreadable (with the line where TOML or JSON stopped), too large, another schema, an unknown key, a wrong type, a colour that can't be read, no colours at all, a name another theme has. Unknown keys and bad colours are ignored and the rest applies. Contrast is checked on the theme's colours over bismillah's own (tokens a theme leaves out, aliases following their source), with every pair of DESIGN.md §9.4, and is a warning: the theme still applies. The checks include controls and path matches on highlighted Search rows and selections behind translucent code. Warning and destructive action colours follow the grammar and error tokens respectively, without new theme file keys.
- **Built-in themes** (`src-tauri/themes/*.toml`, compiled in) go through the same code, and a Rust test holds them to no problems at all. bismillah's own colours stay in `tokens.css`; a Rust test keeps its copy of them (for merging and contrast) equal to the stylesheet.
- **Applying** (`src/core/themes.svelte.ts`): the frontend sets the chosen theme's tokens for the variant on screen as custom properties on the root element (CSSOM, for the CSP), and follows the system's light/dark switch under System. `surface-code` is derived in Rust (`text-primary` at the alpha that draws `surface-panel` on the editor) whenever a theme changes one of those. High contrast is a block of `tokens.css` (`data-contrast="high"`); while it is on, no theme tokens are set.
- **Executable plugins are deferred.** No code path loads user-supplied JavaScript until an ADR settles the isolation model. JS imported into the app context runs with the app's full authority, and a wrapper API cannot enforce per-plugin permissions.
- Candidates to evaluate: a sandboxed iframe or Web Worker with a message-based API, and WASM. Arbitrary CodeMirror extensions are incompatible with a restricted API, so a future plugin API is expected to be message-based and narrow (commands, text transforms, export formats).
- Internally, features are still built against a clean command registry and extension points, so a future plugin API has something solid to expose.

## 9. Settings

- `settings.toml` and `keybindings.toml` live in the platform config dir (`$XDG_CONFIG_HOME/bismillah/` on Linux). What the app remembers but isn't a setting (window size, the last document) and the recovery journal live in the data dir (`$XDG_DATA_HOME/bismillah/`).
- The schema is versioned (`schema = 1`) and keys are `snake_case`: `theme`, `colour_theme` (a theme's id, `bismillah` for the app's own), `high_contrast`, `writing_profile` (`custom` for *Another font*), `custom_font` (a family name; no quotes, backslashes, `;`, `{` or `}`, so it can't end the CSS string it is set in), `text_scale`, `measure`, `line_height` (absent = the profile's), `fade_chrome`, `basmallah_opening`, `smart_punctuation`, `typewriter_scrolling`, `always_show_markdown`, `focus_mode`, `focus_granularity`, `focus_dimming` (`quiet` or `faint`), `check_spelling`, `check_grammar`, `english_dialect` (`settings.rs` holds the table with each key's range).
- Comments, layout and unknown keys are preserved when rewriting (`toml_edit`). An invalid value falls back to its default with a notice; an unreadable file is kept as `settings.toml.invalid` while the defaults apply. It never crashes, and a value the UI sends that fails validation is refused whole.
- **The configuration folder is watched** (`watch.rs`, as the library is; `config.rs` sorts what changed): `settings.toml`, `keybindings.toml`, `themes/` and `dictionary.txt` edited in another program apply as soon as they are saved, with no polling. Our own writes are recognised by their modification time and change nothing. Regaining window focus reads them again too, in case the folder couldn't be watched. The folder is created at launch so it can be watched.
- **`keybindings.toml`** (DESIGN.md §13): Rust reads it (`keybindings.rs`), flattening tables into dotted ids, so `"file.save" = …`, `file.save = …` and `[file]` `save = …` name the same command, and hands over each line with its number. The frontend checks the lines against the command registry, which it owns (`src/core/shortcuts.ts`: the notation, which keys a command may take, two commands given one key), and keeps each command's shortcut now (`src/core/keybindings.svelte.ts`), which the editor keymap (a compartment), the native menu (`setAccelerator`), Search, the status line and the window's own handler follow. A file that can't be read leaves every command its own shortcut. bismillah writes the file only on *Create keybindings.toml*, never over an existing one.

## 10. Privacy and the network boundary

See ADR-0003 and PRIVACY.md. Two claims are kept distinct:

- **"bismillah works without a network."** Tested: the full e2e suite runs inside a network namespace with no network (`unshare -rn`).
- **"bismillah contains no networking features."** Supported by:
  - **CSP** (in `tauri.conf.json`): `default-src 'self'`; `connect-src` only Tauri IPC; `img-src 'self' bismillah-image: data:` (plus `http://bismillah-image.localhost`, the scheme's form on Windows); `font-src 'self'`; `script-src 'self'`; `style-src 'self'`; `object-src 'none'`; `frame-src 'none'`; `base-uri 'none'`; `form-action 'none'`. CodeMirror injects its base styles with a `<style>` element; Tauri gives inline style elements in `index.html` a fresh nonce on each load, and `src/editor/setup.ts` passes that nonce to `EditorView.cspNonce`. Style changes go through CSSOM, never `setAttribute("style")`. An e2e test asserts no CSP violations.
  - **Navigation guard:** the main webview refuses all navigation away from the app origin, and new windows are denied. Links in the editor are never followed by the webview.
  - **A typewriter's webview:** before the page runs, Rust turns off WebAudio, HTML media and MediaSource, media capture, encrypted media, WebRTC and WebGL (`platform::configure_main_window`). The editor uses none of them, so the page can't play sound, open a microphone or camera, or hand shaders to the GPU driver, on the desktop as on the stick. An e2e test asserts each one is absent.
  - **Nothing is handed to other apps** (ADR-0015), but on the phone for a text that's shared and a link that's tapped (ADR-0028, ADR-0033, §12.5): elsewhere links never open, and no folder is shown in a file manager. The only programs bismillah runs are local system tools that answer it (`fc-list` for *Another font*; `wlr-randr` on the stick), never with document contents.
  - **No network-capable Tauri plugins** (http, updater, websocket, upload), enforced by `deny.toml` (`cargo deny check bans`) in `pnpm verify` and a project hook. cargo-deny checks the feature set and desktop targets the app is actually built for: Tauri's optional networking features and its Android/iOS-only `reqwest` dependency are not in that tree.
  - **Native feature audit:** each release reviews the Rust dependency tree for socket use. 1.0 (docs/audits/2026-10-19-personal-1.0.md): no HTTP, TLS or DNS crate; `tokio` without `net`, `mio` from `notify` for inotify; the release binary's socket imports serve Unix-domain sockets (the single-instance socket, D-Bus, the display).
  - **Runtime test:** `strace -f -e trace=connect,sendto` over an e2e run shows no non-local connections.

We do **not** claim that the app *cannot* reach the network: a CSP is not an OS sandbox. Distribution channels may add OS-level confinement (e.g. a Flatpak without network permission).

**Logs:** local only, errors and warnings, never document contents, file contents or diagnostics text. Paths may be logged only at debug level, which is off by default.

## 11. Markdown dialect

The editor and its live preview (ADR-0012) use this dialect:
- CommonMark plus the GFM extensions: tables, strikethrough, task lists, autolinks.
- Footnotes: the editor recognises `[^label]` references and `[^label]:` notes from its link syntax (live preview raises a reference only when its note exists).
- **Links follow CommonMark:** a reference or shortcut link is a link only when its label is defined, so `[sic]` stays text in live preview.
- YAML frontmatter delimited by `---` on the first line.
- **Raw HTML is never rendered:** live preview shows it as text. `tests/fixtures/xss.md` is its fixture.
- Remote images are not loaded; they render as a placeholder showing their URL.

## 12. Desktop platform

The desktop app and the stick are desktop only, never web or mobile (ADR-0009). The phone app is a separate shell (§12.5, ADR-0022).

### 12.1 Desktop-only frontend
- The frontend targets the three Tauri webviews and nothing else. It uses `@tauri-apps/api` directly.
- None of the following: `isTauri()` guards, browser fallbacks, `localStorage` persistence (settings live in Rust), service workers, web manifests, responsive or mobile meta tags, touch gestures, or a web build target.
- The Vite build target matches the oldest supported webview engine.
- Unit tests stub IPC with `@tauri-apps/api/mocks` (`mockIPC`) instead of keeping a browser mode alive.

The command context exposes no editor view after the document is closed, even
though the workspace keeps the editor instance to reuse when another document
opens. The application grids constrain their single columns with `minmax(0, 1fr)`,
so enlarged document text cannot increase the page width beyond the desktop window.

### 12.2 Desktop integration
- **Search** (`src/ui/Panel.svelte`, DESIGN.md §6, ADR-0018): one Bits UI dialog over the library's files and folders, the command registry and every setting (`src/core/settingEntries.ts`, rows with their values, steps and choices), or narrowed to one of them. What each scope lists for a query is `src/core/panels.ts`; exact commands and aliases precede incidental file matches. The status line opens each scope directly or through More (ADR-0025). The scope, its query and a row to highlight live in the workspace (`panel`, `panelQuery`, `panelFocus`), so *Show in Settings*, a rename and the test hooks can open it at a row. Focus stays in the search field, a combobox whose highlighted option is its `aria-activedescendant`. Settings change through the settings store; an opened row's controls are `src/ui/SettingControls.svelte`. `Shift Shift` is recognised by a pure state machine (`src/core/doubleShift.ts`) fed from capture-phase key listeners on the window, so it works over the editor without a CodeMirror binding.
- **Native application menu**, generated from the command registry (`src/core/commands.ts` → `src/core/menu.ts`, Tauri's JS menu API) with the same labels, IDs and accelerators as Search and the editor keymap.
  - **macOS window** (`tauri.macos.conf.json`, `capabilities/macos.json`, `src/core/nativeWindow.ts`, DESIGN.md §7): an overlay title bar (`titleBarStyle: "Overlay"`, `hiddenTitle`), with a fixed 28 px `data-tauri-drag-region` strip in the page that the writing area starts below, dropped in fullscreen. `applyColours` ends by setting the window's theme and background to the page's computed colour; Rust sets both from the theme setting before the window shows (`platform::match_page`). The close button's dot follows the save state (`window_edited` → `platform::show_edited`). The View menu's fullscreen item is AppKit's own, and a settled resize tells the workspace when fullscreen changed by any control.
  - On macOS it lives in the global menu bar (`setAsAppMenu`; a window menu isn't supported there) and must include the standard App and Edit menus, because without them `Cmd-C`/`Cmd-V`/`Cmd-Q` do not work in the webview. `menuLayout` adds an App menu (About, Settings, Services, Hide, Quit) and a Window menu. A macOS menu takes its shortcuts before the page sees them, so Undo, Redo and Select all are the system's own there and act on whichever field has focus; CodeMirror answers the native undo and redo. Shortcut labels read Cmd and Option (`shortcutLabel`), and the guide's shortcuts are shown the same way (`platform::guide`).
  - On Linux and Windows the menu bar is hidden by default to keep the window calm, and is revealed with `Alt` (pressed and released alone) or `F10`, which also focus its first menu (`menu_reveal` → `platform.rs`); it hides again when it closes. While hidden, GTK fires no menu accelerators, so the editor keymap handles shortcuts exactly once.
- **The command line:** `bismillah [file | folder]`; `--help` and `--version` answer in the terminal and exit before any window or socket exists.
- **Help › Guide** (`F1`) opens the bundled `docs/guide.md` as a sample that is never saved (`doc_open_guide`); the package installs the same file in `/usr/share/doc/bismillah/`.
- **Opening files:**
  - `bismillah [file.md | folder]` from the command line.
  - "Open with" from the file manager: a `.desktop` entry with `MimeType=text/markdown;text/x-markdown;` on Linux, and file associations in the bundle config elsewhere.
  - Dropping a file onto the window opens it; dropping a folder makes it the library.
  - File › Open… (`Mod-O`) and New file… (`Mod-N`) through the native dialogs, shown by Rust.
  - On macOS, Finder's Open, a double-click and a drop on the Dock icon arrive as `RunEvent::Opened` (`platform::opened_file`): a running app opens the file; one that is starting opens it first, before the last document. `pnpm app:mac` builds `emotional.app` (the binary inside is still `bismillah`), whose `Info.plist` declares `.md` and `.markdown` (`net.daringfireball.markdown`) as Editor documents (`tauri.macos.conf.json`).
  - A second launch hands its arguments to the running instance over `$XDG_RUNTIME_DIR/bismillah.sock` (on macOS, which has no `XDG_RUNTIME_DIR`, in the user's own `$TMPDIR`) and exits; the running app saves, opens the file and focuses its window.
  - Opening a file outside the current library opens its parent folder as the library, so path validation (§6) always has a root.
- `bismillah folder/` (or a second launch with a folder) makes the folder the library; the last document opens only if it belongs to it. *Open folder…* shows the new library in Search, narrowed to files.
- **Windows:** v1 has one main window. Size and maximised state are remembered (`state.rs`; the window starts hidden and is shown at its remembered size). The minimum window size is 480×360. The title shows `filename — emotional`.
- **Native dialogs** for choosing a library folder and for "Save mine as…" (conflicts).
- **Quitting** flushes pending saves first (§5.5), including from the window manager's close and from `Mod-Q`.

#### Document navigation and UI synchronization

`src/editor/search.ts` installs CodeMirror search state and Escape handling; the command registry supplies only bismillah’s chosen search shortcuts. CodeMirror owns Unicode-aware match offsets, explicit undoable replacement, accessible announcements and line navigation panels. These editor-owned panels use semantic interface styles rather than custom dialog machinery. The unused Select all matches control is hidden because the editor has a single caret; Replace all is available. Search normalization never changes the document; full-form replacement is explicit and imprecise partial compatibility-character matches cannot be replaced.

`src/editor/goToLine.ts` adds examples and validation to CodeMirror's existing navigation panel. Capture handlers retain invalid submissions for correction, while CodeMirror still parses valid numeric positions, clamps them, moves the caret and manages closing/focus. No parallel navigation calculation or document transformation is introduced.

The native menu is created from fresh recursive option objects in one `Menu.new` request. One root and four section enumerations retrieve item handles for availability, accelerators and check marks. Settings application snapshots settings and tracks colour-theme changes explicitly, then uses Svelte `untrack` around editor/DOM work. A separate effect tracks menu readiness and the context read by menu synchronization, so document/library changes keep menu availability current without reapplying settings.

The editor’s `focusKeepsScroll` plugin also observes changes to the scroller’s size. When a top panel changes its origin, it compensates the scroll offset before paint if the caret’s previous row still fits in the new viewport; document-start clamping and occluded rows retain normal scrolling. The observer disconnects when the editor is destroyed and does no work while idle.

Search feedback extends CodeMirror's existing panel with a polite status region and an accessible field description. It uses the same `SearchQuery` cursor, stops at the first match, and does not rescan on selection-only transactions. No document edits or parallel search implementation are involved. Search's recovery actions close it before opening a native file dialog, and focus returns where it was.

### 12.3 Platforms
- **For now bismillah is installed only on the author's Linux machine.** It is installed with a local Arch `PKGBUILD` (`makepkg -si`), so it appears in the launcher and opens `.md` files from the file manager. The package holds the binary (fonts, the dictionary and the guide compiled in), the desktop entry (`text/markdown`, `text/x-markdown`; its name, the Wayland app id and `StartupWMClass` are all `bismillah`), the icon from 32 px to scalable, the guide, README and PRIVACY under `/usr/share/doc/bismillah/`, and the licences. `packaging/check.sh` checks a built package: its files, the entry, *Open with* opening a file (launched from the entry under the harness), `--version`, and that every linked library belongs to a declared dependency.
- Public packaging (AppImage, .deb, .rpm, AUR, Flatpak) and Windows (WebView2) builds come later. Until then, portability is protected by discipline (`platform.rs`, Tauri path APIs, `Mod-` shortcuts), not by CI.
- **macOS (WKWebView) development started on the author's Mac on 2026-11-03** (the toolchain is listed in mobile/PLAN.md, *What the Mac has*). `pnpm check`, `pnpm lint`, `pnpm test`, `pnpm app:build`, `cargo test --workspace`, clippy and fmt pass there. The real-app suites (`test:e2e`, `test:visual`, `a11y`, `test:offline`, `app:shot`, `perf`) need Xvfb, `tauri-driver`, AT-SPI or strace, so on the Mac `pnpm verify` runs them on Linux in a container: `scripts/linux.sh` copies the working tree (without what git ignores) into x86_64 Arch Linux under Rosetta (`scripts/linux/Dockerfile`: WebKitGTK and its WebDriver, Xvfb, D-Bus, `xdotool`, Rust 1.99.0, `tauri-driver`, `cargo-deny`) and runs the whole gate there, after the native checks and `pnpm app:mac`. macOS has no WebDriver, so it is checked by hand (§13). Three things had to change for the build:
  - `dbus` is a Linux-only dependency of `bismillah-appliance`, because macOS has no libdbus and the app needs only the crate's library. The stick's helper still builds elsewhere so that the workspace does, but without its sleep watch, and its `peer_uid` trusts no peer there.
  - The `trash` crate isn't built for macOS, where `NSFileManager` moves to the Trash (§5.8), so `trash_error` (`platform.rs`) and its freedesktop-only `FileSystem` variant stay off macOS.
  - The test of stale temporary names canonicalizes its scratch paths, as `open` does: macOS's temp directory, `/var/folders`, is a link into `/private/var`.
  - Driving the app on 2026-11-03 (through the accessibility API) found four more, now fixed: the menu bar was Tauri's default, a second launch started a second app, Move to trash waited for permission to control Finder and Undo couldn't put it back, and shortcuts read Ctrl. Still open: macOS reserves ⌘H for Hide, so *Replace…* (`Mod-h`) has no shortcut there.
- **A macOS release is planned (ADR-0024, PLAN.md):** a signed, notarized, universal `.dmg` from `pnpm release:mac`. Until it exists, `pnpm app:mac` is a debug bundle for the author, and its gaps from the Linux app's promises (the WKWebView lockdown, the macOS folders in PRIVACY.md) are the release's to close.
- **Checks run locally.** `pnpm verify` runs every suite: tests, clippy, fmt, check, lint, `cargo deny`. The repository on GitHub is public. Its workflows repeat `pnpm verify --fast` and the website's checks on every push. The iPhone app is built in a private copy of it (§12.5).
- All platform code lives in `platform.rs`. Paths go through Tauri and `dirs`. Shortcuts use `Mod-`.
- Font rendering and CSS support differ between engines, so typography is checked in the real webviews.
- **Linux specifics:**
  - Screen-reader support goes through WebKitGTK's AT-SPI bridge and is tested with **Orca**.
  - Keyboard layout switching (e.g. English ↔ Arabic via XKB/Hyprland), dead keys and compose sequences are tested in the editor.
  - Some GPU/driver combinations need `WEBKIT_DISABLE_DMABUF_RENDERER=1`; this is documented in the README.

### 12.4 The bismillah stick (appliance mode)

The stick runs this app with `--appliance` under cage, as its only program (os/PLAN.md, ADR-0013). A desktop launch never passes the flag, and nothing below runs there.

- **The gate.** Everything that reads home waits in `appliance::Gate` while the page shows Setup or Unlock; the helper (`crates/bismillah-appliance`, root) opens the encrypted home over `/run/bismillah/helper.sock`, one JSON line each way, and the app then starts in the same process. The app refuses to start unless home is a mount of its own.
- **First reveal.** Appliance setup finishes output scaling, then maps and focuses the fullscreen window with the stick's dark native background. The gate keeps its contents transparent and inert while loading keyboard labels and fonts and waiting two layout frames at the mapped viewport. Its focus action waits for inert to clear, then focuses the intended field; destroying a pending field cancels that focus. It then reveals them in one step, without a transition or timer. Mapping first avoids stale GTK/WebKit resize damage from drawing controls at the initial hidden-window size. Startup failures remain visible. Cage suppresses initial cursor images (`os/mkosi/cage/startup.patch`). Desktop window restoration is unchanged.
- **The lock handshake.** The app keeps one *events* connection to the helper. The helper holds a logind delay inhibitor; before sleep it sends `lock`, and the page shows the lock view over everything (the rest is `inert`, and no command runs) and reports `painted` two frames later. Without that report within 1.5 s the helper switches to an empty VT, so nothing of the document is on screen while the machine sleeps; on resume it stays there until the app paints its lock, or restarts the session, which always opens locked. Closing the lid locks at once, because logind ignores a lid closed soon after a resume. A dropped connection locks too: the app shows the lock itself, and the helper answers only status, verify and power until the passphrase is verified.
- **Power.** Power off, Restart and Suspend save first (with the same timeout as quitting), then ask the helper; systemd unmounts home and closes LUKS on the way down. At 3% battery (read from `/sys/class/power_supply`) the app does the same.
- **Keyboard.** cage reads its layouts only at start, so applying new ones stores them in home's LUKS2 header, leaves the caret's offset in `$XDG_RUNTIME_DIR`, and exits for a session restart. The helper lets the restarted app reopen home once, within a minute, without the passphrase (`resume`).
- **What isn't there.** The registry leaves out Quit, Open…, Open folder… and Fullscreen (`useStickCommands()`). Window size is neither restored nor remembered.
- **Time.** The clock uses the `time_zone` setting through `Intl`. The hardware clock is never written; `clock_keeps_local_time` corrects a host whose clock keeps local time.
- **What the image holds.** Only what the system was seen to open, plus what a VM can't show (os/PLAN.md, OS-4; ADR-0014). The debug image's recorder (`bismillah-trace`, fanotify, built only with the helper crate's `trace` feature) writes every file opened during the VM scenarios to `os/mkosi/allowlist.txt`; `os/mkosi/allowlist-declared.txt` names the rest with reasons (keyboard layouts, fonts, the GPU families' drivers, udev's rules, systemd's early files); `prune.py` keeps those and the libraries they need, and removes everything else. Kernel modules are chosen by hardware class in `mkosi.conf`. The initrd keeps only what its boot runs (`initrd-keep.txt`). A file the app needs but no scenario opens is fixed by a new scenario step and a new trace (`os/scripts/trace.sh`), never by adding the path by hand.

### 12.5 The phone app

`mobile/src-tauri` (crate `bismillah-mobile`) and `src/mobile` are the phone's own shell (ADR-0022, ADR-0027). They share `src/editor`, the styles, the fonts, `bismillah-print` and `bismillah-text`, and import the modules of `src/core` that know nothing of the desktop. Neither `src-tauri` nor the rest of `src/` imports anything of theirs. mobile/PLAN.md holds the milestones, the toolchains and what only a real phone can prove.

- **The writer's own texts** (`writing.rs`) are `writing/<id>.md` in the app's private folder. An ID is twelve hex digits that Rust makes from the clock, and every command checks it, so the page never names a path. `<id>.json` beside a text names the print it's a copy of and the folder it's kept in (ADR-0030), if there's either to say. A print has one copy at most, and Rust looks for it before it makes one. Moving a text writes its note and leaves its file and date alone. A save writes a temporary file, syncs it, renames it over the text and syncs the folder, so a kill leaves the old text or the new one. It uses the line endings and BOM that the text was opened with, as on the desktop (§5.3): the file on the disk can't say any more once its last line break is deleted, and an undo brings that back. A removed text moves to `removed/` with one rename and is deleted after 30 days.
- **Folders** (`folders.rs`, ADR-0033) stand in `folders.json`: the name each was made with, which is the key that a text's note has, and what it's called now, cleaned of slashes and control characters. So a folder is there while nothing is in it, renaming or deleting one is a single write, and there's no moment when that's true for only some of its texts. A deleted one keeps its key while notes still have it, so that *Undo* has its texts in it again. Folders that only notes know of, from the app before this file, are taken in as they're read. A lost file costs the new names, and no text.
- **Received texts** (`store.rs`) stay under their digest and are never written again. *Exact* is worked out from the bytes at each opening.
- **Sharing** (`share.rs`, ADR-0028) saves the words on the page, then copies the text's bytes to `shared/<moment>/<name>.md` in the app's cache and shows the phone's list of apps for that file. Only here do a text's words become part of a path, so `file_name` leaves nothing in them that a path could mean and nothing that turns their direction, and the copy's folder has a hex name like every other. A copy that couldn't be written whole is taken away. Those older than a day go at the start and whenever the contents open.
  - *Android* (`PhonePlugin.kt`): the app that's picked gets a `content://` address and the right to read that file, and `file_paths.xml` lets no other folder be handed out. The page has no permission to call the plugin itself. It waits until it has been drawn without the sheet before it asks for the list, because it isn't drawn any more once the list is over it.
  - *iPhone:* `UIActivityViewController` from Rust, with an item source that hands each app what suits it (ADR-0033). The list says which app was picked before it asks for the text: one that sends messages, by a short list of names, gets the words, *Copy* gets every letter, and all others get the file's address. The page makes the words (`words.ts`) with the editor's own parser, and it makes none for a text over 20,000 characters. The list is offered a file throughout, so it shows the apps it always did, and its heading is made as for a file. `pnpm mobile:ios` type-checks all this on the Linux machine, where the suites read the words from the cache.
- **A link that's tapped** (`links.ts`, `links.rs`, ADR-0033) is found on the page while the pen is down, by the parser and not by how it looks, and the press is taken before it brings the keyboard. Rust lets only `http`, `https` and `mailto` through, whatever the page says, and gives the address to `UIApplication` or to Android's `ACTION_VIEW`. The webview itself still follows nothing (§10).
- **There is no recovery journal.** No other program can change these files, so there are no conflicts to rescue text from. A failed save keeps the page open and says so, the next edit tries again, and so do *Try again*, the way to the contents and coming back to the app.
- **Changing the page** (`src/mobile/phone.svelte.ts`) goes through one gate: the next text is loaded, the words on this page are saved (`DocumentSession`, §5.1), and the page then changes in one synchronous step. A newer change overtakes a slower one, and a failed save stops it. Rust answers calls side by side, so what has to end in the order it was asked for, a text's folder and the phone's clock, is asked for one at a time.
- **The contents and the sheet** (ADR-0030): `rows.ts` makes everything in them from what the app holds, and `contents.ts` says what stands on which shelf and what a search finds, so both are tested without a screen. `pull.ts` lets a finger pull the sheet down, the contents in and a row of theirs aside (`swipe.ts`), by the `touch` events. What's pulled sideways has `touch-action: pan-y`, which leaves that way to us, so the browser never waits for us before it scrolls the page. The contents do have it wait: WebKit takes only the sideways part out of an iPhone's scrolling, and the whole list would go up and down with the finger that swipes a row. The sheet's list scrolls the way the sheet is pulled, so there we take over only when the list is at its top and the finger goes down first. What counts is where the finger lets go, because a busy phone tells of its last stretch only then. `hold.ts` tells a finger that rests on something, by a timer on the iPhone, where no menu is asked for, and by `contextmenu` on Android. `back.ts` gives Android's way back to whatever is open.
- **Search** (`search.rs`, ADR-0030) reads through every text in the contents for each query, off the main thread and without an index. Of a print that came more than once that's the newest, because an older one has no row to be found by. 8 MB took about 50 ms in English on the development machine and up to 700 in Arabic (2026-12-26). Words are compared as the names are (`src/core/fuzzy.ts`), on a copy that's thrown away. When nothing has them, the files are read once more without any long a, which the Qur'an often writes as a small sign and everyday spelling as a letter, so a verse is found however it's typed. The removed texts are looked through apart, so that one of those doesn't count as having them. The answer is the line that has the phrase, or else most of the words, and where they are, counted in UTF-16 units, as the page counts. What's marked there (`src/mobile/found.ts`) is whole words, because a letter in Arabic is drawn by the ones beside it. The page asks one question at a time, and after three seconds it goes by the names alone.
- **What the phone does for the page** (`phone.rs`, ADR-0030): it answers a finger, and it puts its clock away while somebody writes. On Android `PhonePlugin.kt` does both, with the view's own haptics, which need no permission and follow the owner's setting. On the iPhone it's UIKit's feedback generators, and the setter that tao gives its view controller for the status bar. Nothing waits for either, and neither can fail in a way that's worth a word.
- **A tap on the iPhone's clock** (`phone.rs`, `clock.ts`, ADR-0033). iOS asks a scroll view to go to its top, if there's exactly one that may. The page scrolls within the web view, and WebKit takes its inner scroll views out of that. So the web view's own is taken out as well, and an empty one lies behind it, whose delegate says no and tells the page. The page then goes to one screen from the top and glides the rest by itself, step by step, because the browser's own gliding stops when CodeMirror puts the page right for a line that's taller than it guessed.
- **An app out of sight can be ended without a word,** so the words and the place in them are written when the keyboard goes and when the page is hidden (`place.rs`).
- **The keyboard** (`src/mobile/keyboard.ts`): Android makes the window smaller (`MainActivity.kt`), while iOS lays the keyboard over the page and moves the visual viewport. The page is sized to what is left in both. A keyboard counts as put away when it's been gone for a second, because it also goes for a moment when the writer switches to another keyboard app. For somebody who has just come back from another app it's three seconds, because a slow phone took 1.3 to bring the keyboard back. While text is chosen it doesn't count at all.
- **Taps** (`src/mobile/touch.ts`): the browser puts a finger's caret down and CodeMirror hears of it a moment later. Showing the tapped block's Markdown in between would put the caret back where it was, so the tap is read as the finger lifts. For a tap below the text the browser takes the last line, at the place above the finger, and the page takes the end, as CodeMirror does on the desktop.
- **Chosen text and Android's menu** (`src/mobile/touch.ts`). Android shows its handles and its menu only for a selection that no script has set, and takes them away when the chosen text is drawn again.
  - *The page stays as it's drawn* while text is chosen: no Markdown is shown or hidden, and Zuhd lights nothing else (`stillWhileChoosing` in `src/editor/rest.ts`, which the desktop doesn't use).
  - *Copy, Cut and Paste:* as the menu closes, Chrome moves the caret to the end of what was chosen, and with an EditContext it counts that place in the keyboard's text and looks for it on the page, which holds the Basmallah and lacks hidden Markdown. The caret came out near the start of the text, or in the Basmallah, where the keyboard went away. The EditContext is therefore set aside until the menu has closed.
  - *Select all* gives up when the page begins or ends with something that can't be edited, so the Basmallah and drawn tables can't be selected (`mobile.css`), and the editor adds what the browser left out. In a text too long to be on the page at once that's a script's selection, and the menu comes back with a tap on it.
- **What a phone's keyboard needs of the editor** (`src/mobile/keys.ts`). From WebView 126 on, CodeMirror takes the keyboard's letters through Chrome's EditContext, and below that from the page.
  - *Enter and Backspace* act at once with an EditContext, as on the desktop. CodeMirror holds them back for a frame on Android, because keyboards used to change the page around them. With an EditContext only the editor does, and holding them back does harm: a letter that came within the frame made it forget Enter, and Chrome took a letter with all its marks. Below 126 an Enter that comes within the same frame as letters, or as the word that the keyboard corrects at it, stays a plain line break, because there the page can't tell it from one in a text that the keyboard puts in from its clipboard.
  - *A dash* takes the place of its hyphens one frame after the last of them. The caret has the same number after `--` has become `–` as before the second hyphen, and Android tells a keyboard only of a number that changes, so the keyboard would look for everything after that one place too far.
  - *Corrections* (`corrections.ts`, ADR-0031). The page asks for them with `autocorrect`, and CodeMirror hands over what each one changes, cut down to the letters that differ. Whatever changes more than a key does at the caret is the keyboard's. If the word it's in has a vowel mark of Arabic or a letter of transliteration, only what follows the word is let in, the space or the full stop. Google's keyboard takes a word away and then puts the other one there, so what was taken in the last tenth of a second counts as well. Below 126 the page is read a frame after a word is done, and on a busy phone the space and the next letter have come by then: they're told from the word by what the keyboard said it put there first. A word with an apostrophe in it gets the curly one, as typing gives it (`typingAids.ts`). The underlines and quotes that iOS would add stay off with `spellcheck`.
  - *Two spaces* stay the full stop that the keyboard made of them. CodeMirror would undo it if autocorrection were off.
  - *Bold and italic* (`marks.ts`, ADR-0033) can't be written before there's a word, because `****` is a rule. So the words are drawn in their style while they're typed, and the marks go around them as a step of its own once they end. Until then the keyboard corrects them like any others, and a word that it holds open is waited for. What the row over it can do else is the desktop's (`src/editor/format.ts`).
  - *Marks that an edit leaves unreadable,* as in `**two **` or with a new line between them, stay with their words in the same way: the words keep their style, and get their marks anew once the caret or the pen goes elsewhere. Undoing the edit undoes that with it. Whoever deletes a mark or types one deals with them alone. Backspace steps over marks that the row wrote, or that came into sight only with the tap, and takes the letter before them.
  - *Return and Backspace:* the phone sets `gapCloses` in `src/editor/paragraphs.ts`, which the desktop doesn't. With it Return on an empty item ends the list with a gap, because Markdown takes a line right below an item for more of it, and in a list within a list it ends that one first.
  - *The letters of transliteration* (`letters.ts`, `Letters.svelte`) aren't the keyboard's, and are put in at the caret. A press on them is refused before it's a tap, or it would take the keyboard away. So is one on the row of formats, the line over the page and the app's own line, wherever in them it lands (`leaveKeyboard` in `keyboard.ts`): one that misses *Done* does nothing, and so does a format that can't be used where the pen is.
  - *A word that the keyboard holds open* ends before either row changes the page, and before the pen goes down (`endWord` in `keys.ts`). Many keyboards put the whole word in again with each letter. With an EditContext Android doesn't tell them that the page has changed it or moved it, so theirs would go over that. Setting the EditContext aside and putting it back ends the word, and the keyboard begins a new one. Below 126 Chrome does so by itself when the page changes.
- **What stands still while one types** (ADR-0031). A row's height comes from its line, by the direction it reads in, and not from the words in it (`mobile.css`).
  - *The caret* is drawn by CodeMirror as tall as the font beside it, and Amiri's is nearly twice as tall as Duo's. `caret.ts` works out the baseline from the font there and gives it the height of the line's own letters. Typewriter scrolling went by the caret's top, so it's done from there too (`EditorView.scrollHandler`). `heldAt` says where to: the line that was tapped stays, and new ones go down to the desktop's place (ADR-0033).
  - *The blank line between two paragraphs* is lower than others (`gaps.ts`), but for the ones where the next words go after Enter.
  - *The other fonts* are loaded once the page is there, as on the desktop, because the first word in italics or of the Qur'an would wait for its own and then move the line.
- **The size of type** (`size.ts`) is the phone's, and `mobile.css` says how much the page and what stands around it grow with it. On the iPhone a letter in the phone's own style is measured. Android's WebView would enlarge every letter alike, and none of the lengths that belong to them, so `MainActivity.kt` turns that off and hands the size over as the one a page begins with.
- **The start** (`MainActivity.kt`, `res/values*`): the window has the page's colour from the first frame, and the WebView is transparent until the page is drawn, so there's no white or black in between. The page and Android's bars around it each follow the phone's light and dark by themselves, so nothing passes between them. When the phone turns, the activity sets its bars and the window's colour again.
- **The iPhone's build** (`.github/workflows/mobile.yml`) runs on one of GitHub's Macs, in a private copy of this repository that `mobile/testflight.sh` fills with the last commit. `mobile/refuse-network.sh` stops one whose finished app imports a socket, a name lookup or one of Apple's own ways to load an address, or holds an HTTP or TLS crate, because iOS can't refuse an app the network as Android does (§10). `tauri.ios.conf.json` has the iPhone's own ID and name (ADR-0026).

## 13. Testing strategy

### Code-quality gate

`pnpm verify` is the local gate (CI runs its checks without the real-app suites, `.github/workflows/verify.yml`; `web.yml` checks the website in `web/`). It fails on
TypeScript/Svelte diagnostics, formatting differences, ESLint warnings, files, exports
or packages that nothing uses (knip), failing unit tests, Rust formatting differences,
Clippy warnings, cargo-deny policy violations, build failures, and real-app e2e or visual regressions. `--fast` skips only the
real-app build and suites. Unknown arguments fail rather than silently skipping
checks. Cargo checks, tests and the app build use `--locked`.

TypeScript uses `strict`, checked indexed access, exact optional properties,
explicit override checking, checked returns, switch fallthrough and side-effect
imports, and rejects unreachable code and unused locals, parameters and labels. `svelte-check` checks the
app, Svelte components, tests, scripts and Vite config with warnings fatal. ESLint
adds the strict syntax rules and recommended type-aware rules using TypeScript's
project service, including unhandled promises, misused promises and unsafe `any`
flows. The Svelte parser and its `prefer-const` rule preserve reactive bindings;
Prettier owns formatting. Generated output and historical spikes are excluded.
No type-aware rules are disabled for application or test code.

Both Rust crates inherit the workspace lint policy: ignored must-use results and
unsafe operations inside unsafe functions are errors; Clippy flags `unwrap`,
`expect`, strings sliced by byte, undocumented unsafe blocks, debug macros and
unfinished implementations.
Assertions may panic in tests, including their setup helpers. The two diagnostic
examples return errors. The pure checking crate forbids unsafe code; native FFI
stays in `platform.rs` with safety comments. The machine's packaged Rust supplies
Clippy and rustfmt; the manifest's Rust 1.94 minimum is not a claim that the gate
tests older compilers.

For a connected supply-chain check, run `pnpm verify --online` (also accepts
`--fast`): cargo-deny must refresh successfully and `pnpm audit` must pass for all
dependencies, including development tools. Registry failures fail this mode.
Normal verification retains the cached Rust-advisory fallback for offline work;
it does not claim a fresh npm audit. New environments should first install with
`pnpm install --frozen-lockfile`.

Biome was considered on 2026-10-19. Its complete Svelte support remains experimental
([configuration](https://biomejs.dev/reference/configuration/)); retaining the
official Svelte ESLint plugin and Prettier avoids losing framework-specific checks
or adding a second formatter. Typed linting follows the
[typescript-eslint project-service guidance](https://typescript-eslint.io/troubleshooting/typed-linting/)
and the [Svelte plugin setup](https://sveltejs.github.io/eslint-plugin-svelte/user-guide/).

### Test layers

| Layer | Tool | Covers |
|---|---|---|
| Rust unit | `cargo test --workspace` | Save contract (fault injection: disk full, read-only, rename failure), path validation (traversal, symlinks), line endings/BOM round-trip, UTF-16 offset conversion, the personal dictionary file (failed writes included) |
| Checking fixtures | `cargo test -p bismillah-lint` | One block per line with the expected marks (`crates/bismillah-lint/tests/fixtures/`): English, Arabic with and without diacritics, mixed text, masked regions, routing; the Arabic benchmark and the hunspell oracle |
| Frontend unit | Vitest | Decoration ranges and classes, keymap, command registry, what is sent to the checker, stale-lint discarding, Basmallah deduplication |
| Real app e2e | `tauri-driver` (WebDriver) on Linux and Windows | Open/edit/save/reload, conflicts, recovery after a killed process, file opening (CLI, drag-drop, second instance), settings, keyboard-only flows, the guide (`guide.e2e.ts`), offline run |
| Visual | Screenshots via `tauri-driver` in the real app: WebKitGTK on Linux now, WebView2 on Windows later; macOS (no WebDriver support) checked by hand before releases | The specimen rendered (live preview) and with all Markdown shown, whose baselines are Phase 1's own; `pnpm app:shot` covers the four widths, both themes and zoom for review |
| Themes and settings | `tests/e2e/settings.e2e.ts`, `tests/visual/settings.visual.ts`, `themes.rs` and `keybindings.rs` unit tests, `src/core/shortcuts.test.ts` | Built-in and file themes applied per variant, problems listed, live reload of a theme file and of `keybindings.toml`, high contrast over any theme, shortcuts that work and stop working in the real editor, the starting file, Settings by keyboard, *Another font*, About |
| Live preview | `tests/e2e/spikes/live-preview.e2e.ts`, `tests/e2e/live-preview.e2e.ts`, `spikes/webview/composition.ts` | Clicks, selection, keyboard motion and typewriter scrolling on RTL and mixed lines while blocks reveal; the fold, images (with links out of the library), hover addresses, `Mod-R`; the XSS fixture inert in the editor; Ctrl+click on a link only places the caret |
| Contrast | Unit test over the token table (`tokens.test.ts`), and `themes.rs` for built-in themes | Every semantic pair (DESIGN.md §9.4), high contrast at 7:1, Zuhd mode's faint text |
| Arabic rendering | `pnpm test:visual` (`tests/visual/arabic-rendering.visual.ts`) | Ink of every vocalised fixture word against a HarfBuzz reference, per bundled Arabic font; fails when a word gets worse, notes when WebKitGTK improves (ADR-0011) |
| Accessibility | `pnpm a11y` (`scripts/a11y.ts`, `a11y_tree.py`) | The tree Orca reads over AT-SPI, from a private accessibility bus inside the harness, in every screen and state: named controls and dialogs, Search named by its scope and its options, an opened setting's radio buttons, a failure as an alert, the first screen |
| Performance | `pnpm perf` (`scripts/perf.ts`) | §14's budgets in the release build: launch to an editable caret, typing in a 1 MB document, synchronous edits, scrolling, idle CPU, memory; a separate Node comparison of word counting |
| Package | `packaging/check.sh <package>` | §12.3 |
| Phone app | `cargo test --manifest-path mobile/src-tauri/Cargo.toml`, `pnpm mobile:host`, and `pnpm mobile:test` on the emulator | Storage with failing disks; then prints and writing in the debug app, with the files on its disk compared byte for byte from outside it, kills and restarts included. `mobile:host` runs the app in WebKitGTK in a window as large as a phone's and needs no Android tools. The emulator adds the system bars, touch, and words composed as Android's keyboards do |
| Supply chain | `cargo deny check`, `pnpm audit` | Banned crates, licences, advisories |

All real-app runs go through `scripts/headless.sh` (private Xvfb, D-Bus, runtime, config and data directories), so they never touch the author's desktop, settings, recovery journal or trash (the freedesktop trash lives under the private data directory); the test harness refuses to start outside it. Rust unit tests use a stand-in trash in their scratch folder, never the system's; the one macOS test of the real Trash is ignored unless run by hand (`cargo test -- --ignored`), and leaves the Trash as it was. The library suite (`tests/e2e/library.e2e.ts`) works on a scratch copy of `tests/fixtures/library` and drives every library action from the keyboard, including attempts to leave the library through the IPC commands directly. File-safety e2e tests open real files with `test_open` and inject failures with `test_fault` (disk full, rename failure), both compiled into debug builds only and refused outside the harness. Native input that WebDriver can't produce (menus, accelerators, dead keys, layout switching, the clipboard) is driven with real X events (`xdotool`, raw XTEST via `spikes/webview/xtest.py`).

The test-mode-only `setFolderLabels` frontend hook supplies deterministic display metadata for visual fixtures. Random temporary folder names can wrap differently and alter fractional scroll positions; this hook does not change Rust’s actual storage locations or folder-opening authority.

Round-trip acceptance checks that must always pass:
- Vocalised Arabic, mixed-script text and CRLF files save unchanged.
- A failed write leaves recoverable text.
- A stale lint result never changes a newer document.

## 14. Performance budgets

[Checking, editing and idle CPU](docs/audits/2026-12-21-checking.md) covers
the long-paragraph retry loop and per-edit diagnostic work. Each response
updates the range set once. F7 uses the complete set while the view draws only
marks overlapping its viewport. `pnpm perf -- --parts checking,boundary` measures
editing after checking settles and idle CPU with a paragraph over the batch limit.
On glibc Linux, after English suggestion warm-up, the worker calls `malloc_trim(0)`
once to return unused heap pages. The live dictionaries and automata stay loaded.
On Linux, desktop and stick both set GTK’s longest native blink cycle within
the app. This prevents a transparent native caret from repainting the focused
editor after its own visible caret rests. Field carets stay steady.

[Opening Search, scrolling and opening files](docs/audits/2026-12-19-navigation.md)
covers the shared palette's row setup, bounded line-direction reuse, Markdown
marker checks and UTF-8 decoding. Opening a listed file returns Rust's filtered
recent paths with the document. The frontend keeps the tree when the library
generation matches and fetches a full listing on mismatch. The watcher still
reports tree changes. File opens set the accessible name in the new editor state.
The navigation benchmark launches a scratch folder and times the four Search
scopes and file switches with the production open command.

The [resource-use follow-up](docs/audits/2026-10-20-resource-use.md) removes
speculative English loading from sessions that do not need it and skips identical
remembered-state writes (retrying failures, including a return to an old value).
Search caches Unicode-folded file keys weakly by candidate, checking the original
name/path for changes, and retains only its best 50 matches instead of sorting every
match. Empty searches reuse the first eight recent files for the same immutable file list
and history, allowing Everything to omit the active document. Folder names are
listed once per tree, and queries inside a folder traverse only its subtree after
resolving the path. Weak keys let replaced library snapshots expire.
Everything counts all matches before trimming each group and discards scattered
matches if any candidate contains every query word intact, and so does the phone's
menu. That one also caches folded labels weakly and checks the original label on every
lookup. `pnpm perf -- --parts resources,navigation` measures demand-loading and a 10,000-file quick-open workload;
launch output also records frontend milestones to distinguish UI work from native
GTK/WebKit startup. Deferring closed dialog roots was evaluated and rejected: its
small startup saving did not justify a Settings screenshot regression. Full
measurements and limits are in the audit.

The follow-up [hot-path audit](docs/audits/2026-10-19-hot-paths.md) records the
author-requested editing and scrolling investigation. Table previews compare the
revealed block's mapped boundaries when typing, so changing its length moves existing
grids instead of rebuilding them. After the 300 ms pause, word counting reads
frontmatter with the dialect's `frontmatterEnd` rule and reuses totals for unchanged
CodeMirror text subtrees through weak keys. Only changed branches need segmentation.
Newlines are word boundaries. A possible multiline link title requires stripping
URLs on a copy of the full text before counting by line. Unclosed metadata remains
excluded. `node scripts/perf.ts --parts wordcount` checks the incremental total
against a full recount on each edit without launching the app. See the
[stress measurements](docs/audits/2026-12-19-stress.md).

Typing aids check for a possible pattern before consulting the syntax tree or
scanning the line. The Arabic quote rule needs only the last 200 code points.
Code spans and link targets can begin anywhere on the line, so their scanner
still sees the full prefix when a marker is present. See the
[typing and Search comparison](docs/audits/2026-12-19-typing-search.md).

The scrolling follow-up also stops direction detection at the first strong prose
letter, walking the text lazily and skipping parsed code/URLs/Markdown syntax.
Long paragraphs no longer require a full syntax scan for each visible line. Block
line styling clips traversal to visible lines even inside a book-length code block
or quote. Neither change alters direction rules, decoration classes or source text.

The [framework-guided follow-up](docs/audits/2026-10-20-frameworks.md) also maps
previews during ordinary prose edits beside unchanged inline code. The edit must
leave delimiters, escapes and the enclosing block's mapped boundaries intact;
syntax-sensitive edits still rebuild. Paragraph-end lookups check both sides of
the syntax boundary. Checker batching uses a cursor to stop the whole tree walk
at its UTF-16 budget, including the same whole blocks and inclusive range edges.
Library snapshots use Svelte's `$state.raw` because Rust replaces them as a whole. `library_get` uses Tauri async command
dispatch so waiting for the first listing and refreshing it stay off GTK's main thread.
Its payload and locking/path-validation behavior are unchanged.

Frontmatter edits bypass the preview fast path: changing a delimiter, even after
trailing spaces, can reclassify every following block.

`pnpm perf -- --parts editing,scrolling` measures synchronous transactions and frame
intervals during a scripted scroll of the 1 MB book in the real webview.
`--parts wordcount` compares the original and cached counters in Node's Intl engine;
those CPU timings are separate from WebKit measurements. `--out <path>` saves samples.
Use the default release binary for budget claims; `--binary target/debug/bismillah`
is useful for controlled before/after experiments.

On desktop launch the remembered library worker publishes its validated root and
bounded listing before registering the recursive filesystem watcher. The editor
waits for that snapshot, which it reads through `library_get`. The worker then
finishes registration in the background. If the library generation still matches,
it attaches the watcher and reconciles the listing and the open document once to
cover changes during registration. Explicit folder changes still register their
watcher synchronously. See the [startup measurements](docs/audits/2026-12-21-startup.md)
and `pnpm perf -- --parts restore --runs 3`.

- Launch to an editable caret: under 400ms on a mid-range Linux laptop. **Measured for 1.0** (`pnpm perf`, release build, headless: Xvfb without a GPU, on the author's i7-7820HQ): 524 ms at the median of warm launches (730 ms cold) with a short document on a quiet machine, 521 ms with 50,000 words; in a later run with another busy process on the machine, 588 ms without a library and 586 ms with a remembered library of 1,000 files. Not met. Of the 524 ms, 274 ms pass before the page starts loading (GTK, the window and WebKit's processes), 32 ms until its script runs, and 214 ms in the start: settings, the document from Rust, the first fonts and the editor. Phase 6 took 190 ms off (it was 716 ms): only the fonts the first screen uses are loaded before it, while Rust opens the document, and the others once the window is ready; the native menu is built after the text is editable; the Markdown language no longer loads the HTML, CSS and JavaScript grammars (the script went from 917 KB to 732 KB); and the remembered library is listed and watched on a thread of its own while the window starts, so a library of 1,000 files costs nothing measurable (it cost 50 ms on the main thread).
- No dropped frames while typing in a 1MB document. **Measured for 1.0** (key to painted frame, keys typed in bursts with pauses): a short document 10 ms at the median, 19 ms at p95; a 1 MB book (175,000 words) 19 ms at the median and 37 ms at p95 in prose, 24 ms and 42 ms on a line with code; frames longer than two refresh intervals while typing: 0.8 %, 4.4 % and 9 %. Not quite met at 1 MB. Phase 6 took it from about a second a key: drawn tables, images and link definitions were rebuilt for the whole document on every key, and are now kept across edits that can't change them (`inlineEdit` in `livePreview.ts`). What remains is CodeMirror's Markdown parser re-reading the document's block structure on each edit (Lezer's incremental parse walks every top-level block: about 6 ms in V8, 15 ms in WebKit's JavaScript engine, for 7,200 blocks).
- Lint results within 500ms of a typing pause. Measured 2026-10-18 (`cargo run -p bismillah-lint --release --example bench -- <corpus>`, 8 cores at load ≈ 4): one edited paragraph takes 8–25 ms at the median and 46–163 ms at p95 on 50,000-word Gutenberg texts, after the 300 ms pause; a first pass over 50,000 words takes 16–38 s of background CPU, visible blocks first; the session cache answers a reopened document in 2 ms. The checker holds about 200 MiB after warm-up and 260 MiB after a 50,000-word pass, plus 45 MiB once Arabic is checked.
- No CPU use when idle (no polling). **Quiet-harness measurement for 1.0:** 30 ms of CPU in a quiet minute across the app's three processes, with a library of 1,000 files open (0.05 %). Before Phase 6 fixed the watcher (§5.4) the same library kept 5 % of a core busy for as long as it was open. **The native idle budget is open:** the [live CPU investigation](docs/audits/2026-10-19-idle-cpu.md) reproduced about 50.5 % main-process CPU plus 11.4 % renderer CPU in a long-running Wayland instance. CPU-time samples attributed most hot UI-thread work to GTK/Cairo/Pixman painting and buffer filling. A native A/B/A comparison confirmed the unfocused caret-layer CSS animation as the trigger: about 55% main + 11% renderer CPU fell to 0.3% combined when it was disabled, and rose again when restored. The fix replaces CodeMirror's infinite CSS caret animation with discrete 600 ms visibility updates (`src/editor/caretBlink.ts`), resting visibly after about ten idle seconds and paused when unfocused/hidden/read-only and under reduced motion. The still-running old process has a temporary steady-caret workaround verified at 0.1% main and 0% renderer CPU; the rebuilt app retains bounded blinking. The default harness disables caret blinking, starts unfocused and disables the DMA-BUF renderer, so its quiet result does not establish native idle behaviour. `pnpm perf -- --parts caret --idle 15` separately tests focused blinking and unfocused idle in private X11; it still does not cover native Wayland/GPU behaviour.
- Memory, recorded for 1.0: 755 MiB resident across the three processes with a short document open and checked and a library of 1,000 files (bismillah 479 MiB, of which the checker holds about 245 MiB with Arabic; WebKit's web process 214 MiB; its network process 62 MiB), 915 MiB with a 1 MB book.

All budgets are measured, not assumed (`pnpm perf`; the run behind these numbers is in docs/audits/2026-10-19-personal-1.0.md). Package size is a tracked number; "small" is the goal, not a promise. 1.0 (`packaging/check.sh`): a 10.8 MiB package, 28.9 MiB installed, almost all of it the stripped binary (28.8 MiB), which carries the fonts (5.6 MiB), the Arabic dictionary (7 MiB), Harper's data and the frontend.
