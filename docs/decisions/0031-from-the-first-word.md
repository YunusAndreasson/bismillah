# 0031 — The phone's page from the first word

- **Status:** Proposed. The author chose these on 2026-12-26, among ideas for what somebody new should notice first, and reviews them on their iPhone.
- **Date:** 2026-12-26
- **Changes,** for the phone alone: whether Zuhd mode is on (DESIGN.md §11.1), how transliteration is typed ([0010](0010-typing-aids.md)), and that the keyboard corrects nothing. The sheet of [0030](0030-a-page-and-its-contents.md) has one row more. The desktop and the stick stay as they are. **Changed by** [0033](0033-what-people-know-from-notes.md): the line that's tapped stays where it is when somebody writes there, and Backspace right after Return closes only the gap.

## Context

Somebody who opens the app for the first time sees an empty page, as in any app for notes. What sets this one apart was off or out of sight. Zuhd mode was a row in the sheet. Arabic was smaller than the Latin letters beside it. A phone's keyboard has no ʿ and no ḥ. And a slip that every other app mends stayed on the page, because the editor asked the keyboard to leave it.

The author also found the space between two paragraphs a little too large, and wants the typing itself to be polished.

## Decision

- **Zuhd mode is on,** and lights the paragraph. With one paragraph there's nothing to dim, so it first shows when the second begins. *Done* brings the whole page back.
- **Arabic is as large as the Latin letters beside it,** 1.25 times the size of type in Duo and 1.17 in Serif. A paragraph of it has rows as high as its marks need.
- **Nothing moves with a letter or a mark.** The height of a row comes from its line and not from the words in it. The caret is as tall as the letters of its line everywhere, where it used to grow by half after a word of Arabic, and to shrink again with the space. Typewriter scrolling goes by that caret, so the page stands still too.
- **Two paragraphs are 0.6 of a line apart** instead of a whole one. The file has the same blank line as on the desktop.
- **The letters of transliteration stand in a row over the keyboard,** once *Transliteration mode* is on in the sheet: `ʿ ʾ ā ī ū ḥ ṣ ḍ ṭ ẓ`. It's off at first, because most people don't need them and the row takes room from the page. The desktop's sequences (`.h`, `a=`) would take a phone's keyboard to its second page and back for each letter. Right after its plain letter, one from the row takes that one's place, and its case, so H and then ḥ is Ḥ.
- **The phone's keyboard corrects words,** as it does in any other app and as its owner has set it. A word with a vowel mark of Arabic or a letter of transliteration in it stays as it was typed, and only what comes after it goes in. The app itself still changes no word, and still asks the phone not to finish one's sentences ([0004](0004-spelling-and-grammar.md)).

## Consequences

- AGENTS.md's third rule names the keyboard's corrections, and what they may not touch.
- **The app sees what a keyboard changes, and not why.** So a suggestion that's tapped for a word with marks is refused as well. One that differs only in the word's last mark, from a keyboard that holds words open, passes.
- **What the iPhone's own keyboard does is for the iPhone to show.** Here it was tried with Google's keyboard on Android's emulator, touched key by key, and with the suite's own, which corrects words on purpose.
- In a WebView before 126, a correction that comes together with Enter leaves a line break and not a new paragraph, as other keys do there (mobile/PLAN.md, M5).
- The settings have new names on the disk, `lit` and `transliteration`. Every file from before said that Zuhd mode was off, though nobody had chosen that.
- Somebody who taps the blank line between two paragraphs and writes there sees it grow to a whole one with the first letter. After Enter it's a whole one from the start, so that nothing moves.
- The desktop's caret still changes its height beside Arabic. The same code would mend it there, as a change of its own.
- `corrections.test.ts`, `letters.test.ts` and `gaps.test.ts` have the rules, and the phone's suites have them in the real app: the lit paragraph, the caret and the page that stay where they are, the row, and a keyboard that corrects.
