# 0028 — A text can be shared from the phone

- **Status:** Accepted (the author's decision)
- **Date:** 2026-12-25
- **Changes** [0015](0015-nothing-handed-on.md) for the phone app only, and settles what [0027](0027-writing-on-the-phone.md) left open. The command is *Share* in the sheet over the page since [0030](0030-a-page-and-its-contents.md). **Changed by** [0033](0033-what-people-know-from-notes.md): on an iPhone an app that sends messages gets the words and not the file

## Context

What's written on the phone is nowhere else, and the only way out was *Copy the whole text*. ADR-0015 hands nothing to other apps. That suits the stick, which has no other app, and the desktop, where the texts are files in a folder of the writer's own. On a phone the app's folder is closed to the writer as well, and people send a text to somebody, or keep it elsewhere, by sharing it.

## Decision

- ***Share this text*,** a command in Search, shows the phone's own list of apps for the text on the page, whether it was written there or received. The writer picks an app each time. The app sends nothing by itself, remembers nobody, and never learns which app was picked or what it did.
- **What's handed over is a file with exactly the text's bytes.** It's named after the text's first line, or as the received text is. The words don't go beside it as a message, because an app that takes both would show them twice. *Copy the whole text* is there for messages.
- **The file is a copy** in the app's cache (`mobile/src-tauri/src/share.rs`). The app that's picked may read that one file, and can't change the text or see anything else. An app may read its file only when a message goes out, so a copy is kept for a day, and deleted when the writer next uses the app.
- **The desktop app and the stick stay as ADR-0015 has them.**

## Consequences

- **A writer can keep a text somewhere else now,** one at a time and by hand. That isn't a backup: whoever loses the phone still loses what they never shared. Whether the phone's own backup should take the writer's texts stays open (mobile/PLAN.md).
- **Our promises end at the app that's picked.** Ours still has no networking code, and on Android no permission for the internet. The other app may have both, and PRIVACY.md says so.
- **Words from a text become the name of a file,** which happened nowhere before. It's done in one place, with a test for names that would lead out of the copy's folder.
- **Android lists the apps that take Markdown or any file.** Calling the text `text/plain` would add a few more, but those want the words in the message itself and would get nothing from a file.
- **The iPhone's half has never run.** It's type-checked on the Linux machine (`pnpm mobile:ios`), and M6 has to prove it.
