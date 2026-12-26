# 0029 — The phone's menu

- **Status:** Superseded by [0030](0030-a-page-and-its-contents.md), once the author had it on their iPhone.
- **Date:** 2026-12-26
- **Changes** [0027](0027-writing-on-the-phone.md) and [0028](0028-sharing-from-the-phone.md), which put everything in *Search*. The desktop's Search stays as [0018](0018-one-palette.md), [0020](0020-search-refined.md) and [0025](0025-search-entry-points.md) have it.

## Context

Once the app was on their iPhone, the author asked for a better menu: what's seen first, the sizes of the type, what stands near what, how to handle so many items, whether *Search* is the right name, and that it shouldn't be intrusive.

The phone's Search was the desktop's palette on a small screen: one list of up to 25 rows, over four fifths of the page. Texts, commands and settings looked the same, their headings were weaker than the rows, and what can be done with the text on the page lay below the fold. A setting named only its value now, so a tap went to a value one couldn't see.

On the desktop one types two letters and the list shrinks to what's wanted. On a phone the keyboard takes half of the screen, so one reads and taps, and every row that isn't wanted is in the way.

## Decision

- **The button says *Menu*.** It holds what can be done with this text, the other texts and the settings. *Texts* names only a part of that, *More* names nothing, and *Search* names a way to find things that one seldom needs here. Searching is a field in the menu.
- **It opens small, at the foot of the page, and the page stays as it is,** neither dimmed nor moved. With many texts it covers about two fifths of the screen, and in a new app a fifth. A tap on the page closes it, and so do a pull downwards, the phone's back gesture and *Close*, which stands where *Menu* stood.
- **It has three groups, told apart by where they stand and by their ink.** First what can be done with this text: words in blue on one line, with *Remove* at the far end in quiet ink. Under a thin rule are the last three texts other than this one, in the darkest ink, with quiet dates. Last, in quiet ink on one line, are the ways to all the rest: *Your texts*, *From the stick* and *Settings*. A way that would lead to nothing new isn't shown.
- **What's rare is one level down,** in the menu's own place and under a title. *Back* stands there where *Close* did. The stick's texts have a list of their own, and don't mix with the writer's.
- **A setting shows all its values,** and a tap chooses one. The chosen one is in full ink with a line under it.
- **Undo and Redo leave the menu open,** because one looks at the page and does it again.
- **The field finds everything from anywhere in the menu:** texts, what can be done, settings by their values too, and removed texts. What's found begins at the top, in sections whose order never changes, so nothing jumps while one types.
- **No icons.** Each of these has a short word, which is read sooner than a small drawing is guessed.

## Consequences

- Removed texts, the sample and pairing take one tap more than before, and no scrolling.
- The phone's menu no longer looks like the desktop's Search. They still find things with the same code (`src/core/fuzzy.ts`).
- The menu covers the last lines of the page, so Undo and Redo bring their change to where it can be seen.
- `src/mobile/menu.test.ts` has what's shown when, `pull.test.ts` the pull, and the phone's suites open and leave every part of it. How it feels under a thumb is for the iPhone.
