# 0027 — Writing on the phone

- **Status:** Proposed. The author asked for emotional on phones on 2026-12-24, and reviews this once a build runs on one.
- **Date:** 2026-12-24
- **Builds on** [0022](0022-phone-app.md), which made the phone app a reader of the stick's prints. Its screens are other ones since [0030](0030-a-page-and-its-contents.md): Search is the contents and a sheet over the page, and the quiet line with its *Saved* and *New* is gone

## Context

The phone app could show what the stick printed, and its milestone M5 (mobile/PLAN.md) would have let a writer edit those texts. The author now wants the writing app itself on phones, for people who may never own a stick. So it has to begin with an empty page and hold texts that were written there.

Such a text differs from a received one in what a loss costs. The stick holds the master copy of everything it prints, and a text written on the phone is nowhere else.

## Decision

- **The app opens on the page it was left on, or on an empty one.** Search lists the writer's own texts under *Texts* and the prints under *From the stick*.
- **A received text can't be written in, and its bytes stay as they came** (ADR-0022). *Edit a copy* makes one of the writer's own texts from it, which says what it's a copy of and is never called *Exact*. A newer print of the same text doesn't touch the copy.
- **Saving keeps the desktop's contract** (ARCHITECTURE.md §5): exactly the words that were typed, a durable write before *Saved*, and a failure that stays on the screen, with the page, until it's resolved. Both apps read and write a text's bytes with one crate, `bismillah-text`, which moved out of `src-tauri`, and both save through `DocumentSession`.
- **Nobody names a file on a phone.** A text goes by its first line. On the disk it's a Markdown file under an ID that Rust makes, so nothing the writer types becomes a path.
- **A removed text can be put back for 30 days,** from Search. The days go by the phone's clock, like those of the desktop's recovery copies, so a clock set a month ahead ends them early.
- **The reader's quiet line stays,** with one button more at its end: *New*, which reads *Done* while the keyboard is up. The keyboard comes only to a page or a field that was tapped.
- **Left out for now:** spelling and grammar, the formatting bar, transliteration, and finding words within a text. (Since [0030](0030-a-page-and-its-contents.md) Search finds the words in every text and opens it there, and since [0031](0031-from-the-first-word.md) the letters of transliteration can stand over the keyboard.)
- **How a text leaves the phone** was left to the author here, and is [0028](0028-sharing-from-the-phone.md) since 2026-12-25: its writer shares it.

## Consequences

- **Whoever loses the phone loses what they wrote on it** and never shared. Backup is off on Android, which cost nothing while the stick held every text.
- The keyboard belongs to the phone. What it suggests, learns or sends is out of our hands, and PRIVACY.md says so.
- A change in `src/editor` now reaches the phone as well. `pnpm mobile:host` runs the phone app's suites on the Linux machine, in the engine that iPhones use and without Android's tools.
- That computer has no phone's keyboard, and the emulator has only Google's. M5 is accepted only when vocalised Arabic typed on the iPhone gives the expected bytes.
