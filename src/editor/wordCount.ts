/**
 * Word count and reading time for the status line (DESIGN.md §12). Information, not a
 * target. Frontmatter and URLs are not prose, so they don't count; the Basmallah opening
 * is not in the text at all (ADR-0008).
 */

import type { Text } from "@codemirror/state";
import { frontmatterEnd } from "./dialect.ts";

/** Link targets, autolinks and bare URLs. */
const URLS =
  /\]\([^)\s]*(?:\s+"[^"]*")?\)|<[a-z][a-z0-9+.-]*:[^>\s]*>|\b(?:https?:\/\/|www\.)\S+/giu;

const words = new Intl.Segmenter(undefined, { granularity: "word" });

function proseOf(text: string): string {
  const end = frontmatterEnd(text);
  return (end === null ? text : text.slice(end)).replace(URLS, " ");
}

function segmentedCount(prose: string): number {
  let count = 0;
  for (const segment of words.segment(prose)) if (segment.isWordLike) count++;
  return count;
}

export function countWords(text: string): number {
  return segmentedCount(proseOf(text));
}

/** Reuse unchanged lines' segmentation after a typing pause. Newlines are word
 * boundaries, including for Arabic and dictionary-segmented scripts. Strip metadata
 * and URLs before splitting: a link title or frontmatter can span multiple lines.
 * Keep only the current document's lines, so deleted text and old files aren't held.
 */
export class WordCounter {
  #lines = new Map<string, number>();

  // CodeMirror shares unchanged subtrees between revisions. Only weak keys
  // refer to them here, so the counter doesn't keep an old document alive.
  #totals = new WeakMap<Text, number | null>();

  countDoc(doc: Text): number {
    const end = frontmatterEnd(doc);
    if (end === doc.length) {
      this.#lines.clear();
      return 0;
    }
    const prose = end === null ? doc : doc.slice(end + 1);
    const total = this.#subtotal(prose, new Map());
    if (total === null) return this.count(doc.toString());
    this.#lines.clear();
    return total;
  }

  #subtotal(part: Text, repeated: Map<string, number>): number | null {
    const cached = this.#totals.get(part);
    if (cached !== undefined) return cached;
    let total = 0;
    if (part.children) {
      for (const child of part.children) {
        const count = this.#subtotal(child, repeated);
        if (count === null) return null;
        total += count;
      }
    } else {
      for (const line of part.iterLines()) {
        if (!line) continue;
        let count = repeated.get(line);
        if (count === undefined) {
          // A Markdown link title can cross a line (and subtree) boundary.
          // In that case strip URLs on the whole document, as in countWords.
          if (line.includes("](") && /\]\([^\s)]*(?:\s+(?:"[^"]*)?)?$/u.test(line)) {
            this.#totals.set(part, null);
            return null;
          }
          count = segmentedCount(line.replace(URLS, " "));
          // Bound temporary storage even in a book with all unique lines.
          if (repeated.size < 2048) repeated.set(line, count);
        }
        total += count;
      }
    }
    this.#totals.set(part, total);
    return total;
  }

  count(text: string): number {
    const next = new Map<string, number>();
    let total = 0;
    for (const line of proseOf(text).split("\n")) {
      let count = next.get(line) ?? this.#lines.get(line);
      if (count === undefined) count = segmentedCount(line);
      next.set(line, count);
      total += count;
    }
    this.#lines = next;
    return total;
  }
}

/** Minutes at an unhurried 230 words a minute; at least one for any text. */
export function readingMinutes(wordCount: number): number {
  return wordCount === 0 ? 0 : Math.max(1, Math.round(wordCount / 230));
}
