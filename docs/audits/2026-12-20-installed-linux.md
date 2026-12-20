# Linux desktop check, 20 December 2026

Compared the installed Arch package `1.0.0.r157.g905452f-1` with a local
`-2` build of the same revision plus the desktop fixes. Used the real Tauri
webview through tauri-driver on a private X display with temporary documents
and isolated settings. This leaves the writer's library and desktop alone.
The packaged binary was exercised directly before installation.

## Findings

- Open a large book and type while the editor is waiting for the open reply.
  The installed build lost the last character. The patched build keeps the
  original editor and saves the edit there. Checked the exact bytes of a
  vocalised Arabic document with a UTF-8 BOM and CRLF. The destination stayed
  unchanged. The debug suite also injects a full disk and retries the save
  (`open-race.e2e.ts`). Rust checks for an external modification on resume.
- Leave a recovery offer pending and open a different file of the same name.
  The offer now survives until the corresponding file opens
  (`recovery-missing.e2e.ts`).
- Move down in Search, press Escape and reopen. The first result is selected
  again. Expand Line length and move the pointer over a different row. The
  control stays open and retains focus (`panels.e2e.ts`).
- A folder with more than 500 files now shows the same cutoff hint as the
  library root. A separate list key lets the webview replace the folder
  listing when switching between browsing and filtered results.

On both builds, launching a second file through the Linux desktop entry while
typing saved the first file and opened the requested file. The second filename
included Arabic, spaces, an ampersand and a hash. Also checked the narrow
window in dark mode with text at 200%.

## Timing

Ran `pnpm perf -- --binary <path> --parts navigation,scrolling` on each
release binary in sequence after the other suites finished. Four rounds in
a 10,000-file library produced 52 query measurements.

| Time to paint (ms)             | Installed | Patched |
| ----------------------------- | --------: | ------: |
| Browse Part 25/ (250 files)   | 1630–1733 |  82–100 |
| Filter to Part 25/notes       | 1030–1137 |   56–68 |
| Query, median                 |        95 |      64 |
| Query, 95th percentile        |      1673 |     161 |
| Open Files, median            |       145 |     157 |
| Open a library file, median   |        54 |      55 |
| Open Settings, median         |        55 |      55 |
| Open Search, median           |        57 |      51 |
| Open Commands, median         |        55 |      60 |

Repeated scrolling alone in both orders. Median frame intervals in a 1 MB
document were 18, 30 and 18 ms installed and 31, 18 and 22 ms patched. Neither
build exposed a virtual spacer at the centre in 720 reversal frames. Timing
varied with machine load. The consistent speedup was switching between folder
listings and filtered results.
