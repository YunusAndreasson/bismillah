# 0026 — The name emotional, and blue ink

- **Status:** Accepted
- **Date:** 2026-12-23
- **Replaces** the green accent (DESIGN.md §9, 2026-10-18) and the caret icon (§7, 2026-11-03)
- **Amended:** 2026-12-24 (author's request: one word is easier to remember). The app is **emotional** in every sentence too. Until then a sentence said *emotional ink*.
- **Amended:** 2026-12-24 (author's request: "something more refined"). The wordmark is a dictionary's headword in a light book face, drawn from outlines of Source Serif 4. It was set in Bismillah Duo, the app's typewriter face.
- **Amended:** 2026-12-25 (author's request: "the name should be emotional"). The iPhone app's ID at Apple is `ink.emotional.app`, and the file Xcode makes is called emotional too. Nobody had the app yet, so nothing is looked for under the old name, and Apple never lets the ID change once a build has been sent.

## Context

The author renamed the app: what it stands for is writing that a person felt, set against text that was generated. Its image is ink. Ink runs, smudges and dries where the hand stopped, and generated text has never been wet.

Some names are contracts rather than words. Settings, recovery copies, encrypted sticks and installed packages are found by the old name, and changing it there could cost a writer their text.

## Decision

**What people see is new.**

- The app is **emotional**, always lowercase. Where it can be drawn, its blue dots mark it as a name. In plain text, a message in which the bare word would read as a feeling ("emotional couldn't start") says "the app".
- The wordmark is `e·mo·tion·al`, the word as it is said and as a dictionary prints it, with three dots of blue ink between its parts. No two dots are alike. Early Qurʾan scribes used coloured dots in the same way, to show how a word is pronounced.
- The icon is one drop of blue ink on paper, with the one speck it threw.
- The accent is ink blue, and the neutrals lean towards it: blue-black ink on the same warm page, and a blue-black night. DESIGN.md §9 has the values. `fonts/tools/build_ink.py` draws the wordmark and the icon.
- The stick is **the ink stick**.

**What the computer uses stays `bismillah`:** the command, the package and `--version`; the settings, data and recovery folders; the app identifiers and window class; the stick's partition labels, tokens and helper; the theme id, `BISMILLAH_*`, sockets, log prefixes, crate names and the repository. Nobody's settings, recovery copies or stick need to be moved.

**The ﷽ stays.** The Basmallah opening and the stick's wordmark are what they were (ADR-0008), so a page still begins with the old name.

Older ADRs and audits keep the name they were written with.

## Consequences

- One product has two names. `git grep bismillah` finds many correct uses, so a new visible sentence says emotional and a new path or label says bismillah.
- The desktop entry keeps `bismillah` as a keyword, so a launcher still finds the app by the old name.
- A colour theme of the writer's own keeps its colours. One that relied on the default green for a colour it left out now gets blue.
- The macOS and iPhone labels can only be checked on the author's Mac.
