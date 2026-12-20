/**
 * Matching for quick open and the command palette (DESIGN.md §6). Both sides are folded
 * first, on copies only (nothing the writer typed or named is ever changed): case,
 * Latin diacritics and Arabic vocalisation are ignored, and so are the IJMES letters ʿ
 * and ʾ, so "hadith" finds "ḥadīth.md", "ilm" finds "ʿilm.md" and "سلام" finds "سَلَام.md".
 */

const cp = (...codes: number[]) => codes.map((c) => String.fromCodePoint(c)).join("");

/** Marks typed as letters that searching should look past: ʿ ʾ ʻ ‘ ’ ' and tatweel. */
const SKIPPED = new RegExp(`[${cp(0x2bf, 0x2be, 0x2bb, 0x2018, 0x2019, 0x27, 0x640)}]`, "gu");
const ALEF_WASLA = cp(0x671);
const ALEF = cp(0x627);

/** The text as searching compares it. */
export function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(SKIPPED, "")
    .replaceAll(ALEF_WASLA, ALEF)
    .toLowerCase();
}

const BOUNDARY = /[\s\-_/.()[\]]/u;

/**
 * How well `query` matches `text` (both folded), or null if it doesn't: higher is
 * better. A substring beats scattered letters; the start of the text or of a word
 * beats the middle; shorter texts win ties.
 */
export function score(query: string, text: string): number | null {
  return scoreAt(query, text, text.indexOf(query));
}

function scoreAt(query: string, text: string, at: number): number | null {
  if (!query) return 0;
  if (at >= 0) {
    const start = at === 0 ? 40 : BOUNDARY.test(text[at - 1] ?? "") ? 20 : 0;
    return 100 + query.length * 4 + start - Math.min(at, 30) * 0.5 - text.length * 0.05;
  }
  let from = 0;
  let run = 0;
  let total = 0;
  for (const ch of query) {
    const j = text.indexOf(ch, from);
    if (j < 0) return null;
    if (j === from && from > 0) {
      run += 1;
      total += 2 + run;
    } else {
      run = 0;
      total += j === 0 || BOUNDARY.test(text[j - 1] ?? "") ? 3 : 1;
    }
    from = j + ch.length;
  }
  return total - text.length * 0.05;
}

function tokens(query: string): string[] {
  return fold(query).split(/\s+/u).filter(Boolean);
}

const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/**
 * What to mark in `text` for `query`: for each word, its best place as a run of letters
 * (the start of a word first), as offsets into `text` as written. An offset never falls
 * inside a letter with its marks, and words found only as scattered letters mark nothing.
 */
export function matchRanges(query: string, text: string): [number, number][] {
  const words = tokens(query);
  if (words.length === 0) return [];
  // Each unit of the folded text, and the letter (with its marks) it came from.
  let folded = "";
  const from: [number, number][] = [];
  for (const { segment, index } of graphemes.segment(text)) {
    const part = fold(segment);
    folded += part;
    for (let i = 0; i < part.length; i++) from.push([index, index + segment.length]);
  }
  const ranges: [number, number][] = [];
  for (const word of words) {
    let at = folded.indexOf(word);
    if (at < 0) continue;
    for (let next = at; next > 0; next = folded.indexOf(word, next + 1)) {
      if (BOUNDARY.test(folded[next - 1] ?? "")) {
        at = next;
        break;
      }
    }
    const first = from[at];
    const last = from[at + word.length - 1];
    if (first && last) ranges.push([first[0], last[1]]);
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const range of ranges) {
    const end = merged.at(-1);
    if (end && range[0] <= end[1]) end[1] = Math.max(end[1], range[1]);
    else merged.push(range);
  }
  return merged;
}

export interface FileCandidate {
  path: string;
  name: string;
}

// Library nodes are immutable snapshots. A weak cache reuses folded search keys
// between keystrokes and releases them with the old listing. Check source fields
// too, so callers that update a candidate in place cannot get stale matches.
const foldedFiles = new WeakMap<
  FileCandidate,
  { sourceName: string; sourcePath: string; name: string; path: string }
>();

export function foldedFile(file: FileCandidate): { name: string; path: string } {
  let cached = foldedFiles.get(file);
  if (!cached || cached.sourceName !== file.name || cached.sourcePath !== file.path) {
    cached = {
      sourceName: file.name,
      sourcePath: file.path,
      name: fold(file.name),
      path: fold(file.path),
    };
    foldedFiles.set(file, cached);
  }
  return cached;
}

/**
 * Files for quick open, best first. Every word of the query must match the name or the
 * path; name matches count double. Ties go to recent files, then shallower paths. With
 * no query, recently opened files come first, then the rest in library order.
 */
export function rankFiles<T extends FileCandidate>(
  query: string,
  files: readonly T[],
  recent: readonly string[],
  limit = 50,
): T[] {
  return limit <= 0 ? [] : fileMatches(query, files, recent, limit, false).items;
}

/** In Everything, discard scattered matches as soon as a contiguous match is
 * found. Count before trimming so the heading covers the entire library. */
export function fileMatches<T extends FileCandidate>(
  query: string,
  files: readonly T[],
  recent: readonly string[],
  limit: number,
  preferRuns: boolean,
): { items: T[]; total: number; runs: boolean } {
  const recency = new Map(recent.map((path, i) => [path, i]));
  const rank = (f: T) => recency.get(f.path) ?? Infinity;
  const words = tokens(query);
  if (words.length === 0) {
    if (recent.length === 0)
      return { items: files.slice(0, limit), total: files.length, runs: true };
    const recentFiles: T[] = [];
    const others: T[] = [];
    for (const file of files) {
      if (recency.has(file.path)) recentFiles.push(file);
      else if (others.length < limit) others.push(file);
    }
    // Stable sort preserves library order for equal recency.
    recentFiles.sort((a, b) => rank(a) - rank(b));
    return { items: recentFiles.concat(others).slice(0, limit), total: files.length, runs: true };
  }

  type Scored = { file: T; score: number; index: number };
  const compare = (a: Scored, b: Scored) =>
    b.score - a.score ||
    rank(a.file) - rank(b.file) ||
    a.file.path.length - b.file.path.length ||
    a.file.path.localeCompare(b.file.path) ||
    a.index - b.index;
  const scored: Scored[] = [];
  let index = 0;
  let runs = false;
  let matches = 0;
  candidates: for (const file of files) {
    const order = index++;
    const { name, path } = foldedFile(file);
    let total = 0;
    let contiguous = true;
    for (const word of words) {
      const nameAt = name.indexOf(word);
      const pathAt = path.indexOf(word);
      if (nameAt < 0 && pathAt < 0) {
        if (preferRuns && runs) continue candidates;
        contiguous = false;
      }
      const inName = scoreAt(word, name, nameAt);
      const inPath = scoreAt(word, path, pathAt);
      if (inName === null && inPath === null) continue candidates;
      total += Math.max((inName ?? -Infinity) * 2, inPath ?? -Infinity);
    }
    if (contiguous && !runs) {
      runs = true;
      if (preferRuns) {
        scored.length = 0;
        matches = 0;
      }
    }
    matches++;
    if (limit <= 0) continue;
    const candidate = { file, score: total, index: order };
    // Retain only the visible best matches, rather than sorting and retaining the
    // whole library. Binary insertion preserves all existing ranking tie-breaks.
    const worst = scored.at(-1);
    if (scored.length >= limit && worst && compare(candidate, worst) >= 0) continue;
    let lo = 0;
    let hi = scored.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      const at = scored[mid];
      if (at && compare(candidate, at) < 0) hi = mid;
      else lo = mid + 1;
    }
    scored.splice(lo, 0, candidate);
    if (scored.length > limit) scored.pop();
  }
  return { items: scored.map((s) => s.file), total: matches, runs };
}

export interface CommandCandidate {
  label: string;
  aliases?: readonly string[];
}

// A phone library can supply thousands of labels on every keystroke.
const labels = new WeakMap<CommandCandidate, { source: string; folded: string }>();
function foldedLabel(command: CommandCandidate): string {
  const cached = labels.get(command);
  if (cached?.source === command.label) return cached.folded;
  const folded = fold(command.label);
  labels.set(command, { source: command.label, folded });
  return folded;
}

/** Everything omits scattered letters when every query word occurs intact
 * in some label or alias of the same candidate. */
export function contiguousCommand(query: string): (command: CommandCandidate) => boolean {
  const words = tokens(query);
  return (command) => {
    const label = foldedLabel(command);
    const aliases = command.aliases?.map(fold);
    return words.every(
      (word) => label.includes(word) || aliases?.some((alias) => alias.includes(word)),
    );
  };
}

/** Commands for the palette, best first; registry order without a query. Aliases count
 * as well as the label, so "focus" or "زهد" finds Zuhd mode. */
export function rankCommands<T extends CommandCandidate>(
  query: string,
  commands: readonly T[],
): T[] {
  const words = tokens(query);
  if (words.length === 0) return [...commands];
  const scored: { command: T; score: number }[] = [];
  commands.forEach((command) => {
    const label = foldedLabel(command);
    const aliases = command.aliases?.map(fold);
    let total = 0;
    for (const word of words) {
      let best = (score(word, label) ?? -Infinity) * 1.2;
      if (aliases) {
        for (const alias of aliases) best = Math.max(best, score(word, alias) ?? -Infinity);
      }
      if (best === -Infinity) return;
      total += best;
    }
    scored.push({ command, score: total });
  });
  return scored.sort((a, b) => b.score - a.score).map((s) => s.command);
}
