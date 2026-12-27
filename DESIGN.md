# emotional — Design

> A typewriter, with only the best of the computer.

This document is the design foundation of emotional. The app was called bismillah until 2026-12-23, and its command, folders and code keep that name (ADR-0026). It defines what the product is, how it should look and behave, and how design work is judged. When a design question is not answered here, decide in the spirit of this document and then add the answer here.

The architecture that supports these decisions lives in [ARCHITECTURE.md](ARCHITECTURE.md). Decisions with lasting consequences are recorded in [docs/decisions/](docs/decisions/).

---

## 1. Purpose

emotional is a Markdown editor for people who want to write. It has no accounts, no subscriptions, no ads, no telemetry, no network features and no generative AI: nothing writes, rewrites or summarises for the writer, or does their thinking. Beyond typing, it offers two aids: **spelling** (English and Arabic) and **grammar suggestions** (English). Directories and filenames organise the writing, and YAML frontmatter is the only metadata.

Because the feature set is small, design is the product. Every pixel, word and interaction is held to a high standard.

**The first writer** is the author: long-form prose and Islamic studies, mostly in English with Arabic phrases and Qur'anic quotations (including Uthmani orthography) and IJMES transliteration. Design for that writer first; it serves many others too. The interface is in English for 1.0, with labels kept in one place so translations can come later.

## 2. Principles

Each principle states how it is judged. A principle that cannot be judged is decoration.

| # | Principle | Judged by |
|---|---|---|
| 1 | **The text comes first.** The document and the caret are the most important things on screen. | In the normal writing state, nothing competes with the prose for attention. |
| 2 | **Every feature earns its place.** (Rams) | A proposed feature must improve the core writing task. "Nice to have" is a no. |
| 3 | **The writer's words are a trust (amanah).** | Text is never lost, never silently changed, and failures are always visible. See §4 and ARCHITECTURE.md §5. |
| 4 | **Honest about what it does.** | "Saved" appears only after a durable write. Privacy claims match tested behaviour. Grammar results are worded as suggestions, not verdicts. |
| 5 | **Keyboard first, never keyboard only.** | Every action has a shortcut and a Commands entry, and the essential actions can also be found without Commands. |
| 6 | **Arabic and Latin are equals.** | Mixed-script, RTL and vocalised Arabic text meet the same acceptance criteria as English, from Phase 0. |
| 7 | **Restraint in resources.** | Few dependencies, few fonts, no background work when idle. |
| 8 | **Calm, not clever.** | No streaks, scores, celebrations, nudges or unsolicited prompts. |

## 3. What the app will never have

Accounts or sign-in · sync services · telemetry, analytics or crash reporting · ads or upsells · generative AI or LLM features (grammar checking that only flags and suggests may use small local models, ADR-0004) · remote fonts, images or resources · auto-updaters that contact servers · engagement mechanics (streaks, goals that nag, badges) · a proprietary file format · prayer scheduling, Qur'an/hadith databases or religious-content classification (each is a separate product).

## 4. Islamic principles as design constraints

The project is inspired by Islamic ethics. These principles shape how the app treats the writer, their work and their attention. They strengthen requirements a dependable editor needs anyway, and they need no extra runtime code, service or "religious mode". The verses are ethical reference points; they do not prescribe these particular technical choices.

| Principle | Reference | What it means here |
|---|---|---|
| **Amanah** (trust) | Qur'an [4:58](https://quran.com/4/58) | Reliable saves, visible failures, recoverable destructive actions, portable plain-text files. Never silently normalise Arabic, remove diacritics, change punctuation or rewrite frontmatter. |
| **Privacy** | Qur'an [49:12](https://quran.com/49/12) | Writing and diagnostics stay on the device. Document contents never appear in logs. File access only to locations the writer chose. |
| **Justice and ihsan** (fairness, excellence) | Qur'an [16:90](https://quran.com/16/90) | Equal care for keyboard users, low-vision users, and Arabic and Latin writers. A small set of interactions, refined until dependable. |
| **Restraint** | Qur'an [7:31](https://quran.com/7/31) (an analogy from its context of eating and drinking) | Small dependency and font footprint, incremental work, no attention-seeking features. |
| **Care in claims** | Qur'an [17:36](https://quran.com/17/36) | Say only what is tested: status messages, privacy statements and suggestion wording. |

The app's inspiration is stated briefly in About and in the README. It does not appear as decoration in the interface.

## 5. References

Each reference informs a specific decision and is judged in a specific way. Citing a reference does not mean adopting its whole visual language.

| Reference | Informs | Judged by |
|---|---|---|
| **Dieter Rams** — [ten principles](https://www.vitsoe.com/rw/about/good-design) | Feature restraint, honesty, longevity | Does the feature improve the core writing task? |
| **iA** — [responsive typography](https://ia.net/topics/bringing-responsiveness-the-app-world), [iA Writer](https://ia.net/writer/) | Bounded measure, quiet Markdown, typography as interface | The specimen, with the real fonts, at every test width |
| **Khaled Hosny / Alif Type** — [Amiri](https://aliftype.com/amiri/) | Arabic typesetting, the Basmallah, diacritics | Vocalised Arabic renders without clipping, collisions or broken shaping |
| **W3C** — [Arabic layout requirements (alreq)](https://www.w3.org/TR/alreq/) | Mixed-script layout, diacritic space, no Arabic letter-spacing | The mixed-script fixtures |
| **IBM Design / Plex** — [type guidance](https://www.ibm.com/design/language/typography/type-scale/) | Systematic spacing, per-script type adjustments | Consistent interface hierarchy and per-profile type values |
| **GOV.UK Design System** — [design system](https://design-system.service.gov.uk/) | Plain language, error messages, settings layout | A first-time user understands each error and setting without help |
| **GNOME HIG** — [header bars](https://developer.gnome.org/hig/patterns/containers/header-bars.html) | Linux window behaviour, drag regions | Move, resize and close behave as users expect on Linux |
| **Adobe Spectrum** — [design data](https://spectrum.adobe.com/foundations/design-data) | Primitive → semantic token structure, interaction states | Components use only semantic tokens |
| **WCAG 2.2** — [contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) | Measurable contrast everywhere | The automated contrast assertions in §9 |
| **MUJI** | Discipline in materials | A small font set, restrained surfaces, minimal dependencies |

## 6. Information architecture

The interface has five areas. Each has one responsibility.

| Area | Responsibility |
|---|---|
| **Writing surface** | Edit the current document; show local diagnostics. |
| **Search** | One palette (ADR-0018) that finds the three below, or narrows to one of them. |
| **Files** | Find, open, rename, trash and create the library's files and folders. |
| **Commands** | Every command that can run now, with its shortcut. |
| **Settings** | Every setting as one row, changed in place, in a few labelled sections: Appearance · Writing · Language & checking · Files & privacy (below). Add an Extensions section only once extensions exist. |
| **File status** | Saving, failure, conflict and recovery, shown without hiding the affected document. |

Rules:
- The same name and command ID is used in menus, Search, shortcuts, Settings and the docs.
- **Filenames are the file's identity.** A frontmatter `title` may supplement the filename but never disguises the path.
- Empty, loading, unavailable and error states appear in the area they belong to.
- Search is never the only way to find an essential action. The native application menu also lists them: always in the macOS menu bar, and on Linux and Windows hidden until `Alt` or `F10` (ARCHITECTURE.md §12.2).
- The information architecture stays the same at every window width; only the layout changes.

### Hierarchy by task

- **Normal writing:** document and caret → current file and location → tools for the current task → passive metadata (reading time).
- **When saving fails or a conflict needs resolving:** the recovery message becomes the most important element and stays visible until resolved.

Hierarchy is built with spacing, placement, alignment and weight before colour. Quiet text uses the `text-secondary` token, never arbitrary opacity.

### Settings and About (Phase 5; in Search since 2026-10-29)

- **Settings is Search narrowed to settings** (`Mod-,`; §6 below, ADR-0018): every setting is one row, listed under four sections with nothing typed and ranked by its name and other words with a query. Every change applies at once and is saved; there is no *Apply*, and the search field says **changes apply immediately**.
  - A **switch** shows *On* or *Off* and `Enter` changes it. A **choice** or a **size** shows its value and, in Settings, changes with `←` `→`; `Enter` opens it **in place**, under its row and the same accent edge, as segments or a stepper. Size steppers disable at their limits; a line height following the writing profile says **font default**, and *Reset* (or `Backspace`) returns to it. `Enter` or `Esc` closes the row; `↑` `↓` move on to the next. An opened choice or size shows its value in its control, not again at the row's end, and the key line says what that row's keys do (*← → change · Backspace reset · Enter or Esc done*).
  - A row that only applies with another is listed under it and indented, with nothing typed: *Focus on* and *Other text* under *Zuhd mode*, *Font name* under *Writing font*. Only rows with something to show open in place, even when asked by *Show in Settings*.
  - Other rows open in place to show what they hold: *Font name* (only while *Another font* is chosen), *Keyboard shortcuts* (keybindings.toml's state, its problems by line, *Create keybindings.toml*) and, on the stick, *Keyboard* and *Time zone*. *Library folder* opens another folder. *Your settings*, *Unsaved text* and *Privacy* show their sentence under the row while it is highlighted. *About emotional* is the last row.
  - A settings write failure appears under Search's field, in every scope, with **Try again**, which retries the current choices.
  - **Appearance:** Theme (System / Light / Dark) · Colours (§9.5) · High contrast · Writing font (with *Another font*, §8.2) · Text size · Line length · Line height · Fade the status line · Show the Basmallah opening.
  - **Writing:** Smart punctuation · Typewriter scrolling · Always show Markdown · Zuhd mode · Focus on · Other text (§11.1).
  - **Language & checking:** Check spelling · Grammar suggestions · English spelling.
  - **Files & privacy:** the library folder, keyboard shortcuts (§13), where the writer's own files are, how unsaved text is kept, the privacy statement in one sentence, and About.
- **Problems are shown where they belong:** a theme file's in the opened Colours row, `keybindings.toml`'s in the opened Keyboard shortcuts row, each line by line in plain words. A notice in the notices row says only that something couldn't be used and offers **Show in Settings**, which opens Search narrowed to settings, its query cleared, with that row highlighted and opened.
- **About emotional** (Help menu, Search, and the last row of Settings): the name, one line on what it is, the version, the inspiration in two short paragraphs (§4), and what it is made with under which licence (fonts, the dictionary and checkers, the software), grouped and listed in `text-secondary`, each credit on one line (its name, then its role and licence, in one aligned column across the groups) when the window allows. It is wide (up to 56rem; paragraphs up to 44rem) rather than a narrow card (author's request, 2026-10-29). It opens at its start, with focus on *Close*, which stays visible while the credits scroll.
- **Guide** (Help menu, `F1`, Search; Phase 6): the guide (`docs/guide.md`) opens in the writing surface as a sample, like any document but never saved (*Guide — changes aren't saved*), so the writer can try what it describes. `F1` opens it afresh. Its own vocabulary (the app's names) is ignored by the checker in the guide alone.
- **Settings › Files & privacy** names the library, the settings folder and the recovery folder as text; nothing opens them in another app (ADR-0015).

### Search: files, commands and settings (ADR-0018, 2026-10-29)

- **The library is one folder** the writer opens (*Open folder…*, a folder on the command line or dropped on the window). Opening a file from elsewhere makes that file's folder the library. There is no folder tree; Search is how it is browsed.
- **One palette, Search** (`Mod-K`, `Shift Shift`, or *Search* at the start of the status line, §12), over everything; `Mod-P`, `Mod-Shift-P` and `Mod-,` open it narrowed to **Files**, **Commands** or **Settings** (the author's request, 2026-10-29: one standard palette in place of ADR-0016's three panels and their tabs).
  - **Where:** centred near the top (`clamp(8px, 12vh, 6rem)` from it), up to 42rem wide, and **always the same height**, up to 32rem and short of a 16px margin below, whatever it lists, so neither the field nor the footer moves as results change. `surface-editor` with a `border-subtle` hairline all round, 12px radius, `shadow-overlay`, over the `scrim` the other dialogs use (ADR-0020).
  - **Top to bottom:** a magnifier and the search field, large, with *Search…* or Settings’ immediate-change reminder; narrowed, a quiet scope at its start (*Files ×*), which a click, or `Backspace` in an empty field (not a held one), widens to everything; the list; in Settings only, the description line, always two lines tall (one in a short palette), with a setting's hint; one 12px key line saying what the keys do on the highlighted row (*↵ open  F2 rename  Delete move to trash*, the keys in `text-primary`, what they do in `text-secondary`) and, while the field has focus, *Esc*. An expanded row shows only its own keys. Moving the pointer over other rows leaves an expanded setting open until a click or keyboard action. The field only advertises arrow adjustments and Delete when the caret and query allow them. Thin `border-subtle` rules divide them; the field has no focus underline except in high contrast, since focus never leaves it (ADR-0020). No tabs, no Close button: `Esc`, a click outside, or *Search* in the status line close it.
  - **Rows** start on the search field's edge (the highlight's 3px edge sits in their padding) and have one line, about 34px tall with a 6px radius, of name or label; beside it in 13px `text-secondary`, a file's or folder's folder on every row, or on the highlighted row a command's description or (outside Settings) a setting's hint, cut before the name is; and, aligned at the end, a value in `text-secondary` (at most 40% of the row): a command's shortcut and *On* or *Off*, a setting's value. Enabled switches in both Commands and Settings pair a small accent dot with a semibold *On* in primary ink. *Off* stays in secondary ink. The key line names the next action, *turn on* or *turn off*. No row changes height as the highlight moves (author's request, 2026-10-29). The highlighted row has a `surface-selected` fill; high contrast and forced colours add a 3px edge (§9.4, ADR-0020).
  - **What matched** in a name, label or folder has a neutral `surface-match` tint, painted with the CSS Custom Highlight API so a name is never split and Arabic letters keep their marks. Each word marks its best place as a run of letters; scattered letters and aliases mark nothing.
  - **Over everything, nothing typed:** **New file…**, **Current**, **Recent** (up to 7 previous files), **All files** (ADR-0025). Highlight the previous file for `Mod-K Enter`, otherwise New file…. With a query: **Files**, **Commands** and **Settings** in that order except that exact commands and aliases lead incidental file matches, empty ones left out, a few of each (5 files and 2 folders, 4 commands, 4 settings); a cut section's heading ends with its total (*Files · 23*), which a click narrows to. Scattered-letter matches are left out whenever any row matches as a run of letters, and a setting that is also a command (*Zuhd mode*, *Check spelling*, *About bismillah*…) is listed once, as the command. A query with `/` lists that folder, as Files does.
  - **Narrowed, nothing typed:** Files lists Current, Recent and the remaining files once each; Commands, every command by menu (File / Edit / Format / View / Help); Settings, its sections. With a query, one ranked list; an unmatched filename in Search or Files offers New file… with the name and any known folder prefilled in the native dialog. Files keeps Search everything below it. Otherwise if a narrowed query finds nothing, a centred note and one row, *Search everything*, which widens with the query kept.
  - **Keys:** focus stays in the search field (`aria-activedescendant`). `↑` `↓` move the highlight round the list, `Page Up` `Page Down` a page; `Enter` acts. `Tab` and `Shift+Tab` move through everything, files, commands and settings **with the query kept**, and the highlighted row too when the next scope lists it. `←` `→` change a highlighted choice or size only in Settings, while the caret is at the end of a query without right-to-left text; elsewhere they move the caret. `Esc` closes an opened row, then Search. A scope's own shortcut closes Search; another's switches to it. The window's other shortcuts don't act behind it.
  - Closing returns focus where it was, or to the text when Search was opened from the status line. Opening a file closes Search and puts the caret in it; a switch changes in place; any other command closes Search first and runs where focus was, which is the text when it was opened from the status line.
- **Files:** with nothing typed, **Current**, **Recent** (up to 7 others), then the remaining files under **All files** in natural order (the first 500; typing finds the others). Numbers sort by value ("Chapter 2" before "Chapter 10", Arabic-Indic digits too); letters by their base letter, with diacritics, vocalisation and the IJMES ʿ ʾ set aside ("ʿIlm" under I). Only `.md` and `.markdown` files are listed, with their ending in `text-secondary`; hidden names are not, nor links that lead outside the library (they can't be opened).
  - Typing finds files by name or folder, ignoring case, Latin diacritics, Arabic vocalisation and ʿ ʾ ("hadith" finds "ḥadīth.md"), best first, with recently opened files ahead of equals; files with the same name are told apart by their folders. Folders that match follow (or come first, when a folder's name is typed and no file's is). `Enter` on a folder, or a query ending in `/` ("Essays/"), lists that folder itself, its own folders and every file in it. The same 500-file limit and hint apply inside a folder. An exact path wins. If ignoring case and marks leaves several possibilities, Search lists the folders to choose from and keeps the query after the slash.
  - On the highlighted file or folder, in any scope: `F2` *Rename…* (Search stays, on the renamed row); `Delete` *Move to trash*, on a fresh keypress at the end of the field with no selection (holding Delete to edit a query never trashes a result). Moving to trash closes Search, so the notice's *Undo* can be reached. `Mod-N` and `Mod-Shift-N` make a file or folder beside it, or in it when it is a folder. A new folder is shown by narrowing Files to it.
  - **Its states, in its own list:** no folder open (*Open a folder…*), an empty folder (*New file…*), a folder that isn't available (*Try again* · *Choose another folder…*), each a row `Enter` acts on, and a listing cut short because the folder holds too many entries.
- **Commands** lists every command that can run now, grouped by menu with nothing typed, with its shortcut, finds commands by their aliases too, and says which switches are *On*. *Files* and *Settings* are among them and narrow Search to themselves.
- Truncated names, paths and descriptions expose their complete text on hover; ones shown in full have no tooltip.
- **Names are asked for in a small dialog** (*Rename…*, *New folder…*). A rename starts with the name selected up to its ending. A name that can't be used is explained under the field and nothing changes; a file name without `.md` or `.markdown` gets `.md`, so the file stays in the library.
  - The form stays within short desktop windows. A long title is ellipsised with its full text available on hover; the name field retains the complete filename. Validation brings its explanation into view, and the controls remain reachable by keyboard.
- **Move to trash** never asks; it says *Moved “x” to the trash.* with **Undo**. The open document is saved first, and is never renamed or moved while its changes aren't on disk or while recovered text for it is still on offer.

## 7. Layout and window behaviour

The prose column always has a deliberate, bounded measure. Wider windows add margin, not line length. Empty space is useful.

emotional is a desktop app (ADR-0009). The widths below are desktop windows: tiled halves, small laptops, large monitors. Pointer and keyboard are the only inputs, so there are no touch targets or gestures, but nothing may be reachable by hover alone. The minimum window size is 480×360.

Layout responds to the **available content width in CSS pixels** (zoom included), not to the monitor's resolution.

| Available width | Behaviour |
|---|---|
| < ~900px | Single writing surface. Outer padding shrinks toward 16–24px. Writing size is preserved. Search keeps an 8px margin below ~30rem. |
| ~900–1440px | Centred, bounded column. |
| > ~1440px | Same measure, centred in the window. |
| Ultrawide | The same bounded layout. The desktop's own tiling handles side-by-side work. |

- Nothing docks beside the text: Search (§6) opens over it and closes again, so the writing column never moves.
- A safe gutter is always reserved for hanging Markdown marks, including nested lists and RTL lines.
- **Fading chrome changes opacity and interactivity only, never layout tracks.** The text must not reflow when the mouse moves.
- Implemented with CSS Grid and a few container/media queries. No layout library.

### App icon

One drop of blue ink (`#24468F`) on a rounded tile in the light page colour (`#F7F6F2`), with the one speck it threw (ADR-0026). It replaced the single caret on green of 2026-11-03 everywhere, and is as bare: flat, with no shading or grain. The drop is 45% of the tile across and never quite round, and the speck is gone at 16 px, where the drop alone has to carry the icon. `fonts/tools/build_ink.py` draws `src-tauri/icons/source.svg`, the full tile Linux installs and the source of the PNG and ICO sizes, and `src-tauri/icons/macos.svg`, the same tile on Apple's icon grid (824 px in 1024) for `icon.icns`.

### Wordmark

`e·mo·tion·al`, drawn as a dictionary prints a headword: the word in a light book face, divided as it is said, with a dot of ink in `accent` where each part ends. The three dots differ in size and outline, as drops do, and sit at half the height of the small letters. The letters are outlines of Source Serif 4 at weight 350 and optical size 40, a cut no bundled font has, so the word is one drawing in `text-primary` and is never set as type (`fonts/tools/build_ink.py`, ADR-0026).

The first screen and About show it at one size, 42px, about as wide as the ﷽ above a page (`src/ui/Wordmark.svelte`), and the heading around it carries the plain name for assistive technology. Everywhere else the name is set as text, always in lowercase: **emotional**. Text has no blue dots to mark it as a name, so a message in which the bare word would read as a feeling (“emotional couldn't start”) says “the app”.

### Window decorations

- The default is the platform's normal window behaviour: obvious move, resize and close (native decorations on Linux, which tiling window managers such as Hyprland may hide anyway).
- Complete visual minimalism is reserved for fullscreen (`F11`) and Zuhd mode.
- macOS: an overlay title bar with the traffic lights. The page runs up under it in its own colour, and its 28 px strip holds nothing but the lights and drags the window (a double-click zooms). The lights follow the writer's theme, and the window is the page's colour from its first frame, so neither launch nor resize flashes another. The close button's dot shows while changes aren't on disk, and stays while a save is failing. Fullscreen is macOS's own (*Enter Full Screen* in the View menu), without the strip. Windows later: native caption buttons.

## 8. Typography

### 8.1 Two separate type systems

- **Document typography** is the writing surface, rendered and revealed alike. It follows the selected writing profile.
- **Interface typography** covers Search, the dialogs and the status line. It uses the platform UI font (`system-ui`) at 14px / 1.45, and it never changes when the writing font changes. Supporting details such as folder paths, command shortcuts and Find feedback use 13px. Search section headings and keyboard hints use 12px, with semibold weight for headings.

### 8.2 The font set (bundled, SIL OFL)

Start small; expand only after these are excellent.

| Role | Family | Arabic pairing |
|---|---|---|
| Writer (default) | **iA Writer Duo** (shipped as Bismillah Duo) | IBM Plex Sans Arabic; **Amiri for now** (ADR-0011) |
| Serif | **Source Serif 4** (optical-size axis) | Amiri |
| Basmallah opening | Amiri | — |
| Qur'anic (Uthmani) runs | Amiri Quran | — |

- Code spans and blocks use iA Writer Mono (shipped as Bismillah Mono), from the same family as Duo.
- **Bismillah Duo / Bismillah Mono** are iA Writer Duo / Mono with the missing IJMES letters added from their own outlines, renamed as the OFL requires (fonts/build/README.md).
- **Uthmani text:** an Arabic run that contains alef wasla (U+0671) or Qur'anic annotation marks (U+06D6–U+06ED, U+08D3–U+08FF: small high letters, waqf signs, rub' el hizb) is set in **Amiri Quran**, which is designed for Mushaf orthography. The whole run switches, never single characters, so shaping is never split across fonts.
- **Transliteration coverage:** the Latin fonts must have real glyphs for the IJMES set (ā ī ū ḥ ṣ ḍ ṭ ẓ ʿ ʾ and capitals). A gap is fixed with a matched fallback, never left to the system's fallback font. Duo and Mono's gap is closed by Bismillah Duo and Mono.
- **Known platform defect:** WebKitGTK 2.54 misplaces Arabic marks that fonts position with vertical offsets (ADR-0011). IBM Plex Sans Arabic is unusable for vocalised text until that is fixed, so Duo pairs with Amiri for now.
- Any installed system font can be chosen by name, as an unsupported "custom" profile: *Another font* in Settings › Appearance, with a *Font name* field. It borrows Duo's rhythm (20px, 1.6) with a measure of 32em, and Bismillah Duo supplies any letter it lacks. It is used only when the system's font list (fontconfig) has it: WebKitGTK would otherwise draw an unknown name in a substitute font, so the field says *No installed font is called “…”, so iA Writer Duo is used.*

### 8.3 Writing profiles

Measured in the real webview in Phase 0 (docs/spikes/font-profiles.md) and recorded as tokens in `src/styles/profiles.css`.

| Profile | Size | Line height | Standard measure |
|---|---|---|---|
| iA Writer Duo | 20px | 1.6 (32px) | 66ch, 61–65 characters per line |
| Source Serif 4 | 21px | 1.6 (33.6px) | 30em (630px), 60–68 characters per line |
| IBM Plex Sans Arabic (Arabic-primary documents) | 22px | 1.7 | 32em (704px) |
| Amiri (Arabic-primary documents, serif) | 24px | 1.8 | 30em (720px) |

- **Vocalised and Qur'anic runs** get a taller inline box (2–2.1× their own size) where stacked marks would otherwise reach the next row, so only rows that contain them grow; bare Arabic and Latin keep the profile's rhythm.
- **Measure choices:** Narrow (0.85×), Standard, Wide (1.15×). These are preferences, not exact character counts.
- **`ch` is the width of the "0" glyph,** not an average letter, so measures are always checked on real text.
- **Size is stable.** Resizing the window changes margins and wrapping, never the writing size; text size never scales with the viewport.
  - `Mod-=`/`Mod--`/`Mod-0` change the writing size in small steps, and the choice persists.
  - Application zoom stays available for enlarging the interface too.
- **Line height** can be adjusted in Settings (with Reset), including generous values for accessibility and vocalised Arabic.
- **Mixed-script paragraphs:** one column width and a line height that fits both families. Ordinary Amiri runs use 1.15× in Duo/custom and 1.10× in Serif to balance their apparent size with Latin; Qur’anic runs retain their larger 1.20× / 1.15× sizes and mark clearance. On a phone Arabic is larger, and its rows are as high from the first letter on (§20).
  - The document never resizes or reflows as the caret moves between languages.
  - Direction, language and typography profile are three separate decisions. A few Arabic words in an English paragraph do not switch the paragraph's profile.
- It must be possible to reach lines of ≤ 80 characters and to enlarge text substantially (WCAG 1.4.8, AAA guidance).

### 8.4 Heading hierarchy

Real heading levels are always preserved. Levels are told apart by size, weight and spacing. Small caps, italics or colour may support the distinction but never carry it alone (they fail across scripts).

Restrained, so the text still reads like a manuscript. The same scale applies with the Markdown hidden or shown, so revealing a heading moves nothing (ADR-0012):

| Level | Size | Weight | Space above / below |
|---|---|---|---|
| h1 | 1.40em | 700 | 2 lines / 0.5 line |
| h2 | 1.22em | 700 | 1.5 / 0.5 |
| h3 | 1.08em | 700 | 1.25 / 0.25 |
| h4 | 1.00em | 700 | 1 / 0.25 |
| h5 | 1.00em | 600 | 1 / 0 |
| h6 | 1.00em | 600 + `text-secondary` | 1 / 0 |

The space counts the blank line that usually stands before and after a heading. **A heading never needs an extra Enter** (2026-10-19): where text runs right up to it with no blank line, above or below, the heading's line takes the space that blank line would give, so it looks the same either way (`markdownStyling.ts`, `cm-h-joined-above` / `-below`).

More space above a heading than below it, so the heading belongs to the text that follows (proximity). The `#` marks hang in the gutter. Never any letter-spacing for Arabic headings.

### 8.5 Getting the intended quality from each font

1. **Bundle the real styles:** regular and italic faces and the weights actually used. No synthetic bold or italic. Arabic families without an italic use weight for emphasis.
2. **Optical sizing:** `font-optical-sizing: auto` (Source Serif 4 has an `opsz` axis). Use standard CSS properties, not hard-coded variation settings.
3. **Features by role:**
   - Editor: kerning, contextual shaping and required ligatures only, with no discretionary ligatures and caret placement tested through ligatures.
   - Counts and tables: `tnum`.
   - Old-style figures (`onum`): not used in the writing surface.
   - Small caps: only where the font and script support them.
4. **Stable wrapping:** no hyphenation and no `text-wrap: pretty`, so lines don't rebalance as you type.
5. **Subsetting preserves coverage:** combining marks, shaping tables (GSUB/GPOS), Qur'anic annotation marks where the font has them, extended Latin, numerals and punctuation. Test the actual shipped files.
6. **Remeasure after fonts load or change:** wait for `document.fonts` to be ready before measuring. Tell CodeMirror when typography changes so the caret, selection, hanging marks and scrolling agree with what is rendered.

### 8.6 Arabic typography rules

- Never apply letter-spacing to Arabic. Preserve contextual shaping and every diacritic.
- Line boxes always leave room for stacked marks. Never shorten ascent or descent metrics just to align baselines.
- Test mixed-script punctuation, selection, caret movement and mouse placement on every relevant change.
- Arabic support is for everyone who writes Arabic. It is not a religious feature and needs no mode.

## 9. Colour

### 9.1 Structure

Primitive values (raw colours) feed **semantic tokens**. Components may use only semantic tokens; hex values in component CSS are a review failure. The Light and Dark themes each supply their own values. Offer **System** (the default), **Light** and **Dark**; an explicit choice is always respected.

### 9.2 Semantic tokens

| Token | Purpose | Light | Dark |
|---|---|---|---|
| `surface-editor` | Writing canvas; default overlay surface | `#F7F6F2` | `#12151C` |
| `surface-panel` | Library, grouped settings, hover fill | `#EEEDEA` | `#1D2027` |
| `surface-selected` | Search's highlighted row, opened setting, first-screen hover and inactive Find matches: `text-primary` 9% into `surface-editor` (high contrast: `surface-panel`) | derived | derived |
| `surface-match` | What matched in Search: `text-primary` at 16% | derived | derived |
| `border-subtle` | Search's edge and rules, not controls: `text-primary` 16% into `surface-editor` (high contrast: `border-control`) | derived | derived |
| `scrim` | Behind Search and dialogs: `surface-editor` at 80% | derived | derived |
| `shadow-overlay`, `shadow-popover` | Dialogs and Search; menus and tooltips. Black in every theme, so they never glow | 16%, 14% | 60%, 50% |
| `surface-code` | Ground of rendered code: `text-primary` at the alpha that draws `surface-panel` on the editor, so a selection drawn behind the text shows through | `#1B2338` at 4.3 % | `#D5D8DE` at 5.5 % |
| `text-primary` | Prose, primary labels | `#1B2338` | `#D5D8DE` |
| `text-secondary` | Paths, supporting labels, inactive Zuhd text | `#5A606D` | `#9FA5B0` |
| `syntax-marker` | Visible Markdown punctuation | `#636976` | `#9298A4` |
| `text-faint` | The status line's routine parts (§12), the Basmallah wordmark (§11.2) and a format that can't be used where the pen is (§20): `text-secondary` 40 % of the way toward `surface-editor`, in any theme; `text-secondary` in high contrast | `#999CA2` | `#676B75` |
| `accent` | Caret, focus ring, active indicator (ink blue) | `#24468F` | `#86A6EC` |
| `selection-background` | Selected text | `#D9E2F5` | `#24355F` |
| `border-control` | Boundaries needed to identify a control | `#787E8A` | `#747B88` |
| `diagnostic-spelling` | Spelling underline and detail | `#9F3C36` | `#F08B82` |
| `diagnostic-grammar` | Grammar underline and detail | `#805D12` | `#D5B56A` |
| `status-error` | Save failures, invalid input | = `diagnostic-spelling` | = `diagnostic-spelling` |
| `status-warning` | Low battery, print cautions and changed phone copies | = `diagnostic-grammar` | = `diagnostic-grammar` |
| `action-destructive` | Discarding recovery and destructive stick actions | = `status-error` | = `status-error` |
| `focus-ring` | Keyboard focus outline | = `accent` | = `accent` |

A softer `border-decorative` may be added for separators that carry no meaning. It must never be used for a control boundary.

### 9.3 Verified contrast (WCAG 2.x, opaque sRGB)

| Foreground | on editor (L / D) | on panel (L / D) |
|---|---|---|
| `text-primary` | 14.45 / 12.79 | 13.34 / 11.42 |
| `text-secondary` | 5.83 / 7.38 | 5.39 / 6.59 |
| `syntax-marker` | 5.09 / 6.31 | 4.70 / 5.63 |
| `text-faint` | 2.54 / 3.42 | — (drawn on the editor only) |
| `accent` | 8.27 / 7.55 | 7.64 / 6.74 |
| `border-control` | 3.77 / 4.29 | 3.48 / 3.83 |
| `diagnostic-spelling` | 6.12 / 7.58 | 5.65 / 6.77 |
| `diagnostic-grammar` | 5.56 / 9.26 | 5.14 / 8.27 |
| `text-primary` on `selection-background` | 12.01 / 8.41 | — |

On a selected Search row, matched text uses primary ink even in a folder path (8.95:1 light, 6.95:1 dark). The surrounding path stays secondary. Control borders on that row reach 3.17:1 and 3.51:1. High-contrast dark uses `#28427F` for selections so text over the translucent code background reaches 7.74:1.

The accent is ink blue, the colour of the writer's pen and the project's identity colour since 2026-12-23 (ADR-0026). The neutrals lean towards it, so prose is blue-black ink on a warm page, and the dark theme is the same ink at night.

### 9.4 Rules

- Meaningful normal-size text is **≥ 4.5:1** against its actual background. Main prose aims for **> 7:1** in the default themes. Markdown marks count as meaningful text.
- Meaningful control boundaries and state indicators (focus included) are **≥ 3:1** against adjacent colours. A thin mark also needs enough size to be perceived.
- **One deliberate exception:** the status line's routine parts (*Search*, file name, *Saved*, reading time) and the Basmallah wordmark are `text-faint`, about 2.5:1 in light themes, so they don't pull the eye from the writing (author's request, 2026-10-19: "dimmed even more"). A save failure is never faint: it is `status-error` at full contrast. Hover and keyboard focus raise *Search* to `text-primary`, and high contrast keeps `text-secondary`.
- **Selected text is rendered in `text-primary`** (marks included), because `syntax-marker` falls to 4.24:1 (light) and 4.14:1 (dark) on the selection colour. Syntax styling never overrides selection readability. Find results also use primary ink, including in dimmed paragraphs.
- Colour meanings are fixed: blue means interaction, the diagnostic colours mean problems. Colour is never the only signal:
  - spelling and grammar use different underline patterns and labels; normal-contrast strokes start at 1px for spelling and 1.5px for grammar, scale with writing size, and retain the heavier 1.5px / 2px strokes in high contrast
  - Search's highlighted row is a neutral fill, not a colour, and is exposed as selected to assistive technology. **A second deliberate exception** to the 3:1 above, for the benchmark (author's approval, ADR-0020, 2026-10-30): the fill is below it, so high contrast and forced colours add a leading edge bar.
- Automated assertions check every semantic foreground/background pair, including selected and hover states.
- A high-contrast override (pure black and white) is built in (§9.5). The system's forced-colours mode is respected, and `forced-color-adjust: none` is never applied wholesale.
- **No health claims.** Warm paper and charcoal are aesthetic defaults. We never claim that a theme prevents eye strain. No ambient-light sensing, no colour-temperature scheduling.

### 9.5 Colour themes and high contrast (Phase 5)

- **Colours** (Settings › Appearance) chooses a colour theme: **emotional** (the colours above, the default; its id is still `bismillah`) or another. **Theme** (System / Light / Dark) still chooses which variant shows; a theme without colours for that variant leaves it to the app's own.
- **Built-in themes** are *Sepia* (brown ink on warm paper) and *Slate* (cool grey), a deliberately small first set: the author plans a set of their own. They are theme files like the writer's (`src-tauri/themes/`), and `cargo test` holds each to the rules above, prose above 7:1.
- **A theme is a file** of semantic token values (§9.2) for light and/or dark, nothing else (ADR-0005, ARCHITECTURE.md §8). The writer's go in `~/.config/bismillah/themes/` and apply as soon as they are saved. Blue stays the interaction colour and the diagnostic colours stay problems: a theme changes shades, not meanings.
- **Contrast is checked, not enforced.** A theme below a floor in §9.4 still applies, because it is the writer's choice; Settings lists each colour that falls short ("Dark: text-secondary is 2.2:1 on surface-editor, 1.9:1 on surface-panel…, and text needs 4.5:1."). A file that can't be read or sets no colour is listed with the reason and can't be chosen; if the chosen theme becomes unusable, the app's own colours apply and a notice says so.
- **High contrast** (Settings › Appearance) is black and white, `#000` on `#FFF` and `#FFF` on `#000`, with every text pair at 7:1 or more, in both variants (`src/styles/tokens.css`, `tokens.test.ts`). It overrides any colour theme and temporarily uses Quiet for Zuhd’s other text. Turning it off restores the saved dimming preference.

## 10. Spacing

There are two separate systems with separate purposes:

- **Interface spacing:** a 4px scale of `4 · 8 · 12 · 16 · 24 · 32 · 48`. Within a group 8px, between settings groups 24px.
- **Document rhythm:** font-relative units (`em`, `lh`) derived from the active profile's line height. Interface gaps do not have to land on the document rhythm.

## 11. The writing surface

- **Live preview** (ADR-0012, Phase 4). The document reads as rendered text: emphasis without its marks, links as their text, bullets for list markers, a bar for quotes, a rule for `---`, folded frontmatter, local images below their line.
  - **The block with the caret shows its Markdown** in `syntax-marker`. The `#` of headings, `>` of quotes and list markers hang in the reserved gutter, so text starts on one reading edge and revealing them moves nothing. This mirrors on RTL lines.
  - **What stands in for the marks**, all in `text-secondary` and drawn where the marks stand: a dot for `-`, `*` and `+`; the number of an ordered item as written; an outlined box for `[ ]`, with a filled centre for `[x]`; a 2px bar on the place of every `>`, through every row of the quote; a short centred rule (6em) for `---`. Inline code gets a `surface-code` ground in place of its backticks, a link's text a thin `text-secondary` underline (solid, so it never reads as a diagnostic), a footnote reference is raised and small. Raw HTML, entities and link definitions keep their Markdown in both states.
  - **A code block** (fenced or indented) sits on a `surface-code` ground that reaches a little into the gutters, so the code stays where the revealed block has it. Its fences are painted out, leaving a band of ground above and below, and the info string (`rust`) is a quiet `text-secondary` label at the end of the top band. In a quote the bars carry it, without a ground.
  - **A table** is drawn as a grid: no pipes or delimiter row, columns aligned as the delimiter row says, the header in bold over a `text-secondary` rule, rows and columns set apart by space alone, tabular figures. Each row is one line high and the rule stands in the delimiter row's line, below the last row of a header that wraps, so a table whose cells don't wrap reveals without moving. Cells are drawn as the text around them (emphasis, links, code, Arabic runs), keep their own direction, and the table takes its direction from its first strong letter, so an Arabic table reads from the right. Wide tables wrap their cells within the measure. A click puts the caret on the clicked character in the source and ↑ ↓ step into a table rather than over it. Tables inside quotes and list items keep their Markdown.
  - **Brackets mean what CommonMark says.** `[text](url)` is a link; `[text][label]` and `[label]` are links only when the label is defined in the document, and `[^1]` is a footnote only when its note exists, so a scholarly `[sic]` or `[emphasis added]` keeps its brackets.
  - **The frontmatter** folds to one quiet line of its keys (`title: Specimen · lang: en`); a newly opened document puts the caret on its first line of text, below it.
  - **Images** appear below their line, within the measure: a file inside the library (Rust checks every image path as it does every other, ARCHITECTURE.md §6), or one embedded as `data:`. An image from the web is never loaded: a quiet note says so and shows its address. So does a note for a file that is missing, outside the library or not an image.
  - **Reveal follows the caret, never the mouse,** so text never moves under the pointer. A press of the mouse button reveals nothing until its release; then the clicked block reveals and the caret's row keeps its height on screen. A double-click selects the word that was clicked, although the first click moved it. Hovering a link or image shows its address in a tooltip (`surface-editor`, `border-control`), which moves nothing; the same address is in the source once the caret is in the block.
  - **Links never open** (ADR-0015), but on a phone (§20): a click on a link, with or without Ctrl, puts the caret in the text. The address is in the tooltip and in the source.
  - **Always show Markdown** (Settings › Writing, View menu, `Mod-R`) keeps every mark visible, iA-style, exactly as Phase 1 draws it.
- **The formatting bar** (ADR-0019, 2026-10-30) appears over a selection the writer made: on the mouse's release, or 300ms after the last `Shift`+arrow. Bold, Italic, Strikethrough and Code, each a toggle showing its state; *Turn into* (Text, Heading 1–3, Quote, Bulleted list, Numbered list); and the writing font, the same setting as Settings › Font, which changes every document's look and never a file. `surface-editor`, `border-control` boundary, no motion.
  - It starts over the selection's left edge on one row, and over the head across rows, flipping below when there is no room. It stays away from read-only files, Find's matches, and selections wholly in code, tables or frontmatter. Typing, an empty selection or focus going elsewhere puts it away. Settings › Writing › *Formatting bar* turns it off.
  - Focus stays in the text. `F6` moves into it (`role="toolbar"`, arrows along it); `Esc` goes back with the selection as it was. In the text, `Esc` is still the pen going down.
  - **Everything it writes is Markdown:** standard marks only, each checked with the app's own parser first; a mark that wouldn't read as one, or would spoil another, is disabled. Words that are partly bold get one pair of marks for all of them. Spaces and a quote's own `>` stay outside the marks, a selection across paragraphs is marked per block, and a mark never lands between a letter and its vowel marks. With only a caret, a shortcut takes the word it's in, and away from a word does nothing. `src/editor/format.ts`.
- **Caret:** 2px wide, in `accent`. **Selection:** `selection-background` with `text-primary` text.
- **Enter starts a paragraph** (2026-10-19). In a paragraph or heading at the top level, `Enter` inserts the blank line Markdown needs between paragraphs, so one press does what took two; at the end of a line whose paragraph runs on below, that rest becomes its own paragraph too. `Backspace` straight after takes the whole break back. `Shift+Enter` inserts a single line break. Lists and quotes keep their own `Enter` (the next item, the next quoted line); code, tables, frontmatter, blank lines and a caret at the start of a line keep the plain newline. It is a command at the caret, never a rewrite of what was typed (AGENTS.md rule 3). A phone's keyboard has no `Shift+Enter`, so there `Backspace` does something else (§20). `src/editor/paragraphs.ts`.
- **Escape puts the pen down** (2026-10-19). The caret hides, the block it was in folds back to its rendered look, and Zuhd mode lights no sentence or paragraph, so the page reads as a whole. A selection collapses to its head; the text never changes. Typing, a key that moves the caret, a click, or the text taking focus back (from Search or a menu) carries on where the caret was. Escape inside a menu, Search or a dialog keeps its own meaning. `src/editor/rest.ts`.
- **The caret** blinks on a 1.2-second cycle using discrete visibility updates, not an infinite CSS animation. It rests visibly after eight cycles (about ten idle seconds); typing, caret movement and regained focus show it immediately and restart blinking. Blinking stops when the editor loses focus, the page is hidden or read-only, and under reduced motion. On Linux the app keeps native field carets steady so WebKit’s transparent caret under the editor does not keep repainting while the writer pauses.
- **Typewriter scrolling** is on by default (`Mod-T`). The caret line sits slightly above centre, about 42% from the top of the writing area. Typing and keyboard motion keep it there; a mouse click doesn't scroll, so text never jumps away from the pointer. A document opens at its top, not with its first line pushed down to 42% (2026-10-19): lines above that line stay where they are, and the page starts following the caret once the text reaches it.
- **Diagnostics** are shown as you write by default; both can be switched off (Settings › Language & checking, the menu and Commands). Spelling uses a **wavy** underline in `diagnostic-spelling`; grammar uses a **dotted** underline in `diagnostic-grammar`. The underline sits below descenders and Arabic dots (lower still under an Arabic word) and never moves the text. Each marked word carries `aria-invalid="spelling"` or `"grammar"`.
  - They are hidden while the caret is inside the word being typed, and appear once typing pauses (about 300 ms) or the caret leaves. Nothing pops up unasked.
  - **What is checked:** English spelling (British by default; Settings › Language & checking › English spelling, or `lang: en-US` in a document's frontmatter), Arabic spelling with and without vocalisation, and English grammar. Never checked: Qur'anic runs (recognised by their characters, ADR-0004), IJMES transliteration (words with ʿ ʾ, macrons or dots below), other scripts, code, URLs and Markdown marks. Plain Latin names (*Ibn*, *Taymiyya*) are unknown words until added to the dictionary.
  - Grammar suggestions are about grammar: no advice on style (title case, the Oxford comma, long sentences, "very good" → "excellent"), and nothing smart punctuation already does.
  - **The suggestions menu** opens on `Mod-.` (the issue at the caret), `F7` / `Shift-F7` (the next or previous issue, selected and scrolled into view, wrapping round the document) or a right-click on a marked word. It is placed against the word and names the kind ("Possible spelling mistake" / "Grammar suggestion", underlined in the kind's own pattern), explains it in one sentence, then lists the corrections under *Replace with* (set in the writing font) and *Ignore*, plus *Add to dictionary* for spelling. The menu scrolls within the available window height. The first action has focus; arrows, `Enter` and type-ahead work as in any menu; `F7` / `Shift-F7` move on from inside it; `Esc` returns to the text with the word still selected.
  - *Replace* is one undoable edit, the caret after the new text. A correction that would delete a Markdown mark is never offered. *Ignore* lasts for this document and session and writes nothing; *Add to dictionary* writes the word to the writer's own `dictionary.txt`, which they may also edit by hand.
  - Asked where there is nothing to find, the status line says so for a moment (*No spelling or grammar issues.*, *Nothing to suggest here.*, *Spelling and grammar checking are off.*), announced politely to screen readers.
- **Frontmatter:** shown in `text-secondary`; folded to one quiet line outside the caret, never rewritten.
- **No separate preview mode** and no *Copy as rich text* (ADR-0015): copying copies the Markdown source.

### 11.1 Zuhd mode (زهد) — focus mode

Zuhd mode is the name of the focus feature. It reflects the product's commitment to restraint and undistracted writing. It is a product metaphor; it makes no claim that a writing mode fulfils the spiritual practice.

| Context | Copy |
|---|---|
| Menu / Settings label | **Zuhd mode** |
| Description | Focus on the current sentence or paragraph. |
| Commands | Enable Zuhd mode · Disable Zuhd mode |
| Granularity setting | Focus on: Sentence / Paragraph (default: **Paragraph**, which suits long-form revision) |
| About note | Zuhd (زهد) inspires a quieter space for writing. |

- Command ID `editor.toggleFocus`, setting key `focus_mode`, shortcut `Mod-D`. Off until it's turned on, and on a phone the other way round (§20).
- Palette search aliases: focus, distraction-free, sentence, paragraph, zuhd, زهد.
- Inactive text uses `text-secondary` by default, never an opacity hack. Stronger dimming is a user choice with an easy reset: Settings › Writing › **Other text**: *Quiet* (`text-secondary`, the default) or *Faint* (`text-secondary` 45% of the way to the page, a measurable colour of about 2.3:1 in light and 3:1 in dark, below the text floor by the writer's choice; the hint says *Faint is harder to read*).
- Zuhd mode does not silently turn on typewriter scrolling or fullscreen; each is controlled separately.

### 11.2 The Basmallah opening

Every document opens with a centred Basmallah, drawn as a quiet calligraphic wordmark:

> بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ

It is **on by default** and can be turned off in Settings › Appearance (*Show the Basmallah opening*, key `basmallah_opening`). On a phone it's off by default (§20). The off switch exists out of respect for an open-source audience of any faith or none.

- **A presentation element, never file content.**
  - It is not written to disk, not in CodeMirror's editable text, and not counted, spellchecked or grammar-checked. Opening a file never creates an edit.
  - It is not a heading and not in the outline.
  - Saving and copying document text preserve the real source; the Basmallah itself can still be selected and copied, and copying it gives exactly the text above.
- **Typesetting:**
  - **A wordmark, not a heading** (author's request, 2026-10-19): Amiri's Basmallah ligature ﷽, the traditional composition with the long sīn, starting at 17px / 1.8 (about 195px wide) and scaling with the writing-size preference; `text-faint` colour (§9.4), so it sits back from the writing; `lang="ar" dir="rtl"`; centred in the reading column.
  - **Drawn from pre-shaped outlines** (ADR-0011): the ligature shaped by HarfBuzz with Amiri, every mark at its true height (`fonts/tools/build_basmallah.py` → `src/editor/basmallahInk.ts`). It is laid over the real text on the same baseline and advance box; the text stays in the page, transparent, and is what is selected, copied and read by screen readers. Selecting it shows `selection-background` behind the ink.
  - Always one line: in a narrow window at a large writing size it shrinks to fit the column instead of wrapping.
  - Half a body line of space above and one below; the writing surface’s own top padding is at most one body line, capped at 4vh on short windows. This keeps the opening compact while leaving room for every mark.
  - No decorative colour, ornament or image.
- **Placement:** it scrolls with the document and appears once, at the top. It stays visible in Zuhd mode while in view, without being sticky.
- **Deduplication:** if the document's first content block (after any frontmatter) is already a standalone Basmallah, the presentation element is suppressed, and it returns as soon as that block changes. The comparison is narrow and tested (`src/editor/basmallah.test.ts`):
  - the block is a paragraph, an ATX heading or a setext heading containing only the Basmallah; more text in the same block, a quote, a list item or code doesn't count
  - vocalisation, Qur'anic annotation marks, tatweel, alef wasla (ٱ for ا), whitespace and direction marks are ignored, the ligature ﷽ counts, and one trailing full stop or Arabic comma is allowed
  - there is no general religious-text detection, and the source is never changed.
- **Accessibility:** real Unicode text exposed once in reading order with Arabic language metadata; the drawn outlines are hidden from assistive technology. It grows with the writing size and keeps room for diacritics.

### 11.3 Typing aids

Two aids transform characters **as you type them**. Rule 3 of AGENTS.md ("save exactly what the writer typed") still holds, because each aid:
- acts only on the characters just typed, visibly, at the caret
- can be undone by pressing `Backspace` immediately, which restores the typed sequence; `Mod-Z` also works as a separate undo step
- never runs inside inline code, code blocks, frontmatter, URLs or link targets
- never runs on open, paste or save.

**Smart punctuation** (on by default; setting `smart_punctuation`):

| You type | In Latin text | In an Arabic run |
|---|---|---|
| `"` | “ or ” (by position) | « or » |
| `'` | ‘ or ’ (apostrophe ’) | ’ |
| `--` (inside a line) | – | – |
| `---` (inside a line) | — | — |
| `...` | … | … |

Dashes convert only after a non-space, non-dash character on the same line and never in a table row, so a `---` at the start of a line (a rule, frontmatter, a setext underline) stays Markdown. Arabic commas and question marks come from the Arabic keyboard layout and are never converted.

**Transliteration mode** (`Mod-Shift-T`, off by default; follows **IJMES**). While it is on, a small *Transliteration* indicator stays visible in the status line (it never fades), and these sequences convert:

| Type | Gets | Type | Gets |
|---|---|---|---|
| `a=` `i=` `u=` | ā ī ū | `A=` `I=` `U=` | Ā Ī Ū |
| `.h` `.s` `.d` `.t` `.z` | ḥ ṣ ḍ ṭ ẓ | `.H` `.S` `.D` `.T` `.Z` | Ḥ Ṣ Ḍ Ṭ Ẓ |
| `` ` `` | ʿ (ʿayn) | `''` | ʾ (hamza) |

- `=` reads as the bar of the macron. (`a-` was rejected: it collides with IJMES's own hyphenated particles, *wa-l-ʿilm*, *bi-llāh*.)
- The dot comes **before** the letter so that sentence ends ("Allāh.") never convert. An upper-case dot sequence directly after a letter doesn't convert, so abbreviations like A.H., U.S. and Ph.D. stay intact.
- A backtick right after a backtick stays a backtick, and a second backtick after a just-made ʿ turns the pair back into ` `` `, so inline code and fences still type.
- Sequences match only whole, just-typed keys (an ellipsis made by smart punctuation never supplies a dot), and keys restored by Backspace never convert again.
- IJMES writes th, kh, dh, sh and gh as two letters, so they need no sequences.

The table was chosen on 1.8M words of English and Islamic-studies prose (docs/spikes/transliteration.md).

A phone keeps these signs on other pages of its keyboard, so there the letters themselves stand over it (§20).

## 12. Chrome, status and motion

- Chrome (the status line and its *Search* button) may fade while typing. **Fading is optional** (a setting) and never applies to an element that:
  - has focus or is being used
  - shows a save failure, conflict or recovery notice; these stay until resolved.
- **Status line:** *Search*, *Files*, *Commands* and *Settings* at the start open the same palette (§6). Shortcuts appear on hover and focus. Hovering or focusing a group brings its labels up to secondary ink and the active button to primary ink. Pointing at the file details also brings them up to secondary ink. *More* holds scopes that do not fit (ADR-0025); file name · save state · reading time at the end, all in `text-faint` (§9.4) so they stay out of the writing's way. No word count (author's request, 2026-10-19); the reading time is derived from it. A passing message sits just before the file's details, so they never shift, and the *Transliteration* indicator after them. Save state is honest: *Saving…* from the first unsaved edit until Rust confirms the durable write, then *Saved*; *Not saved — [reason]* on failure, which stays (in `status-error`) until a save succeeds. Routine saves are not announced to screen readers; failures are, by their notice.
  - The filename has medium weight. Routine Saved/Saving… labels occupy one fixed-width slot, and reading time reserves space for a change of digit count; neither moves the filename on each save. A truncated filename exposes its full name on hover. *Search*'s shortcut hint and accessible shortcut follow `keybindings.toml`, including removal of a binding.
- **Notices** (failure, conflict, recovered text) sit in a row above the writing surface, never over the text, inside a `surface-panel` region with a `border-control` boundary; errors add a `status-error` edge. Each says what happened and how the text is protected, and offers its actions as buttons (§14). They never fade.
  - Long, unbroken filenames wrap within the notice; they cannot widen the page or push recovery controls out of the window.
- **Motion:** opacity and small transforms only, 120–180ms ease-out. All of it is removed under `prefers-reduced-motion`. Nothing animates while you type.

## 13. Keyboard and commands

`Mod` = Ctrl on Linux and Windows, Cmd on macOS. Every command has a stable ID, one canonical label, a Commands entry and a rebindable shortcut (`keybindings.toml`).

| Command ID | Label | Default |
|---|---|---|
| `file.save` | Save now | `Mod-S` (flushes pending changes; confirms visibly) |
| `file.new` | New file… | `Mod-N` (native save dialog, starting beside the open document, or Files' highlighted row; never replaces a file) |
| `library.newFolder` | New folder… | `Mod-Shift-N` (beside the open document, or in Files' highlighted folder) |
| `file.open` | Open… | `Mod-O` (native dialog) |
| `library.openFolder` | Open folder… | `Mod-Shift-O` (native dialog; the folder becomes the library) |
| `file.quickOpen` | Files | `Mod-P` (Search, narrowed to files) |
| `file.rename` | Rename… | `F2` (Files' highlighted row, else the open document) |
| `file.trash` | Move to trash | `Delete` on a file in Search (undoable; also from the menu and Commands for the open document) |
| `app.commandPalette` | Commands | `Mod-Shift-P` (Search, narrowed to commands) |
| `app.findAnything` | Search | `Mod-K`, and `Shift Shift` (two taps of Shift, fixed) |
| `view.toggleMarkdown` | Always show Markdown | `Mod-R` (a switch; the same name as the setting, §6) |
| `editor.toggleFocus` | Zuhd mode | `Mod-D` |
| `editor.toggleTypewriter` | Typewriter scrolling | `Mod-T` |
| `view.textBigger` / `textSmaller` / `textReset` | Bigger / Smaller / Default text size | `Mod-=` / `Mod--` / `Mod-0` |
| `view.cycleTheme` | Theme: System / Light / Dark | `Mod-Shift-L` |
| `check.suggestions` | Show suggestions | `Mod-.` |
| `check.next` / `check.previous` | Next / Previous issue | `F7` / `Shift-F7` |
| `check.toggleSpelling` / `check.toggleGrammar` | Check spelling / Grammar suggestions | none (switches in the Edit menu, Commands and Settings) |
| `app.settings` | Settings | `Mod-,` (Search, narrowed to settings) |
| `app.about` | About emotional | none (the Help menu, Commands, and Settings) |
| `view.fullscreen` | Fullscreen | `F11` |
| `editor.toggleTransliteration` | Transliteration mode | `Mod-Shift-T` |
| `format.bold` / `italic` | Bold / Italic | `Mod-B` / `Mod-I` |
| `format.strike` / `code` | Strikethrough / Code | `Mod-Shift-X` / `Mod-E` |
| `format.text` | Text | `Mod-Alt-0` |
| `format.heading1` / `2` / `3` | Heading 1 / 2 / 3 | `Mod-Alt-1` / `2` / `3` |
| `format.quote` | Quote | `Mod-Shift-.` |
| `format.bulletList` / `numberedList` | Bulleted list / Numbered list | `Mod-Shift-8` / `Mod-Shift-7` |
| `format.focusBar` | Go to the formatting bar | `F6` |
| `edit.find` / `edit.replace` | Find… / Replace… | `Mod-F` / `Mod-H` |
| `edit.findNext` / `edit.findPrevious` | Find next / Find previous | `F3` / `Shift-F3` |
| `edit.goToLine` | Go to line… | `Mod-Alt-G` (line, relative offset, percentage of lines, or line:column) |
| `app.guide` | Guide | `F1` (Help menu: the guide as a sample document) |
| `app.showMenu` | Show menu bar (Linux and Windows) | `Alt` / `F10` |
| `app.quit` | Quit (flushes pending saves first) | `Mod-Q` |

- **`Shift Shift`** opens Search over everything (as JetBrains' Search Everywhere): two taps of Shift within 400ms, each pressed and released on its own, with no other key between them (`src/core/doubleShift.ts`). Typing a capital puts a letter between the taps, so it never counts; neither does a held or repeating Shift, both Shifts together (a layout switch on some keyboards), Shift with Ctrl, Alt or Super held (the stick switches layouts with Alt+Shift), a mouse press during it (Shift+click extends a selection) or a key inside an input method's composition. It works in the text, the status line and the first screen, not behind another dialog or the lock view, nor in a dialog over Search; in Search it closes it. Like `Alt` for the menu it can't be rebound, because `keybindings.toml` takes only `Ctrl`/`Alt` chords and function keys.
- `Esc` closes the topmost overlay (in Search, an opened row first) and returns focus to where it came from.
- Search handles the file keys on a highlighted file or folder (`F2`, `Delete`, `Mod-N`, `Mod-Shift-N`). Choosing or creating a document closes Search and puts focus in the writing surface, including when Search was opened from the status line.
- WebKitGTK reports `Shift+Tab` as `Unidentified` with the code `Tab`; Search reads the code.
- Native menu items are disabled when their commands cannot run. Undo and Redo follow the current document's editable history, in the menu and Commands alike.
- **`keybindings.toml`** (Phase 5) changes shortcuts. Each line gives a command its shortcut, written as the menus show it (`"editor.toggleFocus" = "Ctrl+Shift+D"`; CodeMirror's `Mod-Shift-d` is read too); a command not listed keeps its own, and `""` leaves one without. It applies as soon as it is saved, everywhere at once: the editor, the menu's accelerators, Commands, the status line and the first screen.
  - A shortcut needs `Ctrl` or `Alt` with a letter, digit or punctuation key, or is a function key. Keys that edit or move through text (Backspace, Delete, Enter, Tab, Escape, Space, the arrows, Home, End, Page Up/Down, Insert), the clipboard's and the standard editing keys (`Ctrl+C`, `V`, `X`, `Z`, `Shift+Z`, `Y`, `A`) and `F10` (the menu) stay where they are. *Move to trash*, which works only in Files, may also take Delete with a modifier.
  - Undo, Redo and Select all keep their standard keys.
  - A shortcut given to one command is taken from the command that had it. One shortcut given to two commands in the file goes to neither: both keep their own.
  - A line that can't be used changes nothing, and Settings › Files & privacy says why, by line number. *Create keybindings.toml* writes a starting file listing every command with its shortcut, commented out; it never replaces a file.
- **No shortcut that edits text elsewhere may act on files.** `Mod-Backspace` deletes the previous word in every Linux text field, so *Move to trash* is `Delete`, and only in Files, on its highlighted row, once nothing follows the caret in its search field (changed 2026-10-18 from `Mod-Backspace`).
- Focus rings appear for keyboard navigation (`:focus-visible`) in `focus-ring`, ≥ 3:1.
- Tab order follows the visual organisation. Overlays trap focus while open and restore it on close (Bits UI handles this).
- Ordinary operations keep plain functional names: Open, Save, Rename, Undo, Search, Files, Commands, Settings. *Find…* is always the search in the document, *Search* the palette. Arabic terms are used sparingly and only where they carry meaning (Zuhd).

Opening or closing an editor panel preserves the reading row’s screen position when it still fits below the panel and the document can scroll far enough. At the document’s start, or when the panel would cover the row, normal scrolling keeps the text reachable.

Find… and line navigation use CodeMirror’s keyboard-accessible editor panels, with interface typography and semantic colours. Find offers case, word and regex options; replacements are explicit and undoable. Escape closes a panel before the editor’s pen-down action. Find compares Unicode-equivalent forms on a temporary copy and preserves Arabic marks. Find works in read-only documents; replacement does not. `Mod-D` and `Mod-Shift-L` retain Zuhd and Theme.

Find and Replace share a field column and two action columns. Search options stay together after Previous in keyboard order and wrap below it in narrow windows. Other matches have a neutral fill and thin boundary. The current match has the selection fill and a double-weight accent outline. Find shows a quiet field description explaining how to begin, whether a match exists, or what to try when none exists. Invalid regular expressions get a plain explanation, an error boundary on the field and `aria-invalid`; the message is its accessible description and a polite status region. Its find and replacement inputs follow the direction of their own text.

Go to line shows examples of the supported forms, including the zero-based column convention. Invalid or empty input keeps the panel open, identifies the field and explains that the position has not changed. The writer can correct it or press Escape. Surrounding whitespace in this navigation field is ignored; document text is never changed.

## 14. Writing the interface (copy)

- Plain, modest, specific. Say what happened and what to do next.
- An explicit **Save now** request gets a polite **Saved now.** only after the current revision is durably saved. Autosave stays quiet. That passing feedback clears on the next edit or document change. Asking to save a sample explains how to keep its text in a real file; asking to save a read-only file repeats its encoding explanation. Neither claims success.
- **Errors:** what failed, why (if known), and how the text is protected. Example:
  > Couldn't save "letter.md" — the disk is full. Your text is kept in recovery. **Try again** · **Save elsewhere…**
- Opening waiting recovery remains possible when its original file or folder has gone. Offer the existing Restore/Discard choice without creating anything; after Restore, use the existing missing-file or unavailable-folder notice and save actions.
- If recovery also failed, say “Your text is only in this window. Save it elsewhere before closing.” Keep the document open until saving or recovery succeeds; do not claim a recovery copy exists.
- **Suggestions:** "Possible spelling mistake" / "Grammar suggestion", one sentence of explanation, explicit actions (*Replace with …*, *Add to dictionary*, *Ignore*). Never "wrong" or "error" for grammar.
- Never judge the writer, their productivity, intentions or religious merit.
- New terms (like Zuhd) are added only when the feature exists, with a one-sentence functional explanation, used consistently. Stable command IDs and setting keys stay functional and English (`editor.toggleFocus`, `focus_mode`).

## 15. First screen and attention

- The app opens straight into writing: the last document, or a simple choice: *Open a folder…*, *Open a file…*, *New file…*.
- The first screen puts the file actions and **Guide** in one column under the app name, with shortcuts aligned at the end. On desktop, the drop hint sits below the actions.
- Word count is information, not a target. No streaks, scores, celebrations, nudges or unsolicited prompts.

## 16. Accessibility requirements

- Contrast as in §9.4. Visible keyboard focus everywhere.
- Every control has an accessible name; the visible label and the accessible name agree.
- Search's list and the suggestion lists use correct roles and selected states; Search and its field are named by their scope (*Search*, *Search settings*…), and a polite status says when the scope changes or nothing matches.
- Usable at 200% text size and application zoom without loss of content (prose reflows; wide tables and code may scroll on their own).
- Respect reduced motion and forced colours.
- Screen readers announce headings, diagnostics (on request) and save failures. Test with Orca on Linux, and later with VoiceOver and NVDA.
- **Checked automatically** (Phase 6): `pnpm a11y` reads the accessibility tree as Orca gets it (AT-SPI) in every screen and state, and fails on a control or dialog without a name, a missing heading, Search's rows that aren't options, Search or its field not named by its scope, tabs left in Search, an opened choice without a focused, checked radio button, or a save failure that isn't an alert. The writing surface is named by its file name. Headings drawn in capitals (About's) carry their name as written, since WebKit hands the transformed text to screen readers. What Orca says aloud is still a manual check.

## 17. Gestalt rules

| Principle | Rule |
|---|---|
| **Proximity** | A setting's label, control, explanation and error sit closer to each other than to the next setting (8px within, 24px between). Diagnostics sit near their text; filenames sit beside their paths. |
| **Similarity** | Controls with the same role share shape, type, spacing and behaviour. A destructive action never looks like the default action. |
| **Common region** | Each overlay has a clear boundary. A container is added only when its boundary conveys a relationship. |
| **Continuity and alignment** | Prose shares one reading edge; marks hang in the gutter; indentation shows directory nesting. RTL content aligns logically within the app's interface direction. |
| **Figure and ground** | The active document and the foreground overlay are clear through placement, restrained surfaces and focus, not heavy shadows. Popovers use `surface-editor` with a `border-control` boundary and a restrained shadow. No "paper card" on the writing canvas; the canvas stays continuous. |

## 18. Design review

Every new or changed screen answers five questions before it merges:

1. Is the most important content, or the current recovery action, apparent?
2. Can the writer tell the current file, mode and relevant action?
3. Do proximity, alignment and grouping show what belongs together?
4. Do keyboard order, accessible names and semantic structure match the visible organisation?
5. Does it hold up at narrow and wide widths, in both themes, with RTL/mixed content and enlarged text?

It is also checked against [docs/specimen.md](docs/specimen.md) at content widths of **640, 1280, 1920 and 2560 px**, in a short window, and at increased zoom, both in the real Tauri app and in the visual-regression suite.

## 19. The ink stick

On the stick the app is the whole screen (os/PLAN.md). The same principles hold; these are the differences.

- **First screens:** Setup, Unlock, Finish setup and the trouble screens share one frame: the ﷽ wordmark in `text-secondary` above one centred column, with *Power off* as a quiet button below. Wrong passphrases get a calm sentence, never a countdown or lockout.
- **The lock view** is the Unlock screen titled *Locked*, drawn over everything. Focus starts in the passphrase field; nothing behind it takes keys.
- **The status line** ends with the battery and a 24-hour clock in faint text, and fades with the rest of the quiet chrome. A low battery is a notice that stays until the battery charges.
- **Commands:** *Power off* takes Quit's place and key (`Ctrl+Q`), beside *Lock*, *Suspend* and *Restart* in the File menu and Commands. Commands that need another app, a file outside the library or a window manager are left out rather than shown disabled.
- **Settings › This stick:** keyboard layouts are chosen and then applied with one button, because applying restarts the app; everything else there applies immediately, like the rest of Settings.
- **First-screen styling:** setup, unlock and lock share the writing page’s surface and a 195px Basmallah wordmark, quiet headings, 24px between form groups and 8px within fields. Inputs and selects use the page surface with a clear control boundary; selects retain native keyboard semantics. Feedback reserves two lines so ordinary busy, strength and wrong-passphrase messages do not recenter the form. Longer messages may grow rather than being clipped.
- **Startup** stays blank until the first gate screen has its labels and fonts. Display scaling and fullscreen geometry are set before the window appears; no animation or minimum splash duration delays it. The preparing screen accepts no input and is excluded from the accessibility tree; its intended field gains focus when it becomes ready. Startup failures remain visible.
- **Shutdown:** *Power off* and *Restart* (and `Ctrl+Q`) put up the farewell at once: the first-screen frame with only the wordmark and *Powering off…* or *Restarting…*, no buttons and no animation. Nothing behind it takes keys. It covers the save and stays at least 600ms, so it reads as a screen rather than a flicker, until the session ends; the console after it is empty (no wall message). If the computer is still on 20s later, the farewell steps aside and a notice says so.
- **Carets:** the editor's caret blinks and rests as on the desktop (§11); field carets, as on the unlock screen, are steady. Nothing on screen moves while the writer pauses, which also keeps the laptop cool and its fan quiet.
- **The pointer** starts hidden, stays hidden for keyboard-only use, and returns when the mouse moves. It hides again while the writer types.

## 20. On a phone

The phone app (ADR-0022, ADR-0027, ADR-0030, ADR-0031, ADR-0033) is the same writing page on a small screen. The principles hold, and these are the differences. Where people know a thing from the phone's own Notes, it works as it does there.

- **The page** has a plain margin of 20px, because the desktop's gutter would take a quarter of the screen. A list or quote mark indents its own line. A heading's marks are in sight only while its line is written on, and hang in the margin as far as it goes. A text begins right under the line over it, unless its writer has turned the Basmallah on (§11.2): on a phone it's off.
  - **Two paragraphs** are 0.6 of a line apart, and not a whole one as on the desktop. The space around a heading that runs right up to its text follows (§8.4). A blank line that's written on, and one after another, is a whole line.
  - **Arabic is as large as the Latin letters beside it:** 1.25 times the size of type in Duo and 1.17 in Serif, and Qur'anic runs 1.3 and 1.22. Every row of a paragraph that reads from the right is 1.7 times that size, and of a heading 1.6, whether there are marks in it or not. Among Latin letters a row grows by a pixel for a word with marks, and by more for a Qur'anic one.
  - **The caret** is as tall as the letters of its line, after a word of Arabic too. It and the page keep their place while one types, whatever the script.
  - **Zuhd mode is on** and lights the paragraph (§11.1), until its writer turns it off. A text of one paragraph looks the same with it.
  - **Typewriter scrolling** leaves the line that was tapped where it is, or whoever mends a word would lose it with the first letter. New lines go down from there to 42% (§11), or stay where they are if that's lower, and then the paper moves. Whoever writes on at the end has the line brought to 42% as the keyboard comes.
  - **Return** starts a paragraph (§11), and Backspace right after it closes only the gap: the caret stays on the new line. That's how an address and a verse are written, because a phone's keyboard has no Shift-Return. In a paragraph that has lines, Return adds one, and on an empty line it begins the next paragraph. On an empty item it ends the list.
- **The line over the page** is 44px on the page's own paper, and what scrolls under it fades within 14px. `‹` stands at the left in `text-secondary`, and the three drops of the app's name at the right in `accent`. A received text has the word *Edit* beside them. There is nothing at the foot, and nothing anywhere says that a text is saved.
  - **The text's name** stands beside `‹` in 14px `text-secondary` once its first line has gone under the edge, and leads back as `‹` does. Before that the first line itself says which text it is. The name is that line as it's drawn, without marks or a link's address. A print goes by its file's name without `.md`, so its name is always there, and an earlier version has the time it came beside it.
  - **While somebody writes** *Done* is where the drops were, and `Aa` in `text-secondary` where `‹` was. The phone's own clock and signs go. The page keeps their room, so no line moves.
- **What a line is and how its words look** (`Aa`) is a row of 44px over the keyboard, on the page's own paper: *Title*, *Heading*, **B**, *I*, and a sign each for a list, a numbered list and a quotation. They're in `text-secondary`. What the line is, or the next letter will be, is in `text-primary` with a 2px `accent` line under it, and what can't be used there is `text-faint`. `Aa` is in `accent` while the row is open, a second tap closes it, and it goes with *Done*. On its side a phone has two or three rows of the text left over its keyboard, so there this row lies in the line over the page, between `Aa` and *Done*, and so do the letters of transliteration.
  - **It writes Markdown** (`#`, `##`, `**`, `*`, `-`, `1.`, `>`), and the page shows that as always.
  - **Bold and italic** work as in any other app: *B* is lit, and what's typed next is bold. The words are drawn so while they're typed. Their marks are written when they end, with *B* again, with Return or when the caret goes elsewhere, so that the keyboard can still correct them. *Bold* and *Italic* in the phone's own menu do the same. Bold words stay bold as they're changed, and no edit leaves a stray `**` in them. Backspace right behind them takes their last letter, and not a mark.
- **The contents** lie to the left of the page. They come with `‹`, with a finger from the left edge or with Android's way back, slide in within 240ms, and go back the same way when a text is tapped.
  - **At the top** is the app's name, 30px, and under it a row with *All*, the folders by name, and *Recently Deleted* if there's something in it. *New folder* stands in `accent` at the far end, and the name is typed right there. The row runs on sideways, and isn't there before there's a text or a folder.
  - **A text is one row,** at least 48px high: its name in the writer's own font, at 0.85 of the page's size and on two lines at most, and its date in 14px `text-secondary`. Arabic in a name is set as on the page, and a name on two rows begins on the side it reads from. The one that's open lies on `surface-panel`. What the stick printed follows under *From the stick*, with the folders within its folder in quiet ink.
  - **A row gives way to the left** under a finger, with *Delete* behind it in `action-destructive` on `surface-selected`. After a short way it stays like that, to be tapped, and a tap anywhere else only puts the row back. Past three fifths of the width *Delete* stands on `action-destructive`, and letting go deletes. The row's place closes within 320ms.
  - **Holding** a text, or a folder's name, opens the sheet about it, and it lies on `surface-selected` meanwhile. The sheet has its name at the top. A text has *Share*, *Copy*, *Delete* and its folder there, and a folder *Rename* and *Delete*. The texts of a folder that's deleted are in none. One that the stick has too can't be changed here, and the sheet says so.
  - **At the foot,** under the thumb, are the search field and the pen that begins a text, in the folder that's in view. What's found begins at the top, in sections whose order never changes: first what goes by those words, then what has them in it, with the line they're in under its name. A tap opens it with those words in the middle of the page, on the ground of a match (`surface-match`), which goes with the first tap there. The search is still there when its writer comes back. Whoever begins to scroll is done typing, so the keyboard goes.
- **The sheet** behind the drops is one level, and the page stays in sight over it, neither dimmed nor moved. It takes no more than three quarters of the page. In a wide window it's 480px and stands at the right.
  - **What can be done with this text** is a line of words in `accent`: *Share*, *Copy*, then *Undo* and *Redo* when there's something to undo, which leave the sheet open and bring their change into sight. *Delete* is apart at the far end in `text-secondary`.
  - **What belongs to it** follows: which text it's a copy of, or that it's exact; its folder, with *New* for another; and the versions of a print. Under a rule is what holds for every page: the font, Zuhd mode, typewriter scrolling, transliteration mode and the Basmallah.
  - **A row has all its values,** at the right of its name, or under it where there's no room. The chosen one is in `text-primary` with a 2px `accent` line under it, at the same weight, so choosing moves nothing.
  - **Zuhd mode shows itself while it's chosen,** on what's in sight of the page over the sheet, although the pen is down. It goes with the sheet.
  - **It closes** with a tap on the page or its bar, with Android's way back, or pulled down.
- **What the app has to say** stands in a small slip over the foot of the page, 14px, only while it's said. What confirms goes after four seconds, or eight if it can be undone there (*Deleted*, with *Recover* beside it). What failed stays until it's seen, and words that can't be saved stay on the page with *Try again* until they are.
- **What the phone decides is left to it.** Light and dark, high contrast and the size of type follow the phone. A page grows up to 2.6 times, and what stands around it up to 1.5, so that the page keeps its room.
- **A finger feels five things:** another value is chosen, what it rested on has more to show, what it holds goes away once it lets go, a print has arrived, a save has failed.
- **The keyboard** comes only to a page or a field that was tapped, and never covers the line being written. Putting it away puts the pen down (§11): a second later the caret goes, and the page reads as a whole. The second is for a writer who only switches to another keyboard, and there are three after another app. The pen stays with text that's chosen, because its writer may only want to see more of the page. The keyboard helps as in any other app: with a capital at the start of a sentence, a full stop for two spaces, and its corrections. A word that has a vowel mark of Arabic or a letter of transliteration in it isn't corrected. A corrected word gets the curly apostrophe that typing gives (§11.3).
- **The letters of transliteration** (`ʿ ʾ ā ī ū ḥ ṣ ḍ ṭ ẓ`) stand in one row over the keyboard while somebody writes, if *Transliteration mode* is on. It's off until then. They're 19px in the writer's own font and `text-secondary`, ʿ and ʾ larger, in a row of 44px without a ground or a line. They come softly once the keyboard is there, and give their place to the row of `Aa` while that's open. One that's tapped right after its plain letter takes that one's place, and its case: H and then ḥ is Ḥ.
- **An empty page** has the pen lying where the first word will go, drawn as the caret is, and says nothing.
- **While Android starts the app,** the screen is the page's own colour with the icon's drop of ink on it. Then the page is there, with no other colour in between.
- **A tap** puts the caret where the finger is, and that block shows its Markdown. Below the text it goes to the end, where one writes on. In a received text, which can't be written in, a tap changes nothing.
- **A tap on a link** opens it in the phone's browser or mail app while the pen is down, in a received text too. With the pen up it's a tap like any other. So it always is on a link to a place in the text or to a file, which leads nowhere here.
- **A tap on the iPhone's clock** goes to the top of the page, or of the contents. However far that is, only the last screen of the way glides by, and nothing does under reduced motion.
- **Choosing text** is the phone's own: a long press, its handles and its menu, with Apple's *Writing Tools* in it on an iPhone that has them (ADR-0032). The page stays as it's drawn meanwhile, with its Markdown out of sight. A drawn table has no words to choose, so there a long press is a tap.
- **Sharing** (ADR-0028) brings up the phone's own list of apps, which the writer knows, and draws nothing of its own. An app that sends messages gets the words on an iPhone, as somebody reads them: no marks, dots for a list, and a link's address in brackets after the link. Every other app gets a file that goes by the text's first line, and on Android all of them do. Afterwards the app says nothing, because only the other one knows what came of it. It speaks up only when there was nothing to hand over, and says why.
- **The page changes in one step,** once the words on it are saved. If they can't be, it stays.
- **Android's way back** goes one step at a time: out of a search, a sheet or the keyboard, then from the page to the contents. From there it leaves the app, as anywhere else.
