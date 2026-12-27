# Architecture Decision Records

Short records of decisions with lasting consequences. Each one says what was decided, why, and what it costs.

- Number them sequentially and never reuse a number.
- To change a decision, write a new ADR that **supersedes** the old one and update the old one's status. Don't rewrite history.
- Keep them short: one screen is ideal.
- Until Phase 1 code exists, an ADR may be amended in place with a dated `Amended:` line. After that, supersede it. (Phase 0 spike code doesn't count; Phase 0 results were recorded as amendments.)

| # | Title | Status |
|---|---|---|
| [0001](0001-stack.md) | Tauri 2 + Svelte 5 + CodeMirror 6 + Bits UI | Accepted |
| [0002](0002-visible-markup-editing.md) | iA-style visible-markup editing with a separate preview | Superseded by 0012 |
| [0003](0003-offline-boundary.md) | Offline boundary and privacy claims | Accepted; links superseded by 0015 |
| [0004](0004-spelling-and-grammar.md) | Spelling and grammar engines | Accepted; Apple's tools on an iPhone excepted by 0032 |
| [0005](0005-extensibility.md) | Declarative themes first; executable plugins deferred | Accepted |
| [0006](0006-file-safety.md) | File-safety contract (amanah) | Accepted |
| [0007](0007-typography-foundation.md) | Initial font set and writing profiles | Accepted |
| [0008](0008-basmallah-opening.md) | Basmallah as a presentation element | Accepted; off by default on the phone since 0030 |
| [0009](0009-desktop-only.md) | Desktop only | Accepted; mobile sentence superseded by 0022 |
| [0010](0010-typing-aids.md) | Typing aids: smart punctuation and transliteration mode | Accepted; on the phone 0031 |
| [0011](0011-arabic-mark-rendering.md) | Arabic mark rendering in WebKitGTK | Accepted |
| [0012](0012-live-preview.md) | Live preview: Markdown shows in the caret's paragraph | Accepted; Copy as rich text superseded by 0015 |
| [0013](0013-appliance-os.md) | Appliance OS: bismillah on a bootable stick | Accepted |
| [0014](0014-stick-stays-on-debian.md) | The stick stays on Debian | Accepted |
| [0015](0015-nothing-handed-on.md) | Nothing is handed to other apps | Accepted; the phone app excepted by 0028 and 0033 |
| [0016](0016-three-panels.md) | Files, Commands and Settings: three panels in place of the tree and the dialog | Superseded by 0018 |
| [0017](0017-published-stick.md) | A published stick image, and one command that installs or updates a stick | Accepted; hosting pending |
| [0018](0018-one-palette.md) | Search: one palette for files, commands and settings | Accepted, amended by 0020 |
| [0019](0019-formatting-bar.md) | A formatting bar over the selection | Accepted |
| [0020](0020-search-refined.md) | Search: a lighter palette, measured against Notion | Accepted |
| [0021](0021-print-to-phone.md) | Print to Phone: the stick's only way out | Accepted |
| [0022](0022-phone-app.md) | A phone app on Tauri | Accepted |
| [0023](0023-sealed-prints.md) | Sealed prints | Proposed |
| [0024](0024-macos-release.md) | A macOS release: a signed, notarized disk image | Accepted; not built yet |
| [0025](0025-search-entry-points.md) | Direct access to Search and file creation | Accepted |
| [0026](0026-emotional.md) | The name emotional, and blue ink | Accepted |
| [0027](0027-writing-on-the-phone.md) | Writing on the phone | Proposed |
| [0028](0028-sharing-from-the-phone.md) | A text can be shared from the phone | Accepted; what a message gets, 0033 |
| [0029](0029-the-phones-menu.md) | The phone's menu | Superseded by 0030 |
| [0030](0030-a-page-and-its-contents.md) | A page and its contents, on the phone | Proposed; amended by 0033 |
| [0031](0031-from-the-first-word.md) | The phone's page from the first word | Proposed; amended by 0033 |
| [0032](0032-apples-writing-tools.md) | Apple's Writing Tools stay on the iPhone | Accepted |
| [0033](0033-what-people-know-from-notes.md) | What people know from Notes, on the phone | Proposed |

## Template

```markdown
# NNNN — Title

- **Status:** Proposed | Accepted | Superseded by NNNN
- **Date:** YYYY-MM-DD

## Context
What forces are at play? What problem needs deciding?

## Decision
What we will do.

## Consequences
What becomes easier, what becomes harder, and what we must now test or maintain.
```
