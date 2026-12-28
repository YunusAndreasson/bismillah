import { syntaxTree } from "@codemirror/language";
import {
  Facet,
  RangeSetBuilder,
  StateEffect,
  StateField,
  type EditorState,
  type Extension,
} from "@codemirror/state";
import {
  Decoration,
  EditorView,
  ViewPlugin,
  type DecorationSet,
  type ViewUpdate,
} from "@codemirror/view";
import { heldStill, isResting, restChanged } from "./rest.ts";

/**
 * Zuhd mode (زهد), the focus mode (DESIGN.md §11.1): text outside the current paragraph
 * or sentence is drawn in `text-secondary`, never faded with opacity, so its contrast
 * stays measurable. It only decorates; the text and layout never change.
 */

export type FocusGranularity = "paragraph" | "sentence";

export const focusGranularity = Facet.define<FocusGranularity, FocusGranularity>({
  combine: (values) => values.at(-1) ?? "paragraph",
});

/** Blocks that are focused as a whole. Containers (lists, quotes) are not: their
 * paragraphs are. */
const TEXT_BLOCKS = new Set([
  "Paragraph",
  "ATXHeading1",
  "ATXHeading2",
  "ATXHeading3",
  "ATXHeading4",
  "ATXHeading5",
  "ATXHeading6",
  "SetextHeading1",
  "SetextHeading2",
  "FencedCode",
  "CodeBlock",
  "Table",
  "HTMLBlock",
  "Frontmatter",
  "LinkReference",
]);

export interface Range {
  from: number;
  to: number;
}

/** The text block around `pos`, or null on a blank line. */
function blockAt(state: EditorState, pos: number): Range | null {
  const tree = syntaxTree(state);
  for (const side of [1, -1] as const) {
    for (
      let node: ReturnType<typeof tree.resolveInner> | null = tree.resolveInner(pos, side);
      node;
      node = node.parent
    ) {
      if (TEXT_BLOCKS.has(node.name)) return { from: node.from, to: node.to };
    }
  }
  return null;
}

const sentences = new Intl.Segmenter(undefined, { granularity: "sentence" });

/**
 * The range Zuhd mode keeps in full colour: the block around the caret, or the sentence
 * within it. Trailing spaces belong to no sentence. Null when the caret is on a blank line.
 */
export function focusedRange(
  state: EditorState,
  granularity: FocusGranularity,
  head = state.selection.main.head,
): Range | null {
  const block = blockAt(state, head);
  if (!block || granularity === "paragraph") return block;
  const text = state.sliceDoc(block.from, block.to);
  const offset = head - block.from;
  let last: Range | null = null;
  for (const { segment, index } of sentences.segment(text)) {
    const end = index + segment.trimEnd().length;
    last = { from: block.from + index, to: block.from + end };
    // A caret right after a sentence's last character still belongs to it.
    if (offset <= end || offset < index + segment.length) return last;
  }
  return last;
}

/**
 * Lights the part at this place although the pen is down, for as long as somebody chooses between
 * the ways the mode can work: a phone's writer does that with the page in sight (ADR-0033).
 */
export const setExample = StateEffect.define<number | null>();

const exampleField = StateField.define<number | null>({
  create: () => null,
  update(at, tr) {
    for (const effect of tr.effects) if (effect.is(setExample)) return effect.value;
    return at === null ? null : tr.changes.mapPos(at);
  },
});

const example = (state: EditorState): number | null => state.field(exampleField, false) ?? null;

/** With the pen down (rest.ts) no part is lit, so none is dimmed either. */
const WHOLE: Range = { from: 0, to: Infinity };

const isWhole = (state: EditorState): boolean => isResting(state) && example(state) === null;

function litIn(state: EditorState): Range | null {
  if (isWhole(state)) return WHOLE;
  return focusedRange(state, state.facet(focusGranularity), example(state) ?? undefined);
}

function dimmed(view: EditorView, lit: Range | null): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>();
  const mark = Decoration.mark({ class: "cm-zuhd-dim" });
  for (const { from, to } of view.visibleRanges) {
    if (!lit) {
      builder.add(from, to, mark);
      continue;
    }
    if (from < lit.from) builder.add(from, Math.min(to, lit.from), mark);
    if (to > lit.to) builder.add(Math.max(from, lit.to), to, mark);
  }
  return builder.finish();
}

const plugin = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    private lit: Range | null;
    constructor(view: EditorView) {
      this.lit = litIn(view.state);
      this.decorations = dimmed(view, this.lit);
    }
    update(update: ViewUpdate) {
      const shown = example(update.state) !== example(update.startState);
      const moved =
        shown ||
        update.docChanged ||
        update.selectionSet ||
        restChanged(update.startState, update.state) ||
        syntaxTree(update.state) !== syntaxTree(update.startState) ||
        update.state.facet(focusGranularity) !== update.startState.facet(focusGranularity);
      const still = heldStill(update.state) && !update.docChanged && !shown;
      if (moved && !still) this.lit = litIn(update.state);
      else if (!update.viewportChanged) return;
      this.decorations = dimmed(update.view, this.lit);
    }
  },
  { decorations: (v) => v.decorations },
);

export function zuhd(): Extension {
  return [
    exampleField,
    plugin,
    EditorView.editorAttributes.of({ class: "cm-zuhd" }),
    // A drawn table has no words of the text in it to dim (editor.css).
    EditorView.editorAttributes.of(({ state }) =>
      isWhole(state) ? null : { class: "cm-zuhd-part" },
    ),
  ];
}
