# Typing and Search performance

19 December 2026 · Linux · Node 26.13.1

The biggest avoidable cost was scanning a long paragraph for URL, code and link context on ordinary letters. Typing now checks whether a conversion is possible first. Quotes still follow the nearest letter within 200 code points. Even on a long line, an earlier backtick or link opener still triggers the full context check.

Search now reuses the folder list and recent results while the library snapshot is unchanged. Within a folder it traverses that folder's children, preserving tree order and the exclusion of unavailable entries. Opening another file can change which recent result is hidden without rebuilding the list.

## Measurements

Each cell gives median CPU milliseconds per batch, before → after. Two Node processes tested both versions in alternating order, reversing the starting version for the second process. Each workload had two warm-up pairs and seven measured pairs. The baseline was the working tree immediately before these optimizations, including the earlier folder ambiguity fix. CPU includes all process threads. Host load varied substantially.

| Batch | Run 1 | Run 2 |
| --- | ---: | ---: |
| 100 mixed-script edits starting at 256 UTF-16 units | 33.99 → 17.01 | 12.60 → 2.57 |
| 100 mixed-script edits starting at 8,192 units | 314.58 → 3.42 | 76.90 → 0.90 |
| 12 queries inside one folder | 99.62 → 10.95 | 69.16 → 8.89 |
| 100 empty Everything searches with history | 176.28 → 1.91 | 118.98 → 1.19 |
| 12 whole-library queries | 218.03 → 229.21 | 90.16 → 82.39 |

The edit workload appended English and vocalised Arabic with quotes and ellipses using CodeMirror state transactions and typing aids. It excluded the Markdown parser, layout, rendering and IPC. A separate deterministic comparison checked the resulting text, conversion plan and exclusion decision on 10,000 generated edits across punctuation and transliteration settings. All matched.

Search used 100 folders with 198 files each, 20 recent paths and empty command and settings lists. The queries were `n`, `no`, `not`, `note`, `notes`, `س`, `سل`, `سلا`, `سلام`, `hadith`, `part 2` and `nxyz`, either across the library or prefixed with `Part 85/`. Returned paths agreed for the query batches. The empty search compared result counts. The numbers cover warm lookups, excluding the first scan of a new listing. Whole-library timings were inconclusive.

## Verification

The unit suites in `src/editor/typingAids.test.ts` and `src/core/panels.test.ts` cover supplementary characters, distant inline markers and refreshed library snapshots. The desktop navigation benchmark now uses the current Search field and option roles and includes folder queries. Run `pnpm perf -- --parts typing,navigation` with a current release build for end-to-end timings. The debug app passed the typing aids suite. Painted frame times remain unmeasured.
