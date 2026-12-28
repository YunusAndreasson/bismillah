import { ensureSyntaxTree, syntaxTree } from "@codemirror/language";
import { EditorState, type ChangeSpec } from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";
import { markdownDialect } from "../editor/dialect.ts";
import { addressOf } from "./links.ts";

/** What the messages of a phone are known to take. Whoever has more to say sends the file. */
const LONGEST = 20_000;

function read(text: string): EditorState {
  const state = EditorState.create({ doc: text, extensions: markdownDialect() });
  ensureSyntaxTree(state, state.doc.length, 1000);
  return state.update({}).state;
}

/**
 * A text as somebody reads it in a message (ADR-0033): its words, without the marks that only an
 * editor of Markdown draws. It's what the page shows with the pen down, as far as plain letters
 * can: a list has its bullets, a link its address after it, and a table is as it was typed. Null
 * for a text that is no message, being too long for one or without a word.
 */
export function wordsOf(text: string): string | null {
  if (text.length > LONGEST) return null;
  const state = read(text);
  const { doc } = state;
  const changes: ChangeSpec[] = [];

  const cut = (from: number, to: number, insert = ""): void =>
    void changes.push({ from, to, insert });
  const cutLines = (from: number, to: number): void =>
    cut(doc.lineAt(from).from, Math.min(doc.lineAt(to).to + 1, doc.length));
  /** How many spaces there are right after a place in a line. */
  const spaces = (at: number): number =>
    /^[ \t]*/.exec(state.sliceDoc(at, doc.lineAt(at).to))?.[0].length ?? 0;
  const mark = ({ from, to }: SyntaxNode): void => cut(from, to);

  /** `[^1]` keeps its number in brackets, and loses the colon where it's explained. */
  function footnote({ from, to }: SyntaxNode): boolean {
    if (state.sliceDoc(from, from + 2) !== "[^") return false;
    cut(from + 1, from + 2);
    if (from === doc.lineAt(from).from && state.sliceDoc(to, to + 1) === ":") cut(to, to + 1);
    return true;
  }

  function link(node: SyntaxNode): void {
    if (footnote(node)) return;
    const address = addressOf(state, node);
    const marks = node.getChildren("LinkMark");
    const open = marks[0];
    const close = marks.find(({ from }) => state.sliceDoc(from, from + 1) === "]");
    if (address === null || !open || !close) return;
    const words = state.sliceDoc(open.to, close.from);
    mark(open);
    cut(close.from, node.to, node.name === "Link" && address !== words ? ` (${address})` : "");
  }

  const plain: Partial<Record<string, (node: SyntaxNode) => void>> = {
    Frontmatter: ({ from, to }) => cutLines(from, to),
    HeaderMark(node) {
      const { from, to, parent } = node;
      if (parent?.name.startsWith("Setext")) cutLines(from, to);
      else if (parent?.from === from) cut(from, to + spaces(to));
      else mark(node);
    },
    QuoteMark: ({ from, to }) => cut(from, to + Math.min(spaces(to), 1)),
    ListMark({ from, to, parent }) {
      // A box to tick is as plain as it can be: `- [ ]`.
      if (parent?.parent?.name === "BulletList" && !parent.getChild("Task")) cut(from, to, "•");
    },
    CodeMark(node) {
      if (node.parent?.name === "FencedCode") cutLines(node.from, node.to);
      else mark(node);
    },
    EmphasisMark: mark,
    StrikethroughMark: mark,
    Escape: ({ from }) => cut(from, from + 1),
    HardBreak({ from }) {
      if (state.sliceDoc(from, from + 1) === "\\") cut(from, from + 1);
    },
    Link: link,
    Image: link,
    Autolink: (node) => node.getChildren("LinkMark").forEach(mark),
    // Its address stands where the link is.
    LinkReference(node) {
      const label = node.getChild("LinkLabel");
      if (!label || !footnote(label)) cutLines(node.from, node.to);
    },
  };
  syntaxTree(state).iterate({ enter: ({ name, node }) => plain[name]?.(node) });
  return state.update({ changes }).newDoc.toString().trim() || null;
}
