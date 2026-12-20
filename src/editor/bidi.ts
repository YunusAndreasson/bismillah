import { syntaxTree } from "@codemirror/language";
import { RangeSetBuilder, type EditorState, type Extension, type Line } from "@codemirror/state";
import {
  Decoration,
  Direction,
  EditorView,
  ViewPlugin,
  type DecorationSet,
  type ViewUpdate,
} from "@codemirror/view";
import type { SyntaxNode } from "@lezer/common";
import { revealed } from "./livePreview.ts";

/**
 * Per-line direction and bidi isolation (DESIGN.md §8.6, ARCHITECTURE.md §2).
 *
 * Each line gets an explicit `dir` from the first strong character of its Markdown
 * block, skipping syntax (marks, URLs, inline code), so `- عنصر` is right-to-left and
 * `[الصفحة](https://…) inside English text` is left-to-right. Lines of one paragraph
 * share its direction. Code, frontmatter and URLs are always left-to-right, and inline
 * code and URLs are isolated so they don't reorder the Arabic around them. The isolates
 * are registered with CodeMirror so caret motion follows the visible order.
 *
 * With live preview, a rendered line isolates only what is still drawn: the code
 * without its hidden backticks, an autolink without its brackets, and nothing for a
 * link's hidden address. An isolate whose edges are hidden marks is measured from
 * those marks, and the selection would miss its first letters (Phase 4 spike).
 */

const RTL_CHAR = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/u;

/** Syntax that never decides a block's direction. */
const SKIP = new Set([
  "HeaderMark",
  "QuoteMark",
  "ListMark",
  "TaskMarker",
  "EmphasisMark",
  "StrikethroughMark",
  "CodeMark",
  "InlineCode",
  "LinkMark",
  "URL",
  "Autolink",
  "LinkTitle",
  "LinkLabel",
  "Escape",
]);
const ALWAYS_LTR = new Set(["FencedCode", "CodeBlock", "Frontmatter", "HTMLBlock", "CommentBlock"]);
const BLOCKS = new Set([
  "Paragraph",
  "ATXHeading1",
  "ATXHeading2",
  "ATXHeading3",
  "ATXHeading4",
  "ATXHeading5",
  "ATXHeading6",
  "SetextHeading1",
  "SetextHeading2",
  "TableHeader",
  "TableRow",
  "LinkReference",
]);
const ISOLATE = new Set(["InlineCode", "URL", "Autolink"]);

export type Dir = "ltr" | "rtl";

/** Direction of the first strong character in [from, to), ignoring Markdown syntax. */
export function firstStrongDirection(state: EditorState, from: number, to: number): Dir | null {
  const tree = syntaxTree(state);
  const letters = /\p{L}/gu;
  let offset = from;
  let skipTo = from;
  // Usually the first word decides. Walk text lazily and inspect only candidate
  // letters, instead of collecting every syntax mark in the whole paragraph for
  // each visible line. A skipped URL/code span can cross iterator chunks.
  for (const text of state.doc.iterRange(from, to)) {
    const base = offset;
    offset += text.length;
    if (skipTo >= offset) continue;
    letters.lastIndex = Math.max(0, skipTo - base);
    for (let match; (match = letters.exec(text));) {
      const pos = base + match.index;
      for (let node: SyntaxNode | null = tree.resolveInner(pos, 1); node; node = node.parent) {
        if (SKIP.has(node.name)) skipTo = Math.max(skipTo, node.to);
      }
      if (skipTo > pos) {
        letters.lastIndex = Math.max(letters.lastIndex, skipTo - base);
        continue;
      }
      return RTL_CHAR.test(match[0]) ? "rtl" : "ltr";
    }
  }
  return null;
}

/** The direction-deciding block for a line: its leaf block, or "ltr" for code. */
function blockFor(state: EditorState, line: Line): SyntaxNode | "ltr" | null {
  const first = line.text.search(/\S/);
  const pos = first < 0 ? line.to : line.from + first;
  for (let node: SyntaxNode | null = syntaxTree(state).resolveInner(pos, 1); node;) {
    if (ALWAYS_LTR.has(node.name)) return "ltr";
    if (BLOCKS.has(node.name)) return node;
    node = node.parent;
  }
  return null;
}

// Successive viewports overlap. Cache only the intrinsic direction (including
// null), never the fallback inherited from another line. A new editor state
// also invalidates the cache when background parsing advances without an edit.
const directions = new WeakMap<EditorState, Map<number, Dir | null>>();

export function lineDirection(state: EditorState, line: Line): Dir | null {
  let cache = directions.get(state);
  if (!cache) {
    cache = new Map();
    directions.set(state, cache);
  }
  const known = cache.get(line.from);
  if (known !== undefined) return known;
  const block = blockFor(state, line);
  const dir =
    block === "ltr"
      ? "ltr"
      : firstStrongDirection(state, block?.from ?? line.from, block?.to ?? line.to);
  // Bound memory independently of the size of the book.
  if (cache.size >= 512) cache.clear();
  cache.set(line.from, dir);
  return dir;
}

const dirDeco = {
  ltr: Decoration.line({ attributes: { dir: "ltr" } }),
  rtl: Decoration.line({ attributes: { dir: "rtl" } }),
};
const isolateDeco = Decoration.mark({
  class: "cm-isolate",
  attributes: { dir: "ltr" },
  bidiIsolate: Direction.LTR,
});

function previousDirection(state: EditorState, line: Line): Dir {
  for (let n = line.number - 1; n >= 1 && n > line.number - 200; n--) {
    const prev = state.doc.line(n);
    if (prev.text.trim() === "") continue;
    return lineDirection(state, prev) ?? "ltr";
  }
  return "ltr";
}

/** The part of an isolated node that is drawn in a rendered line, or null for none. */
function drawnPart(node: SyntaxNode): { from: number; to: number } | null {
  if (node.name === "InlineCode") {
    const marks = node.getChildren("CodeMark");
    const first = marks[0];
    const last = marks.at(-1);
    return first && last && last !== first ? { from: first.to, to: last.from } : node;
  }
  if (node.name === "Autolink") return node.getChild("URL") ?? node;
  if (node.parent?.name === "Link" || node.parent?.name === "Image") return null;
  return node;
}

function build(view: EditorView): { lines: DecorationSet; isolates: DecorationSet } {
  const lines = new RangeSetBuilder<Decoration>();
  const isolates = new RangeSetBuilder<Decoration>();
  const { state } = view;
  const open = state.field(revealed, false)?.lines;
  for (const { from, to } of view.visibleRanges) {
    let last: Dir | null = null;
    for (let pos = from; pos <= to;) {
      const line = state.doc.lineAt(pos);
      // Lines without strong text (blank lines, rules, numbers) follow the text above.
      const dir: Dir = lineDirection(state, line) ?? last ?? previousDirection(state, line);
      lines.add(line.from, line.from, dirDeco[dir]);
      if (line.text.trim() !== "") last = dir;
      pos = line.to + 1;
    }
    syntaxTree(state).iterate({
      from,
      to,
      enter(node) {
        if (ALWAYS_LTR.has(node.name)) return false;
        if (ISOLATE.has(node.name)) {
          const rendered = open && !(node.from >= open.from && node.to <= open.to);
          const part = rendered ? drawnPart(node.node) : node;
          if (part && part.to > part.from) isolates.add(part.from, part.to, isolateDeco);
          return false;
        }
        return true;
      },
    });
  }
  return { lines: lines.finish(), isolates: isolates.finish() };
}

const bidiPlugin = ViewPlugin.fromClass(
  class {
    lines: DecorationSet;
    isolates: DecorationSet;
    constructor(view: EditorView) {
      ({ lines: this.lines, isolates: this.isolates } = build(view));
    }
    update(update: ViewUpdate) {
      if (
        update.docChanged ||
        update.viewportChanged ||
        syntaxTree(update.state) !== syntaxTree(update.startState) ||
        update.state.field(revealed, false) !== update.startState.field(revealed, false)
      )
        ({ lines: this.lines, isolates: this.isolates } = build(update.view));
    }
  },
  {
    provide: (plugin) => [
      EditorView.decorations.of((view) => view.plugin(plugin)?.lines ?? Decoration.none),
      EditorView.decorations.of((view) => view.plugin(plugin)?.isolates ?? Decoration.none),
      EditorView.bidiIsolatedRanges.of((view) => view.plugin(plugin)?.isolates ?? Decoration.none),
    ],
  },
);

export function bidi(): Extension {
  return [EditorView.perLineTextDirection.of(true), bidiPlugin];
}
