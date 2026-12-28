# 0032 — Apple's Writing Tools stay on the iPhone

- **Status:** Accepted (the author's decision)
- **Date:** 2026-12-26
- **Narrows** what [0004](0004-spelling-and-grammar.md) says about generative AI, on an iPhone alone. The app still has none of its own.

## Context

On an iPhone that has them, Apple's *Writing Tools* stand in the menu over chosen text, in every app. They proofread, rewrite or summarise it if they're asked to. 0004 allows nothing that does this to the writer's text. An app can keep them away from its page ([Apple's session](https://developer.apple.com/videos/play/wwdc2024/10168/)), and that was the suggestion.

## Decision

Apple's rewriting is fine. The app leaves *Writing Tools* as the phone has them, like its keyboard.

## Consequences

- **What's given to them can leave the phone.** Apple says that it may send a request to servers of its own, and that nothing is kept there ([Apple Intelligence & Privacy](https://www.apple.com/legal/privacy/data/en/intelligence-engine/)). WebKit gives them more than the chosen words: the paragraphs those stand in, and for some of the tools the whole page (`contextRangeForSession` in its `WritingToolsController.mm`). The app has no part in that and can't see it. PRIVACY.md says so.
- **A new text goes in whole,** over the chosen one and in one step. The app holds nothing of it back, not even where the old words had vowel marks or letters of transliteration, because `corrections.ts` is only for what a keyboard changes unasked. One *Undo* brings every mark of the old text back. That was tried in the phone app on the Linux machine, in WebKit, with words within a line and with a text of another number of paragraphs. The panel itself is for the iPhone to show (mobile/PLAN.md, *What only a real phone can prove*).
- The app itself still writes, rewrites and summarises nothing, on a phone as elsewhere, and still asks the phone not to finish one's sentences ([0031](0031-from-the-first-word.md)).
