# 0033 — What people know from Notes, on the phone

- **Status:** Proposed. The author said yes to each of these changes on 2026-12-26, and reviews how they're done on their iPhone.
- **Date:** 2026-12-27
- **Changes,** for the phone alone: that links never open ([0015](0015-nothing-handed-on.md)), what a message is given ([0028](0028-sharing-from-the-phone.md)), the contents and the sheet of [0030](0030-a-page-and-its-contents.md), and of [0031](0031-from-the-first-word.md) how the page moves while one types. The desktop and the stick stay as they are, but for two faults that were mended on the way.

## Context

Somebody who opens the app on an iPhone has most likely written in Apple's Notes, and [expects it to work the same way](https://lawsofux.com/jakobs-law/). The author asked where it doesn't, and where it would be better if it did. A line that was tapped to be mended jumped by up to half the page with the first letter. A swipe to delete a text slid the whole list away and opened one, and holding a text did nothing. Return always began a new paragraph, so nobody could write an address or a verse. *Remove* was where people look for *Delete*. A folder could only be made from inside a text, and never renamed. A text went into a message as a file, `To my son.md`. Nothing showed how a title, bold words or a list are made. The rest was smaller: a link that didn't open, a clock that didn't lead to the top, a search that was gone after one look at what it found.

## Decision

On the page:

- **The line that's tapped stays under the finger.** From there typewriter scrolling goes on: lines go down to its usual place, or stay where they were if that's lower, and then the paper moves.
- **Backspace right after Return closes only the gap,** and the caret stays on the new line. A phone's keyboard has no Shift-Return. Where a paragraph has lines already, Return adds another, and on an empty line it begins the next paragraph. On an empty item it ends the list.
- **`Aa`, the sign that Notes has for it, stands opposite *Done*** and opens a row over the keyboard: *Title*, *Heading*, bold, italic, two kinds of list and a quotation. It's the one sign that this adds to the page, and it writes Markdown. Bold words are drawn bold while they're typed and get their marks when they end, so the keyboard can still correct them. An edit that leaves marks which Markdown can't read, as `**two **`, is mended in the same way.
- **A tap on a link opens it** in the phone's browser or its mail app while the pen is down. With the pen up it puts the caret there, as in any other words. Only `http`, `https` and `mailto` are let through. Anything else could start an app and have it do something, and a text may come from somebody else.
- **A tap on the phone's clock goes to the top,** of the page or of the contents.

In the contents:

- **A swipe to the left shows *Delete*,** and a long one deletes. **Holding** a text shows what can be done with it in the sheet that the page has as well: *Share*, *Copy*, *Delete* and its folder.
- **The words are the iPhone's own:** *Delete*, *Recently Deleted*, *Recover*.
- **Folders** are made with *New folder* at the end of their row, and one is there while nothing is in it. Holding a name renames or deletes it. Its texts stay and are in no folder then. A folder that the stick has too can't be changed here.
- **The open text has a quiet ground.** The drop beside it looked like an unread message.
- **A search is still there** when somebody comes back from what it found.

In the sheet:

- **Zuhd mode shows itself while it's chosen:** what's in sight over the sheet is dimmed as it will be.

Shared:

- **A message gets the words.** Messages, Mail, WhatsApp, Telegram, Signal and Messenger are given the text as somebody reads it, without its marks and with a link's address after the link. Every other app gets the file, as Files, AirDrop and Notes want it (Notes [makes a formatted note](https://support.apple.com/en-au/102223) of a Markdown file). *Copy* in the iPhone's list takes every letter, as the app's own does.

**Two things stay as they are,** though Notes has them otherwise. Zuhd mode is on from the start, because the author chose that. *Undo* is in the sheet and has no sign on the page, because on an iPhone people [shake the phone or use three fingers](https://developer.apple.com/design/human-interface-guidelines/undo-and-redo) for it.

## Consequences

- **The address of a link leaves the app when it's tapped,** and the browser goes to the network with it. AGENTS.md and PRIVACY.md say so. The app itself still holds no networking code.
- **A text over 20,000 characters goes as the file,** into a message too. Apple names no limit for one, and people report it [near that number](https://discussions.apple.com/thread/8426396).
- **The iPhone's list names the app that was picked, and we go by those names** (`share.rs`). One that we don't know gets the file, as every app did before.
- **Android gives every app the file.** Its list doesn't say which app was picked before the text is handed over.
- **`folders.json` holds what a folder is called,** so that a rename is one write and never true for only some of its texts. A lost file costs the new names and no text.
- **The contents no longer go away under a finger that moves left,** because that finger now deletes. A tap on a text brings the page, as everywhere.
- **Return in a paragraph that has lines adds a line,** also where somebody meant to begin a paragraph. That takes a second Return there.
- **A drawn table is no longer dim while the pen is down.** Zuhd mode had left it so by mistake, on the desktop too. There the tooltip of a link whose words look like another address was wrong as well, and both are mended.
- **The clock** is heard by a scroll view that lies behind the page, out of sight, because iOS asks nobody else (`phone.rs`). The page glides by itself, step by step: the browser's own gliding stops short in a long text, when lines that come into view turn out to be taller than the editor thought.
- **Only the iPhone can show** the swipe and the hold under a finger, its list of apps and what each makes of the words, the clock, a link that opens, and how its keyboard corrects beside bold words. On the Linux machine the types of that code are checked, and the page's part of it runs in WebKit (mobile/PLAN.md).
