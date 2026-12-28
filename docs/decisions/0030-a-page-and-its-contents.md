# 0030 — A page and its contents, on the phone

- **Status:** Proposed. The author asked for it on 2026-12-26, left the choices to us, and reviews it on their iPhone.
- **Date:** 2026-12-26
- **Supersedes** [0029](0029-the-phones-menu.md). **Changes** the screens of [0027](0027-writing-on-the-phone.md), whose rules for texts and saving stay, and for the phone alone the default of [0008](0008-basmallah-opening.md). The desktop and the stick stay as they are. **Changed by** [0031](0031-from-the-first-word.md): Zuhd mode is on until it's turned off, and the sheet has *Transliteration mode* as well. **And by** [0033](0033-what-people-know-from-notes.md): *Aa* beside *Done*, a list whose rows are swiped and held, folders that are made and renamed there, and the open text on a quiet ground instead of beside a drop.

## Context

With 0029's menu on their iPhone, the author asked for less. *Saved* can be taken for granted. *Menu* and *New* are too loud. One should see which text is open, and find one among many. The Basmallah should be a choice, and off at first. The clock could go, and a finger should feel something now and then. The app shouldn't do again what the phone does, nor explain itself, and people should know it from the apps they use already.

Those apps agree. The way back is at the top left, everything else about a text is behind three dots at the top right, what's new and what's searched for is under the thumb, and none of them says *Saved*. Apple's Notes leaves the bar over a note empty, because [the first line says what it is](https://developer.apple.com/design/human-interface-guidelines/toolbars), and Bear shows the title there once that line has scrolled away.

## Decision

- **The page has two signs over it,** `‹` at the left and three drops at the right. The drops are the ones in the app's name, in ink, because [a faint button isn't found](https://www.nngroup.com/articles/contextual-menus-guidelines/). There is nothing at the foot.
- **While somebody writes there's only *Done*,** and the phone's clock goes too. Apple advises against hiding it for good, but not [while a task asks for quiet](https://developer.apple.com/design/human-interface-guidelines/going-full-screen). It comes back with *Done*, and no line of the page moves.
- **The text's name stands beside `‹` once its first line is out of sight.** Until then that line says it, larger, right below. A print goes by its file and not by its first line, so its name is always there.
- **Nothing is said of a save that succeeds.** One that takes longer than three seconds is, and one that fails stays on the screen with its page and *Try again*. What else there is to say is one short line, which goes by itself.
- **Every text is on a page to the left, the contents,** under the app's name. `‹` leads there, and so does a finger from the left edge or Android's way back. The names are set in the writer's own font with a quiet date, and a drop marks the open one. The stick's prints stand apart, further down. Search and the pen for a new text are at the foot.
- **Search looks through the words of every text,** and not only at their names, because what one remembers of a text is seldom how it begins. Names come first. Then come the texts that have the words in them, each with the line they're in, and a tap opens it there, with the words marked until the page is tapped. A phrase counts before the same words apart. Marks, accents and case don't count, in Arabic or in Latin. The phone reads its files each time and keeps no index, which would be a second copy of the writer's words.
- **Texts are kept in folders, and not under tags.** The desktop's library and the stick have folders already, and a print brings its own, so a text is in the same place on both. A text is in one folder or in none, there are none inside another, and one is there while something is in it. Their names are a row of words that narrows the list. A tag would have to be written into the text or kept beside it, and one has to remember which there are.
- **The drops open one small sheet over the page,** with nothing a level down: *Share*, *Copy* and *Remove*, *Undo* and *Redo* when there's something to undo, the folder, the font, Zuhd mode, typewriter scrolling and the Basmallah.
- **What the phone decides is left to it.** Light and dark, the size of type and high contrast [follow it](https://developer.apple.com/design/human-interface-guidelines/settings), and our settings for them are gone. So are those for the margins and for smart quotes, which a Backspace undoes.
- **The Basmallah is off** until its writer turns it on.
- **A finger feels four things:** another value is chosen, what it holds will go when it lets go, a print has arrived, a save has failed. No key, row or button does it, because [often is too often](https://developer.apple.com/design/human-interface-guidelines/playing-haptics).
- **The phone doesn't offer to pair with a stick** until its camera can read one (mobile/PLAN.md, M2).

## Consequences

- A new text is two taps from the page instead of one. *Share* is still two.
- Three signs stand without a word, which 0029 ruled out. Every phone has them in these places, and a screen reader says what they are.
- Names of files have no `.md` on the phone, where it says nothing.
- A folder can't be renamed at once, only by moving its texts. The folder is in the note beside a text, so a lost note costs its place and never its words.
- The sample text is gone from the app. A copy whose line breaks were of more than one kind isn't pointed out any more, and its print stays as it came.
- The sheet's row for folders has no limit, so with many it runs on sideways, as the row in the contents does.
- `src/mobile/contents.test.ts`, `phone.test.ts`, `pull.test.ts` and `dates.test.ts` have what's shown when, and the phone's suites go through every screen. What a finger feels, and how the clock goes, is for the iPhone.
