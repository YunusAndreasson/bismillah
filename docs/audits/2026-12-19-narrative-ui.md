# Where the desktop editor asks writers to read instructions

19 December 2026 · Design review · Recommendations only

The writing surface already sets the right standard. In the [specimen](../../tests/visual/baselines/specimen-top-light-1280-rendered.png), the document takes the reading space. The status line supplies a fact the page cannot show on its own, that changes to a sample will disappear.

For each screen, cover the explanatory sentence. Can a writer still predict what the next action will affect, see what changed and find a way back? If the answer is no, check the control's placement, label and state before editing the sentence.

## 1. Make the keyboard hints trustworthy

In [Line length](../../tests/visual/baselines/search-settings-measure-dark-1280.png), Narrow, Standard and Wide already show the choices and the active value. The footer simultaneously promises “Enter or Esc done” and “Esc close”. The first Escape folds the row. The second closes Search.

[Panel.svelte](../../src/ui/Panel.svelte) also appends “Tab Everything” while focus is inside the row. The scope shortcut belongs to the search field. Even with the row folded, the footer advertises arrow adjustments when the caret is mid-query or the query contains RTL text. In those cases the arrows edit the query. A similar mismatch applies to Delete in [Files](../../tests/visual/baselines/search-files-arabic-light-1280.png) when characters follow the caret.

**First change.** Derive hints from the same conditions as the key handlers. While a row is open, show only its own keys. Bring back scope switching and closing when focus returns to the field. Keep useful, otherwise invisible shortcuts such as F2 and Backspace reset. Preserve the fixed palette height and the [Commands](../../tests/visual/baselines/search-commands-dark-640.png) layout. Update DESIGN §6 to describe when the footer changes.

**Check.** Open Line length, press Escape twice and compare each result with the preceding footer. Move the caret in a query without changing the highlighted row. Verify hints update on pointer selection as well as keyboard movement. Repeat with Arabic input and with Delete in a scratch library.

## 2. Make scope apparent before a click

The [mixed-script selection](../../tests/visual/baselines/format-bar-mixed-narrow.png) puts a font name beside Bold and Italic. The selection implies that all three affect these words. The font actually changes the display of every document. [FormatBar.svelte](../../src/ui/FormatBar.svelte) explains that twice, on hover and inside the menu. A writer using the keyboard can reach the menu before seeing the distinction.

**Recommendation.** Keep selection and block actions on the bar. Leave Writing font in Settings, reachable through Search. This would change [ADR-0019](../decisions/0019-formatting-bar.md) and needs a superseding decision. If direct access stays, label the trigger “App font” and show the selected family inside the menu. Retain the scope note until the label has been tested.

**Check.** Select an Arabic word in an English sentence. Before opening the menu, ask which words will change. Repeat with keyboard focus via F6. A correct prediction matters more than a shorter tooltip.

## 3. Put the next action within sight

In the [480 × 360 print dialog](../../tests/visual/baselines/print-light-480.png), the visible instruction ends at “Open bismillah”. The app name and what to do next require scrolling. Start and Done remain visible. For a library, [PrintDialog.svelte](../../src/ui/PrintDialog.svelte) adds timing, repetition, missing texts and resumption to the same paragraph.

**Recommendation.** Keep the exposure warning visible. Put “Scan with bismillah Reader” next to the code and “Check your phone for completion” beside the controls. Group estimated first-pass time with the library count. Keep the current filename and position together. Put repeat and resume details in the Guide, with a brief reminder when paused. Retain omissions and unsaved-edit warnings. The desktop can report which code it shows. Only the phone can confirm receipt under ADR-0021.

**Check.** At minimum size, before scrolling, can a writer identify the reader, exposure risk and where to check completion? Test still, moving, paused and incomplete library cases.

## 4. Cut repetition in everyday panels

| Surface | Proposed treatment | Information to preserve |
| --- | --- | --- |
| Find | Let a named Find field invite typing. Put Enter and Shift+Enter on Next and Previous as shortcuts. Shorten successful feedback to “Match found” since the match may be off screen. | Keep polite announcements, no matches and invalid pattern feedback. The existing search stops at the first hit. Avoid counting the whole document for cosmetic feedback. |
| Go to line | Replace the syntax paragraph with examples such as `12` · `+10` · `-10` · `50%` · `12:4`. | Keep “Columns start at 0”, a spoken description and correctable errors. |
| Settings | Try “Show formatting bar on selection” without a second sentence. Try “Grammar suggestions” with “English only”. | Keep consequences a label cannot show, including file contents, language overrides, font fallback and immediate application. |
| Welcome | Keep the three file actions and Guide. Test a visible drop target during drag before removing the drop hint. | A resting window gives no other signal that it accepts folders as well as files. |

These proposals touch [interface copy](../../src/core/copy.ts) and DESIGN §§6 and 13. Keep accessible descriptions available independently of visible text. Leave the Guide and About as places writers deliberately visit to read.

## Evidence and limits

Reviewed current desktop source and the six linked repository baselines. The screenshots are historical and may differ from the working tree. The debug build passed. Follow-up WebKitGTK captures confirmed the Arabic file search and the open Line length row in Settings. Zoom and AT-SPI checks remain manual. No user study was conducted. The phone app, stick setup and website are outside this review.
