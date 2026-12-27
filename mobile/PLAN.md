# The emotional phone app — plan

emotional on a phone: the same writing page, for texts written there and for those the stick prints as animated QR codes. It shares the desktop editor's code. It's built with Tauri 2 for Android first, then iOS (ADR-0022, ADR-0027). Android development goes on against the emulator on the Linux machine. The iPhone's goes on on the author's Mac, or from the Linux machine through one of GitHub's (M6). The only real phone is the author's iPhone.

*Written 2026-10-31. Each milestone stops at its acceptance check for the author's review.*

## Where we are

**One can write on the phone now, as far as an emulator can show (M5, 2026-12-25).** The app opens on a page, keeps the writer's own texts beside the stick's prints, and saves as the desktop does ([ADR-0027](../docs/decisions/0027-writing-on-the-phone.md), still *Proposed*). Both suites pass on Android 15. On Android 17 all but two tests do, which can't read the menu there, so that menu was gone through step by step (*Open decisions*). Vocalised Arabic typed by touch on Google's own keyboard is on the disk as it was typed. It's on the author's iPhone since the same day (M6), and what only that can prove is still to be gone through. What was checked, and what Android showed that the Linux machine couldn't, is in M5's result.

**A text can be shared** with any app on the phone that takes files ([ADR-0028](../docs/decisions/0028-sharing-from-the-phone.md), the author's decision of 2026-12-25). It works on Android's emulator. The iPhone's half is written, and only its types are checked.

**The screens are new** ([ADR-0030](../docs/decisions/0030-a-page-and-its-contents.md), 2026-12-26). With the menu of that night's build, 1.0.0 (1.0.0.2), on their iPhone the author asked for less around the page, for a way to keep many texts in order, and for haptics. The page has two signs over it now and nothing at its foot. The texts are on a page of their own to the left, in folders, Search finds them by the words in them as well, and what can be done with one is in a sheet. Nothing says *Saved*, the Basmallah is off until it's turned on, and the phone's clock goes while one writes. It's in 1.0.0 (1.0.0.3), sent to TestFlight the same day, and waits for the author's look there.

**What somebody new notices first** came the same day ([ADR-0031](../docs/decisions/0031-from-the-first-word.md), chosen by the author). Zuhd mode is on, Arabic is as large as the Latin letters beside it, and the caret and the page stand still while either is typed. The phone's keyboard corrects words, but none with a vowel mark or a letter of transliteration in it, and those letters can stand in a row over it. Two paragraphs are closer together. All of it was typed on Google's keyboard in the emulator. What the iPhone's does with a vocalised word is for the iPhone to show, with that same build.

**It works as Apple's Notes does where people know a thing from there** ([ADR-0033](../docs/decisions/0033-what-people-know-from-notes.md), the author's yes of 2026-12-26). A tapped line stays under the finger. Lines can follow each other without a gap. `Aa` makes titles, bold words and lists. A swipe deletes, holding shows what else can be done, and folders are made and renamed in the contents. A message gets the words of a text, a tap opens a link, and the clock leads to the top. It was built on the Linux machine, in WebKit, and then gone through on Android 15 and 17, touched key by key on Google's keyboard (2026-12-27). What that showed is under M5. It's in 1.0.0 (1.0.0.4), sent to TestFlight on 2026-12-27, and waits for the author's look there.

**The phone isn't a backup of the stick yet.** Everything for that is there but the camera (M2): the stick prints its whole library, and the app stores it byte for byte in the stick's own folders. Until then the iPhone's build has no way to get a text from the stick, so it doesn't offer to pair with one either. Nothing goes from the phone to the stick but by retyping (ADR-0022), and another way would be a new decision.

Next, in this order:

1. **M6,** the build on the author's iPhone. They asked for it from the Linux machine alone (2026-12-25), so one of GitHub's Macs builds it and TestFlight puts it on the phone: `pnpm mobile:testflight`. The first build, 1.0.0 (1.0.0.1), was on their iPhone the same evening (iOS 27.2.1). What's left is the specimen, looked at there.
2. **M5's acceptance** on that iPhone, with the list under *What only a real phone can prove*.
3. **M2, the camera,** which the author's wish of 2026-12-26 depends on: to have the phone as a backup of the typewriter, and to keep the two in step.
4. **Whether the phone's own backup takes the writer's texts,** which is the author's decision (*Open decisions*). Sharing takes one text at a time, so whoever loses the phone loses the rest. Nobody else should write in the app before it's made.

M4 (2026-11-01) still waits for the author's review of ADR-0023, and M3 for a look at the screens, which have changed since. A VM run can now do M4's early-boot check.

The order was M1, M3, M4, and then M6, M2, M5, M7, because the iPhone build is the only route to a real phone and the author let it wait (2026-10-31). M5's code came first after all, when the author asked for it, and M6 is still next. The numbers stay as they were, because other documents cite them.

**The Mac is ready for M6 (2026-11-03).** `tauri ios init` made `gen/apple`, and the app's Rust library builds for the iPhone and the simulator. The simulator app itself waits for the iOS 27.2 simulator runtime (see *What the Mac has*).

Keep this section current as milestones finish.

**Running it on the Linux machine, without Android:** `pnpm mobile:host` builds the debug app for this computer and runs both suites in it, out of sight, in a window as large as a phone's. `pnpm mobile:host receive` or `write` runs one of them, and `pnpm mobile:host shots <dir> [pages]` takes the app's screens and the specimen's first pages.

**On the emulator:** `pnpm mobile:show` opens the installed app in an emulator with a window, `pnpm mobile:dev` builds and installs a debug build, `pnpm mobile:build` makes the release APK, `pnpm mobile:shot <dir> [pages]` takes the same screens there, and `pnpm mobile:test` installs a new debug build and runs both suites in it. **`mobile:shot` and `mobile:test` begin with an empty app, so the texts in it on that emulator are lost.** The emulator is driven with `adb` through `mobile/run.sh`, which finds the `bismillah` AVD by name because other sessions may have their own running. These commands are for Android on the Linux machine: `mobile/env.sh` points at its SDK and private Rust.

**On the Mac,** iOS runs through the Tauri CLI from `mobile/`, as in `../node_modules/.bin/tauri ios build --debug --target aarch64-sim`. The Linux machine can't build that, but `pnpm mobile:ios` checks the types of the Rust that only the iPhone runs, and `pnpm mobile:testflight` has one of GitHub's Macs build the app for TestFlight.

## What the Linux machine has (checked 2026-10-31)

| Need | State |
|---|---|
| Android SDK, platforms 34 to 37, build-tools | Present in `/opt/android-sdk` |
| NDK | 27.0 and 27.1 present, `NDK_HOME` not set |
| Emulator, KVM | Present, `/dev/kvm` is usable |
| AVDs | `pixel` and `zuhd-qa`, on the Android 35 `google_apis` x86_64 image, without Play |
| Java | `JAVA_HOME` is Java 17, while `java` on the path is Java 27 |
| Rust Android targets | **Missing.** Rust comes from pacman (1.99.0), with the host target only and no rustup |
| `@tauri-apps/cli` | 2.12.3 in the repo |
| Xcode | None, so nothing for iOS can be built here. The private toolchain has Rust's `aarch64-apple-ios` for checking types (2026-12-25) |

## What the Mac has (checked 2026-11-03)

An Apple-silicon Mac (arm64). Here Rust comes from rustup in `~/.cargo`, so no private toolchain is needed.

| Need | State |
|---|---|
| Xcode | 27.2 (27B52), with the iOS 27.2 SDKs |
| iOS simulator runtimes | 18.1, 18.2 and 26.5. **27.2 is missing**, so `tauri ios build --target aarch64-sim` stops with "Xcode Simulator SDK 27.2 is not installed". Install it with `xcodebuild -downloadPlatform iOS`, or from Xcode › Settings › Components |
| Rust | 1.99.0, as on the Linux machine, with `aarch64-apple-ios` and `aarch64-apple-ios-sim` |
| `xcodegen`, CocoaPods, `libimobiledevice`, `ios-deploy` | Present through Homebrew. `tauri ios init` installed `libimobiledevice` itself |
| Node, pnpm | 24.16.0 and 11.2.2 |
| Signing | No `APPLE_DEVELOPMENT_TEAM` yet, so only simulator builds work for now |

## Layout

```
mobile/
  PLAN.md
  host.sh                      the suites on this computer, without Android
  run.sh, env.sh               the emulator's commands, and their toolchain
  testflight.sh                has GitHub build the iPhone app and send it to TestFlight
  refuse-network.sh            stops an iPhone build that holds network code
  index.html, vite.config.ts   the phone app's frontend entry
  src-tauri/                   crate bismillah-mobile; gen/android, gen/apple
  plugins/camera/              Kotlin, later Swift
tests/mobile/                  receive.ts and write.ts, which drive the debug app through
                               device.ts: on the emulator (emulator.ts) or here (host.ts)
src/mobile/                    phone screens; imports src/editor, src/styles
crates/bismillah-print/        gains the receiving side
crates/bismillah-text/         a text's bytes and the save errors, shared with the desktop
```

**Why a separate shell and not `#[cfg(mobile)]` inside `src-tauri`:** `src-tauri` carries the stick (`appliance.rs`), the native menu, the file watcher, the trash and GTK. Gating each of those is a risk to the code that protects the writer's files, and it would put phone code into the stick's build. A separate crate leaves the desktop app and the stick untouched. Code moves into a shared crate only when the phone needs it.

**The seam in the editor:** `src/editor` imports `core/ipc.ts` for types only, and `core/copy.ts` pulls in no IPC, so the phone runs the desktop's editor. Reading needed no change in it. Writing needed four small ones: `createEditor` takes `extensions` from the app, `tablePosAt` is exported so that a tap on a drawn table finds its source, a quote's line says how wide its marks are (`--quote-hang`), and the rule under a table's header is placed from below. ADR-0033 added two switches that the desktop leaves off, `gapCloses` for Backspace and Return and `setExample` for Zuhd mode while it's chosen, and `format.ts` lets the phone use its parts one by one. `DocumentSession` asks only for the fields it reads.

**Its own Cargo workspace:** `mobile/src-tauri` keeps its own lockfile, so the phone's dependencies never enter the root `Cargo.lock`, which the stick's offline build vendors. Dependabot checks both workspaces. CI runs `cargo deny --locked --manifest-path mobile/src-tauri/Cargo.toml check` with the targets in the root `deny.toml`. Those are desktop targets. Tauri pulls in `reqwest` on mobile for its development proxy. Keep the release APK permission check in `mobile/run.sh`.

For the phone's storage, settings and key tests on the host, run `cargo test --locked --manifest-path mobile/src-tauri/Cargo.toml`. This needs no emulator.

## Milestones

### M0 — The specimen on the emulator (the first step)

*Question: does our editor, with our fonts, run and look right in Android's WebView?*

1. **Toolchain, without touching the system's Rust.** Install rustup into a private home, on Rust 1.99.0 to match the host, with `x86_64-linux-android` and `aarch64-linux-android`. Only the mobile scripts put it on the path, so desktop builds and the OS image keep using pacman's Rust. Set `NDK_HOME` to 27.1 and check that Gradle runs on Java 17.
2. **Shell.** Create `mobile/` with `tauri android init`. `bismillah-mobile` is its own workspace (see *Layout*).
3. **Screen.** A read-only view of `docs/specimen.md` using the real editor, tokens and fonts.
4. **Commands.** `pnpm mobile:dev`, `pnpm mobile:build`, and `pnpm mobile:shot` for screenshots in both themes.
5. **A dedicated AVD**, `bismillah`, so that `pixel` and `zuhd-qa` stay as they are.
6. **Permission check.** `INTERNET` is removed from the manifest for every build, debug too, and both run. So `pnpm mobile:dev` builds and installs the app with its files inside, and there is no dev server or hot reload. `pnpm mobile:build` fails if a release APK declares the permission.

**Accepted when:**
- The app builds and opens on the emulator from one command.
- The specimen is right in both themes: RTL, vocalised Arabic, Uthmani text, IJMES and mixed lines. Screenshots are compared side by side with the desktop's.
- A check on the release APK finds no `INTERNET` permission, and that build still runs.
- `pnpm verify` still passes, and the desktop app and the stick's build are unchanged.
- The WebView version is recorded, along with how the specimen differs from WebKitGTK.

ADR-0022 is accepted here or rewritten. If the specimen can't be made right, the plan stops here.

**Result, 2026-10-31: accepted by the author ("this is a good start"), who also asked for narrower margins.**

| Check | State |
|---|---|
| One command builds and opens it | Yes: `pnpm mobile:dev` |
| Specimen, both themes | Right against the desktop's screenshots, and seen by the author in the emulator |
| Release APK has no `INTERNET`, and runs | Yes, by `aapt2` and on the emulator. 24.7 MB for two architectures |
| `pnpm verify` | Passes, after the fixes below |
| WebView | Chrome 124.0.6367.219, the version in this Android 15 image. Real phones update theirs, so M2 records the real one |

**How it differs from WebKitGTK:**
- Glyphs and marks match in the Arabic, Uthmani, IJMES and mixed lines, in the screens compared.
- A line can break next to a hidden Markdown mark: *trust* / `, and`, and a line that starts with a stray space after **mistakes**. CodeMirror's invisible `cm-widgetBuffer` images give Chrome a break opportunity, although `editor.css` takes them out of the line. **Chrome has mended it since** (checked 2026-12-24, at every third width from 300 to 430 px): 149 and 159 no longer break there, 131 still does. A phone's WebView updates itself, so only old ones and this emulator's image still show it. Hiding the images altogether would mend those too, but CodeMirror measures them to find the caret.
- The desktop's 56 px gutter took 27% of a phone's width, so the phone uses 20 px, at the author's request (`src/mobile/mobile.css`). List and quote markers now indent their own lines, and the reading view keeps no caret on the heading. **Solved in M5:** a tapped heading's `#` hangs in the margin as far as it goes, and the heading gives way for the rest.
- A table header that wraps had its rule running through the second line (*Line height*). **Fixed in M5,** for the desktop too.

**Network crates:** Tauri lists `reqwest` and `hyper` as dependencies on mobile, including iOS. Settled for Android on 2026-10-31: the release library has no `reqwest`, `hyper` or `rustls` symbols, no such crate paths in its strings, and imports no socket, connect or name-lookup call from libc. The same search does find `bismillah_print`, `tauri` and an imported `open`, so it can find things. Android refuses network access without `INTERNET` in any case. This covers the Rust library, not the WebView, whose limits are the CSP and the missing permission.

**Getting `pnpm verify` to pass:** it failed on the Print to Phone work, which hadn't been through the gate, and it passes now.
- `deny.toml` allows BlueOak-1.0.0, for `minicbor` through `ur` (the author's decision).
- The print tests used a repeated sentence, which deflates into one frame and so shows a still code. They now use words that don't compress.
- `tests/visual/format-bar.visual.ts` caught WebKit's overlay scrollbar, flashed by the theme change, so it now waits for it to fade. Its baselines lost the glow ADR-0020 removed.
- `tests/visual/print.visual.ts` had no baselines, and now has four, checked by eye. They showed one flaw: at the 480 × 360 minimum window, the dialog's text column scrolled and hid its title. That's fixed: the title and buttons now stay, and only the words between them scroll. The baselines were redrawn on 2026-11-01 for format version 2, which draws different codes.
- `tests/e2e/basmallah.e2e.ts`, *selects with the mouse*, failed once in a full run while the machine was loaded, on its double-click. It then passed 8 of 8 alone and in the next full run. It's probably sensitive to load, and it's unchanged.

### M1 — Receiving, proved without a camera

Add the receiving side to `bismillah-print`: fountain decoder, envelope, SHA-256 check. A debug-only hook feeds the app frames drawn by the real `Printer`.

**Accepted when:** a document round-trips byte for byte through the app on the emulator, including BOM, CRLF and vocalised Arabic. Frames arriving out of order, lost or from another document cost time and never produce wrong bytes. Corrupt data shows an error and stores nothing.

**Result, 2026-10-31: built, waiting for the author.**

| Check | State |
|---|---|
| Byte for byte through the app: BOM, CRLF, vocalised Arabic, lone CR, NUL, unnormalised marks | Yes. The stored file is read back off the emulator with `adb` and compared outside the app |
| A 50 KB chapter at all four densities | Yes |
| Frames out of order, 3 in 10 lost, strays from another document, a new print taking over | Cost time only. The right bytes arrive, and the stray document isn't stored |
| Other QR codes and garbage | Ignored, and the screen doesn't change |
| A digest that disagrees | Shows an error and stores nothing, and the next print still works |
| The comparison can fail | Yes: a test alters the stored file and expects a failure |
| Release APK | Runs without `INTERNET`, and its frontend has no test hook |

`pnpm mobile:test` passed three runs in a row. Frames are drawn by the real `Printer` at 3 pixels a module and read back from the picture by `rqrr` on the host, then fed in as text. So the frames are real, but no camera or phone reader has seen one. `pnpm mobile:test` isn't part of `pnpm verify`, which only runs the crate's tests.

**What the format work found,** all fixed unless marked:
- A part claiming a huge fragment count made the `ur` decoder try to allocate tens of gigabytes before any check. A small message could also inflate without limit. The limits are now 65,536 fragments and 64 MiB, on both sides.
- The first frame sets a decoder's stream for good, so one stray frame could block a print forever. Three strays in a row now switch to the new print.
- The `bom-crlf-many` vector had no BOM, so it was regenerated. The format didn't change.
- **Settled in M3:** version 1 had no folder or place in a run, so M3 brought version 2 (`docs/print-format.md`).
- **Measured in M3:** the `ur` decoder copies quadratically when it reassembles (see M3's result).
- **Fixed 2026-12-23 (ADR-0026):** the print dialog and the phone's own label now both say *emotional*. They used to say "bismillah Reader" and *bismillah*.

**Left for later:**
- **Done in M3:** the library on `received/<sha256>`, a kill during a write, device-to-device transfer excluded and checked on the APK, and the bars following the theme.

### M2 — The real camera on the iPhone

*Later, after M6.* A Swift camera plugin feeding frames to the decoder. **This needs the iPhone and M6's build.** Choose the QR reader by bench test. Start with AVFoundation's own QR reader, which adds no dependency to audit, and check whether it keeps up with a moving code. The app needs a camera purpose string. Android's Kotlin plugin, with CameraX, waits until there's an Android phone to test it on. The stick's `FRAMES_PER_SECOND` and densities get tested here too: 6 fps today, against the research's higher settings.

**The camera closes once a text is whole.** The stick shows its last code for as long as the writer leaves it there, and every frame of it is the whole text again. With the camera still open, each frame would turn the page back to the print and undo what the writer tapped meanwhile. A library run keeps the camera open, and its texts don't turn the page.

**Accepted when:** a 50 KB chapter scans by hand from a real laptop screen in under 30 s, with exact bytes. The result is recorded for each density and frame rate, and this replaces the estimates in the research report.

### M3 — The reader

A list of received documents and a reading view with the same typography, marked *Exact, N bytes*. A text's path in the library links versions of it (see the result below). New versions never replace old ones. Storage goes through Rust, with cloud backup turned off.

**Menus and settings: the Search palette, as a sheet** (until ADR-0029 gave the phone a menu of its own, and ADR-0030 other screens)**.** The quiet line at the bottom opens one list of documents, commands and settings, as Search does on the desktop, with the keyboard only when the field is tapped. There is no tab bar, hamburger menu or floating button. Settings hold what applies on a phone: theme, font, text size and margins. The author hasn't reviewed this yet, so show it early. If the line proves awkward on a real phone, near Android's home gesture, the fallback is a swipe up from it or a small button.

**Print whole library.** A stick command prints every file in one QR run, and the phone stores them with their folders. This is the stick's only protection against loss, because QR is its only way out. It needs a resumable run, so a long scan can stop and pick up where it left off. The stick must say how long a real library takes before the run starts. Until M2 has measured a real phone, that estimate stays provisional.

**Accepted when:** failure paths are tested (disk full, killed during a write), a killed app loses nothing it reported as stored, and a whole test library arrives byte for byte, including after an interrupted run.

**Result, 2026-11-01: built, waiting for the author's look at the sheet.** `pnpm mobile:test` passes all 23 tests, and `pnpm mobile:build` makes a release APK that its checks pass.

| Check | State |
|---|---|
| A whole library arrives byte for byte, with its folders | Yes, frames from the real `Playlist`, read back from their pictures. Folders live in the notes, and no path reaches the disk |
| After an interrupted run | The process is killed mid-text. After the restart the phone says how far it got and which numbers it lacks. Going to those numbers finishes the library, byte for byte |
| Killed during a write | Nothing reported as stored is lost, and no half-written file remains |
| Disk full, read-only folder | Unit tests in `store.rs`. Reported, and nothing kept. Not provoked on the emulator's own disk |
| New versions never replace old ones | Yes. The older one stays readable from the sheet, is called an earlier version, and is still *Exact* |
| Backup | Cloud backup and device-to-device transfer are off. `pnpm mobile:build` fails if the APK allows either. This checks the manifest, and no real transfer was tried |
| System bars | Follow the app's theme setting and a system change while open, by what Android reports |

**Decided while building it:**
- **The path links versions, not a document ID.** The stick's files can't carry an ID (AGENTS.md, *Save exactly what the writer typed*), and a side table on the stick would be new state to protect for little gain. So **a renamed file starts a new document on the phone**, and its older versions stay under the old name.
- **The same bytes under two paths are two documents,** which the first design would have lost: it kept one name for each digest.
- **An old text printed again counts as the latest,** because that's what the stick now holds. A code left on the screen repeats too, so the same text within a minute changes nothing. Each repeat still verifies the full file in 16 KiB chunks. An unchanged still code already on the page can reuse a successful listing. Repairs, new arrivals and failed listings require a fresh one.
- **A run's texts wait in the library,** so the page doesn't change under a writer reading it, unless all it holds is the sample.

**Measured, the `ur` decoder's quadratic copying:** on this machine the largest print, 65,536 fragments at the smallest density, took 4.7 s to decode, with 4.5 s of that on the last frame. 8,000 fragments at the largest density took 1.5 s. It's one pause at the end, off the UI thread, on a text that takes hours to show, so it isn't worth working around. The arithmetic's 97 GB was an upper bound. These fragments were all alike, and a real phone is slower, so M2 should check a long text.

**Known limits:**
- A library that changed makes a new run, so the phone counts from zero again and needs to see every text once more. It keeps what it has, but it can't know a text's new number until it has read it.
- The stick's numbers are typed by hand, because nothing comes back.
- On this emulator, under load on software rendering, System UI sometimes shows "isn't responding". It isn't the app, and the suite dismisses it.

**For the author to look at:** the menu, including the fallback question above, which only a real phone can settle.

### M4 — Sealing and pairing

The phone creates a key, and the writer types its public key into the stick once. Exports are sealed to that key, and both sides show check words. This changes the stick too, and it needs its own ADR, including testing key generation at early boot. The stick says *Shown*, never *Received*.

**Accepted when:** filmed frames can't be opened without the phone's key, a typo in the key is caught, and the stick can't read its own exports.

**Result, 2026-11-01: built, waiting for the author.** The decision is [ADR-0023](../docs/decisions/0023-sealed-prints.md), still *Proposed*.

| Check | State |
|---|---|
| Filmed frames can't be opened without the phone's key | Yes. On the emulator a print sealed to another key is refused and stores nothing, and the next print still arrives. In the crate, a receiver without the key gets no text from a whole library run, the name isn't in the sealed message, and every altered byte is refused |
| A typo in the key is caught | Yes. A test tries every substitution, deletion, doubling and neighbouring swap, and the stick's real dialog keeps the field and explains |
| The stick can't read its own exports | By construction: it holds only the public half, and has no code path that opens with it. Each seal's own key is gone at once |
| Sealed bytes | A text and a whole library arrive byte for byte, sealed, through the app on the emulator. `pnpm mobile:test` passed all 28 tests twice in a row |
| Both sides show check words | Yes: the phone's pairing screen, and the stick's notice and print dialog |
| The stick says *Shown*, never *Received* | It says *Sealed to your phone*. The existing test on its wording still holds |
| Key generation at early boot | **Not tested on the stick.** The image builds a committed ref, so this can run now that the work is committed, after `pnpm os:fetch` (see the ADR) |

**Decided while building it:**
- **HPKE instead of age,** for 43 crates against 120 to 140 (see the ADR). This is the one choice that differs from this plan, so it's the first thing to review.
- **An unpaired stick still prints, and says it isn't sealed,** because a print is its only protection against loss.
- **Sealing doesn't authenticate the sender,** which the format notes had wrongly claimed.

**Found while testing:** at start-up the app could overwrite what a frame or a tap had just said on the quiet line, so a stored print could show "A sample. Nothing has been received yet." It's fixed, and an opening now never overwrites something newer.

**Before the stick's next image:** `pnpm os:fetch` must run online, because the root lockfile gained crates.

### M5 — The editor

A touch design with the same writing page, and editing on the phone, marked *Edited from exact*. The stick's copy is the master: phone edits are separate versions, a new print never overwrites them, and they reach the stick only if the writer retypes them. **This needs the iPhone**, with its own keyboard, and an Android phone before Android ships.

**Accepted when:** vocalised Arabic typed on the phone produces the expected bytes and marks stay intact, on the iPhone. **If this fails, the app ships as a reader with notes.**

**Result, 2026-12-24, and on Android's emulator the day after: built, and not run on a real phone yet.** The decision is [ADR-0027](../docs/decisions/0027-writing-on-the-phone.md), and how it looks and behaves is in DESIGN.md §20. It does more than this milestone asked for, because a writer can also begin a text on the phone. A copy says *Copy of …* instead of *Edited from exact*, so that the word *exact* never stands beside a text that isn't.

| Check, on the Linux machine and on the emulator | State |
|---|---|
| Vocalised Arabic, mixed lines and unnormalised letters are on the disk as they were typed | Yes, in both. On Android also from Google's own keyboard, touched key by key (the whole Basmallah with its marks, and Arabic within an English line), and from a keyboard of the suite's own that holds words open, corrects them, or hands over many keys at once (`tests/mobile/keyboard`) |
| A copy keeps the BOM and CRLF, and the received text is still *Exact* | Yes |
| Killed while writing | What was saved is there at the next start |
| Words that can't be saved | They stay on the page, the app says why, and nothing replaces them until they're saved. A read-only folder, a rename that can't happen and a killed write are unit tests in `writing.rs`, and a full disk is one in `store.rs`, which does the writing |
| A print that arrives while somebody writes | Waits until their words are saved |
| Deleted and recovered | Byte for byte |
| Back in the app | The same text, at the same row |
| A tap puts the caret where the finger is | Yes, on the first tap and later ones: in text, headings, quotes and tables |
| Nothing is wider than the screen | Yes, at 320, 390 and 430 px in every text size. The test fails without the rule that prevents it |
| Shared with another app | The app that's picked from Android's own list gets every byte, in a file that goes by the text's first line or by a received text's name. The suite picks an app of its own there, and reads what that was given |
| Choosing text on Android | A long press, Copy, Cut, Paste and *Select all* in Android's own menu work in plain text, Markdown, links, lists, quotes and Arabic, in a text that's written and in a received one |
| Left for another app, turned, or with the system's text at 200% | The words, the place and the keyboard are there, and nothing is wider than the screen |
| The release APK | 28.1 MB for two architectures, without `INTERNET` and without backup. Installed over a debug build, written in, killed, and opened again on the same text |

**Found while building it:**
- **The first tap put the caret at the start of the text.** CodeMirror leaves a finger's tap to the browser and reads the caret a moment later. In between, live preview showed the tapped block's Markdown, and drawing it put the old caret back. `touch.ts` now reads the tap as the finger lifts.
- **Search moved every row by 84 px** shortly after it opened, when the newest text arrived in its list. It's now brought up to date before it opens, which takes about a tenth of a second.
- **An apostrophe within a word stays straight,** because many of Android's keyboards hold a word open until it's whole (Google's doesn't on this page), and changing text under one that does loses what's typed next. Quotes and dashes around words are converted as on the desktop. A word that comes whole, as a corrected one does, has had the curly one since ADR-0031.
- **Backspace took a letter with all its marks** where a keyboard sends it as a key, in WebViews from 126 on. Chrome deletes by whole letters there. `keys.ts` hands the key to the editor's own Backspace, so the last mark goes first, as on the desktop.

**Found on Android's emulator (2026-12-25), and mended:**
- **A long text pasted at the end stayed out of sight,** and after Enter the caret was a line too low. This was CodeMirror's own fault, so the desktop app and the stick had it too. It's in our patch of the library (ARCHITECTURE.md §2).
- **Enter was lost** when a busy phone handed over several keys at once. After a dash the keyboard took everything to be one place further on. The full stop that a keyboard makes of two spaces came out as a third space.
- **Android's menu put the caret in the wrong place.** After Copy, Cut or Paste it was near the start of the text, or in the Basmallah with the keyboard gone. *Select all* gave up beside the Basmallah or a table, and a word in a link or in code, and the first one in a received text, was chosen without a menu.
- **A tap below the text went into its last line,** above the finger. It goes to the end now, as a click does on the desktop, because that's where one writes on.
- **Coming back from another app put the pen down,** where the keyboard took more than a second to return.
- **Search still opened before its list was up to date** when the phone was busy, and its rows moved under the finger. It now waits for the list as long as a second.
- **The icon was a paper square in a white circle,** because it had no layers for Android to cut. While the app starts, the screen now has the page's own colour, by day and by night.

**Found there on 2026-12-27, with what Notes' habits brought (ADR-0033), and mended:**
- **Bold words came apart as they were changed.** Deleting the last of them left `**two **`, which Markdown reads as plain words with stars. So did Return among them, and Backspace right behind them took a star. The words stay bold now, and their marks are mended.
- ***Bold* on a word that's partly bold did nothing, or left its stars on the page.** All of the words get one pair of marks now. In a quotation the `>` of a line went inside the marks, on the desktop as well, and stays outside now.
- **What came after a list was read as more of its last item,** because Return on an empty item left no gap.
- **A link's address stood in a text's name** in the contents.
- **The list moved up by 16 px** while the first folder was named.
- **With large type *Heading* ran into *B*,** and signs stayed small. Android enlarges a page's letters by itself, and nothing that belongs to them. The page now measures the phone's size and grows as it does on the iPhone.
- **On its side the phone showed nothing of the line being written** once `Aa` was open, or with the letters of transliteration. Both rows now lie in the line over the page there.
- **The whole app could be scrolled by the height of one line,** on the iPhone as well, because the letter that measures the size of type stood under the page.
- **Letters were lost after a tap on a row over the keyboard,** with a keyboard that holds words open and WebView 126 or later. After ḥ the rest of the word didn't come, a title went with the next letter, and the first tap on *Done* did nothing. The keyboard's word now ends before the page changes it (`endWord` in `keys.ts`). Google's keyboard holds none open here, so only the suite's own could show it.

How each of them works now is in ARCHITECTURE.md §12.5.

**A known limit:** when Android starts the app afresh over the one that's running, Tauri ends the whole process, and the app usually has to be opened again. Android 17 did so once, after a new build was installed while the app was in front. Asked to do so on Android 15 right after a word was typed, it had every word on the disk in all eight tries, four of them on a busy phone.

**How old a WebView the app should accept is open,** and the suggestion is 126. Its styles need 111. Below 126 CodeMirror reads the keyboard in another way, so asking for 126 leaves one way to keep right. Phones have newer ones, because the WebView is updated like an app, but the project's emulator has 124 on Android 15. There an Enter that a busy phone hands over together with letters, or that corrects the word before it, is a line break and not a new paragraph. Nor does it show what phones do: most of the list above came from a second one, with Android 17 and WebView 149 (*Open decisions*).

**What only a real phone can prove.** Go through it on the iPhone, and again on an Android phone:
- Arabic with its marks, typed on the phone's own keyboard, gives the expected bytes. So does a word that was corrected, taken from the suggestions, or written by sliding over the keys.
- The keyboard corrects *teh* and leaves *الصَّبْرُ* and *Ṭabarī* as they were typed, at a space, at a full stop and at Enter. No grey words run ahead of the caret.
- The letters of transliteration stand right over the keyboard, a tap on one leaves it up, and the next letter goes on after it.
- The caret is as tall after a word of Arabic as before it, and the page doesn't stir while either script is typed.
- One Backspace takes the last mark of a letter, and the next one the letter. On the emulator it does.
- The caret is where the finger was. iOS likes to put it at the edge of a word. The line stays there with the first letter too.
- `Aa` leaves the keyboard up, and so does a tap just beside it. Bold words are corrected while they're typed, their marks come when they end, and *Bold* in the menu over chosen words does the same as the *B*.
- Shaking the phone, or three fingers to the left, undoes what was typed.
- The line being written stays above the keyboard, also when the phone is turned.
- Words are on the disk after the app was left for another one and then ended.
- Selecting, copying and pasting with the iPhone's own handles, across Markdown that's out of sight, and *Copy* in the sheet into another app.
- The contents follow a finger from the left edge, the sheet follows one down and lets its list scroll, and neither stutters.
- A text gives way to a swipe while the list stands still, and scrolling the list doesn't start one. Holding a text or a folder opens the sheet, and neither moving nor lifting that finger does anything more.
- What a finger feels: a tick for another value, a soft knock when something held opens the sheet or will go, and the phone's own signs for a print that arrived and a save that failed.
- The clock goes when the keyboard comes and is back with *Done*, and no line of the page moves for it. A tap on it brings the top of a long text and of the contents.
- A tap on a link opens Safari or Mail, and the text is where it was when one comes back.
- Arabic with its marks isn't cut off in the search field and in a new folder's name, which are set in the phone's own font.
- The page, the contents and the sheet grow with the size of type in the iPhone's settings, while the app is open too.
- *Writing Tools* put their text over the chosen one whole, with its paragraphs, and *Undo* in the sheet brings the old one back with every mark.
- *Share* brings up the iPhone's own list, with the text's name over it. Messages, Mail and WhatsApp get the words, Mail with the name as its subject, and Files, AirDrop and Notes the file. On an iPad, which the app runs on as well, that list is a bubble and needs a place to point at, or the app ends.
- VoiceOver and TalkBack read the page, the line over it, the contents and the sheet. On the emulator the names and roles that TalkBack goes by are right. Neither is told yet that a word is a link.

### M6 — The iPhone

*Question: does the app install on the author's iPhone, and is the specimen right in WKWebView?*

Every Tauri iOS command needs macOS, and Apple's licence keeps its tools on its own computers. So the app is built on the author's Mac (see *What the Mac has*) or on one of GitHub's, which the Linux machine can start. The author wants it from the Linux machine alone (2026-12-25), so GitHub's it is.

1. **Commit the phone work.** A build holds only what is committed.
2. **Repeat the network check on the iOS binary.** On Android a missing permission refuses network access whatever the code does. iOS has no such switch, so *no network code* has to be true of the build itself. Android's release library passed (see *Network crates* under M0). For the iPhone `mobile/refuse-network.sh` reads each finished app and stops the build if it finds any. Tried on the Linux machine on 2026-12-25, on the iPhone's Rust library linked with LLVM's linker: the release passes, and the development build is refused with `reqwest`, `hyper` and the sockets by name. The first real build, which has Tauri's Swift part as well, passed too.
3. **The Apple side.** Done on 2026-12-25 in the author's browser, at their request. The app's ID is `ink.emotional.app` (ADR-0026), and its record in App Store Connect is called emotional. The author is the one tester in the group *Author*, which gets every new build by itself. The key *emotional GitHub build* has Admin access, because only then does Apple make the certificate and the profile itself. `org.bismillah.reader` was registered first and is unused. GitHub needs five secrets: `APPLE_API_KEY_P8` (the key's file), `APPLE_API_KEY` (its ID), `APPLE_API_ISSUER`, `APPLE_DEVELOPMENT_TEAM` and `APPLE_TEAM_NAME`. They're in the private copy (5). In this repository, which is public, they'd belong in the environment `testflight`, for `main` alone.
4. **Backup.** iOS puts an app's folder into the phone's backup unless the app says otherwise (`isExcludedFromBackup`), and this one doesn't yet. ADR-0023 has the phone's key left out of it, as it is on Android. The writer's own texts are in the same folder, so decide both with *Whether the phone's own backup takes the writer's texts* (*Open decisions*).
5. **The build** (`pnpm mobile:testflight`, `.github/workflows/mobile.yml`), started by hand. It runs in a private copy of this repository, `YunusAndreasson/bismillah-build`, so that a build doesn't have to publish anything (the author's yes, 2026-12-25). GitHub's free plan has about 190 minutes a month on a Mac for private repositories, and a build takes about four. One job builds the app unsigned and checks it for network code. A second signs it and sends it to Apple. Only that one has the key, which can change everything in the author's Apple account, and none of the app's dependencies run there.
   - *Mended first:* the project's build script named a file that isn't there. Apple refuses icons with an alpha channel, and an app that doesn't say why it reads the size and time of its files (`PrivacyInfo.xcprivacy`). The least iOS was 15.0, while the page's styles need 16.2 (`color-mix`).
   - *Xcode 26 and not 27.* An app that's built with the iOS 27 SDK doesn't start without Apple's scenes ([TN3187](https://developer.apple.com/documentation/technotes/tn3187-migrating-to-the-uikit-scene-based-life-cycle)). tao uses them only if `Info.plist` has `UIApplicationSceneManifest`, and Tauri's project doesn't. So that comes before a build on the author's Mac, which has Xcode 27, and before April 2027, when Apple stops taking builds from Xcode 26.
   - *Apple asks about encryption* after every build, because the app opens sealed prints itself (ADR-0023), and no tester gets it before that's answered. The answer is the author's. On 2026-12-25 it was *Standard encryption algorithms instead of, or in addition to, using or accessing the encryption within Apple's operating system*, and *No* for France, where Apple wants a French declaration for such an app first.
6. **The specimen,** compared with the desktop's and the Android emulator's screenshots, using photos or screenshots from the iPhone.

**Accepted when:**
- One command puts a build on the author's iPhone through TestFlight.
- The specimen is right in both themes: RTL, vocalised Arabic, Uthmani text, IJMES and mixed lines.
- The iOS and WebKit versions are recorded, along with how the specimen differs from WebKitGTK. WebKit's Arabic mark bug (ADR-0011) needs a specific look, since WKWebView shares that engine.
- The build is shown to hold no network code, or the difference is reported to the author before anything else is built on it.

The macOS desktop app is built on the same Mac (ARCHITECTURE.md §12.3).

### M7 — Publishing

One command builds both apps and uploads them to TestFlight and Play's internal track. The iPhone's half, `pnpm mobile:testflight`, is there since M6. Android uploads with `eas submit --path` or `fastlane supply`. The first Android upload is done by hand, as Google Play requires.

### Later — OCR

A second way in, for books and paper only, marked *Read by camera, unverified*. It can't produce exact Arabic bytes (see the research report), so it can be dropped without harm. It also needs the author's ruling on ADR-0004 if the reader is a vision-language model.

## What can be proved where

| Linux machine (`mobile:host`) | Emulator (`mobile:test`) | Only a real phone |
|---|---|---|
| Every byte, kills and failing folders, through the real app and its files | The same on Android's own file system, with its build and permissions | The iPhone's keyboard, and those of other makers than Google |
| Layout and typography in WebKit, the iPhone's engine, in a window of a phone's size | The WebView's typography, the system bars, touch, Android's menu, and words composed as Android's keyboards do | How the iPhone's own WebKit differs (M6) |
| The copy that's made for another app, the words for a message, and the address of a link | Android's list, what the other app gets, and its browser | The iPhone's list and what each app takes from it, a link that opens, and a tap on the clock |
| Decoding from injected frames | The same | Camera speed and hand-held scanning, performance and battery |

`mobile:host` isn't part of `pnpm verify`. A change in `src/editor`, `src/mobile` or `mobile/` has to pass it too.

AGENTS.md's rule that mobile tooling doesn't apply still holds for the desktop app and the stick. It doesn't apply to `mobile/`.

## Promises on a phone

The app makes fewer promises than the stick, and it says which:

- **It can promise:** no network code in the app, no accounts, no telemetry, received text stored as untouched bytes, no false *Exact*, and the writer's own words on the disk as they were typed.
- **It can't promise:** what the phone's keyboard sees, what another app does with a text that was shared with it, what a browser does with a link, what Apple does with one that's given to its *Writing Tools* ([ADR-0032](../docs/decisions/0032-apples-writing-tools.md)), what the OS does outside the app, or that a text written on the phone outlives the phone.
- **Android can prove offline** through the missing permission. iOS has no such switch, so there it rests on the app having no network code.

## Open decisions

| Decision | Assumed until the author says otherwise | Needed by |
|---|---|---|
| Whether the phone's own backup takes the writer's texts. It's off on Android, while iOS takes them unless the app says otherwise. A text can be shared since ADR-0028, one at a time | Left out, so what was never shared is lost with the phone | Before anybody but the author writes in it |
| Writing on the phone, as ADR-0027 has it | As built | M5's acceptance |
| Spelling and grammar on the phone | Left out. The checker is a crate of its own, so it can come later, and makes the app larger | After M5 |
| Zuhd mode from the start, larger Arabic, and the keyboard's corrections, as ADR-0031 has them | As built | M5's acceptance |
| What works as in Notes, as ADR-0033 has it | As built | M5's acceptance |
| Whether a message gets the words on Android too. Its list hands every app the same, so all of them would get both, and an app that takes both shows the text twice | Every app gets the file | Before Android ships |
| Whether Android's keyboard is asked not to learn from what's typed. There's a flag for it, and iOS has none | It isn't asked | Before release |
| Whether the stick's frame rate changes | Wait for M2's bench results | M2 |
| HPKE or age for sealing (ADR-0023) | HPKE, as built | Before any sealed print is relied on |
| Android's application ID | `org.bismillah.reader`, as it was. The iPhone's is `ink.emotional.app`, because the author wants the name to be emotional. Google shows an app's ID in its address on Play and never lets it change | Before Android ships |
| Whether the project's emulator gets Android 17 | It stays on Android 15, whose WebView is older than those of phones in use. The newer image is several GB in the SDK, and `mobile/run.sh` names the image. There the system draws the menu over chosen text. The app works with it (tried with Copy, Cut, Paste and *Select all*), but Android doesn't always tell the suite what its entries are called, so its two menu tests can fail although the menu is right | Before Android ships |
| Which Android phone to test on | None for now: Android stays on the emulator, and M5's keyboard check waits for a real phone | Before Android ships |
