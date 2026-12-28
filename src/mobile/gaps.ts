import { syntaxTree } from "@codemirror/language";
import {
  RangeSetBuilder,
  type EditorState,
  type Extension,
  type Line,
  type Text,
} from "@codemirror/state";
import {
  Decoration,
  ViewPlugin,
  type DecorationSet,
  type EditorView,
  type ViewUpdate,
} from "@codemirror/view";
import type { SyntaxNode } from "@lezer/common";

/** Nothing on it, or in a quotation nothing but its marks. */
const BLANK = /^[\s>]*$/;

/** Their lines are lines, blank or not. */
const LINES = new Set(["FencedCode", "CodeBlock", "Frontmatter", "HTMLBlock", "CommentBlock"]);

/** The last line isn't blank to begin with, because the next words go there. */
const isBlank = (doc: Text, line: number): boolean =>
  line < doc.lines && BLANK.test(doc.line(line).text);

/**
 * Whether this is a blank line that parts two paragraphs. With two of them, new words go on the
 * first, right after Enter, and with three or more on one in between. Those are whole lines from
 * the start, so that nothing moves when the first letter is there.
 */
export function isGap(state: EditorState, { number, from }: Line): boolean {
  const { doc } = state;
  if (number === 1 || !isBlank(doc, number)) return false;
  const last = !isBlank(doc, number + 1);
  const first = !isBlank(doc, number - 1);
  if (!last && !(first && isBlank(doc, number + 2))) return false;
  let node: SyntaxNode | null = syntaxTree(state).resolveInner(from, 1);
  for (; node; node = node.parent) if (LINES.has(node.name)) return false;
  return true;
}

const gap = Decoration.line({ class: "cm-gap" });

function build({ state, visibleRanges }: EditorView): DecorationSet {
  const lines = new RangeSetBuilder<Decoration>();
  for (const { from, to } of visibleRanges)
    for (let pos = from; pos <= to;) {
      const line = state.doc.lineAt(pos);
      if (isGap(state, line)) lines.add(line.from, line.from, gap);
      pos = line.to + 1;
    }
  return lines.finish();
}

/** Marks those lines, because on a phone it takes less than a whole line to part two paragraphs
 * (mobile.css). */
export const gaps: Extension = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    constructor(view: EditorView) {
      this.decorations = build(view);
    }
    update({ view, state, startState, docChanged, viewportChanged }: ViewUpdate): void {
      if (docChanged || viewportChanged || syntaxTree(state) !== syntaxTree(startState))
        this.decorations = build(view);
    }
  },
  { decorations: (plugin) => plugin.decorations },
);
