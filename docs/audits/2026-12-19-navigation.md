# Opening Search, scrolling and opening library files

19 December 2026 · Desktop · Linux

## What changed

- Search, Files, Commands and Settings share a single hover handler. Each row gets its position from its group and its index. Previously a full Files list installed 1,000 tooltip actions and searched the flat list separately for each of 500 rows. Truncation still depends on the hovered label's actual width. The controls, order, visible rows, shortcuts and colours are unchanged.
- Line direction is cached by immutable CodeMirror state and line start, up to 512 entries per state. A neutral line still inherits its displayed direction in the current viewport. A new parse or edit starts fresh. Lines that cannot begin hanging Markdown marks skip the syntax lookup. Indented continuations still go through the parser.
- Rust copies LF text directly after decoding. For CR and CRLF, it copies spans between carriage returns. UTF-8 validation, BOM handling, mixed-ending policy and read-only handling are unchanged. The editor installs the file's accessible name with the new state, saving a reconfiguration.
- An ordinary library open used to fetch the entire listing again after displaying the document. It now returns up to 20 recent paths with the document. A generation mismatch still fetches the listing. Opening through the native dialog still refreshes the library because that can change its root.

## Measurements

These are isolated host comparisons against the working tree immediately before the changes. Timings are batch medians over seven measured pairs, alternating order after warm-up. Absolute times vary with machine load.

| Workload | Before | After |
| --- | ---: | ---: |
| 250 overlapping 64-line windows, 12 lines per step | 573 ms CPU | 269 ms CPU |
| 47 non-overlapping 64-line windows | 79 ms CPU | 73 ms CPU |
| Decode 20 roughly 1 MiB mixed Arabic and English files with LF | 105 ms | 32 ms |
| Same content with CRLF | 114 ms | 43 ms |
| Library metadata for 10,000 files, 40 folders, 20 recent paths | 1,077,409 bytes | 437 bytes |

The scroll comparison ran line direction, hanging marks and Arabic runs over repeated copies of the fully parsed specimen in Node. Directions and hanging marks matched on all 121 specimen lines and 7,601 generated lines with lists, quotes, code, indentation and mixed text. This excludes layout and painting.

The decoder comparison compiled the two Rust functions with optimizations. A separate comparison of all 279,936 seven-byte strings over six representative bytes, some prefixed with a BOM, agreed on text, validity, BOM, line ending and mixed flag. Metadata sizes are compact JSON estimates for the navigation fixture, excluding the document and transport overhead. The old listing request ran after the editor switched, so the byte reduction mainly affects follow-up work.

A Svelte file-row fragment mounted in jsdom took about 448 ms before and 427 ms after for 500 rows, and 45 ms before and 41 ms after for 50 rows. This small difference is directional only. It excludes the dialog, CSS, layout and focus handling. There is no measured end-to-end modal speedup yet.

## Real-app follow-up

With a current release build, run `pnpm perf -- --parts navigation,scrolling`. Navigation now opens the fixture folder on launch because the folder test hook is debug-only. It times each scope, queries, and opening alternating English- and Arabic-named files through the workspace. Check the real-app library and panel suites for recent ordering, accessible editor names, clipped labels, focus return and keyboard navigation. Verify the specimen in both themes and at increased zoom under DESIGN §18. The headless WebKitGTK scrolling and library suites passed on Linux.
