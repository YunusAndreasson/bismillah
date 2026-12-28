import { language, syntaxTree } from "@codemirror/language";
import {
  ChangeSet,
  EditorSelection,
  findClusterBreak,
  type EditorState,
  type TransactionSpec,
} from "@codemirror/state";
import type { SyntaxNode, Tree } from "@lezer/common";

/**
 * Formatting a selection (ADR-0019): explicit, undoable commands that only insert or
 * remove Markdown marks around the writer's words and never touch the words themselves
 * (AGENTS.md, "The writer's trust" rule 3). Everything written is plain Markdown, and a
 * mark the parser wouldn't read as that mark isn't written at all. Pure functions over
 * the state, so each rule is tested here; the bar and the commands only dispatch what
 * they return.
 */

export type Mark = "bold" | "italic" | "strike" | "code";
export type Block = "text" | "h1" | "h2" | "h3" | "quote" | "bullet" | "numbered";

/** The user event of every edit here: one undoable step that keeps the bar in place. */
export const FORMAT_EVENT = "input.format";

interface Span {
  from: number;
  to: number;
}

/** Words that get a mark, those of its kind that come off them for it, and whether they're
 * the writer's own `*`, so that `*this*` doesn't become `_this_`. */
interface Words extends Span {
  marks?: readonly Span[];
  star?: boolean;
}

const NODE: Record<Mark, string> = {
  bold: "StrongEmphasis",
  italic: "Emphasis",
  strike: "Strikethrough",
  code: "InlineCode",
};

const MARK_NODE: Record<Mark, string> = {
  bold: "EmphasisMark",
  italic: "EmphasisMark",
  strike: "StrikethroughMark",
  code: "CodeMark",
};

/** Text blocks a mark can go in. Code, tables, frontmatter and raw HTML aren't among them. */
const TEXT_BLOCK = /^(?:Paragraph|ATXHeading[1-6]|SetextHeading[12])$/;
/** Inline nodes a mark may not cut through, so a span grows to take them whole. */
const INLINE =
  /^(?:Emphasis|StrongEmphasis|Strikethrough|InlineCode|Link|Image|Autolink|Escape|Entity)$/;
/** Where the text isn't prose, so nothing can be wrapped inside it. */
const LITERAL = /^(?:InlineCode|URL|LinkTitle|LinkLabel|Autolink)$/;
/** Blocks whose lines "Turn into" leaves alone. */
const FIXED_BLOCK =
  /^(?:Frontmatter|FencedCode|CodeBlock|Table|HTMLBlock|LinkReference|HorizontalRule|CommentBlock|ProcessingInstructionBlock)$/;

const INLINE_MARK = /^(?:Emphasis|Strikethrough|Code|Link)Mark$/;

const WORD = /[\p{L}\p{N}\p{M}]/u;

function enclosing(state: EditorState, span: Span, name: RegExp | string): SyntaxNode | null {
  const test = (n: string) => (typeof name === "string" ? n === name : name.test(n));
  for (
    let node: SyntaxNode | null = syntaxTree(state).resolveInner(span.from, 1);
    node;
    node = node.parent
  ) {
    if (test(node.name) && node.from <= span.from && node.to >= span.to) return node;
  }
  return null;
}

/** A position never falls between a letter and its vowel marks: a mark there would
 * detach them from the letter. */
function onCluster(state: EditorState, pos: number, forward: boolean): number {
  const line = state.doc.lineAt(pos);
  const at = pos - line.from;
  if (at === 0 || at === line.length) return pos;
  const next = findClusterBreak(line.text, at, true);
  const back = findClusterBreak(line.text, next, false);
  if (back === at) return pos;
  return line.from + (forward ? next : back);
}

/** Grows a span until it cuts no inline node in two. Where it has only one of a pair of marks, that
 * one stays outside: a double click takes the `_` at the end of a word for a letter. */
function whole(state: EditorState, start: Span, block: SyntaxNode): Span {
  const span = { ...start };
  for (let changed = true; changed;) {
    changed = false;
    syntaxTree(state).iterate({
      from: Math.max(block.from, span.from - 1),
      to: Math.min(block.to, span.to + 1),
      enter(node) {
        if (!INLINE.test(node.name)) return;
        if (node.from < span.from && node.to > span.from && node.to < span.to) {
          span.from = node.from;
          changed = true;
        }
        if (node.to > span.to && node.from < span.to && node.from > span.from) {
          span.to = node.to;
          changed = true;
        }
        const { firstChild: first, lastChild: last } = node.node;
        if (node.to === span.to && node.from < span.from && last && last.from >= span.from) {
          span.to = last.from;
          changed = true;
        } else if (node.from === span.from && node.to > span.to && first && first.to <= span.to) {
          span.from = first.to;
          changed = true;
        }
      },
    });
  }
  return span;
}

/** A block's text with its lines joined and every letter still in its place. The marks of a
 * quote aren't its words, and would end the paragraph for the parser. */
const wordsOf = (state: EditorState, { from, to }: Span): string =>
  state.sliceDoc(from, to).replace(/\n[\s>]*/g, (gap) => " ".repeat(gap.length));

/** The part of each text block that's in `from` to `to`, without the spaces around it and
 * without block marks: a span can't cross a blank line, and `** word **` isn't emphasis. */
function spans(state: EditorState, { from, to }: Span = state.selection.main): Span[] {
  const found: Span[] = [];
  syntaxTree(state).iterate({
    from,
    to,
    enter(node) {
      if (!TEXT_BLOCK.test(node.name)) return;
      const block = node.node;
      let start = Math.max(from, block.from);
      let end = Math.min(to, block.to);
      for (const mark of block.getChildren("HeaderMark")) {
        if (mark.from === block.from) {
          start = Math.max(start, mark.to);
        } else if (mark.from > block.from) {
          end = Math.min(end, mark.from);
        }
      }
      const text = wordsOf(state, block).slice(start - block.from, end - block.from);
      const lead = text.length - text.trimStart().length;
      const trail = text.length - text.trimEnd().length;
      if (lead === text.length) return false;
      start = onCluster(state, start + lead, false);
      end = onCluster(state, end - trail, true);
      found.push(whole(state, { from: start, to: end }, block));
      return false;
    },
  });
  return found;
}

function blockIsFixed(state: EditorState, pos: number, side: -1 | 1 = 1): boolean {
  for (
    let node: SyntaxNode | null = syntaxTree(state).resolveInner(pos, side);
    node;
    node = node.parent
  ) {
    if (FIXED_BLOCK.test(node.name)) return true;
  }
  return false;
}

function isActive(state: EditorState, span: Span, mark: Mark): boolean {
  return enclosing(state, span, NODE[mark]) !== null;
}

/** Takes in the words within a span or right beside it that have the mark already. They all
 * get one pair, because `**l**oaves****` would be mostly asterisks. */
function withMarked(state: EditorState, span: Span, mark: Mark): Words {
  if (mark === "code") return span;
  const marks: Span[] = [];
  let { from, to } = span;
  syntaxTree(state).iterate({
    ...span,
    enter({ name, node }) {
      if (name !== NODE[mark]) return;
      from = Math.min(from, node.from);
      to = Math.max(to, node.to);
      marks.push(...removeMarks(node, mark));
    },
  });
  marks.sort((a, b) => a.from - b.from);
  return {
    from,
    to,
    marks,
    star: marks.some(({ from }) => state.sliceDoc(from, from + 1) === "*"),
  };
}

/** Whether a mark can be added here: not inside code or an address, and code can't hold
 * other marks, which would then read as literal asterisks. */
function canWrap(state: EditorState, span: Words, mark: Mark): boolean {
  if (enclosing(state, span, LITERAL)) return false;
  if (mark === "code") {
    if (state.sliceDoc(span.from, span.to).includes("`")) return false;
    let inline = false;
    syntaxTree(state).iterate({
      from: span.from,
      to: span.to,
      enter(node) {
        if (INLINE.test(node.name) && node.from < span.to && node.to > span.from) inline = true;
      },
    });
    if (inline) return false;
  }
  return readsAsMark(state, span, mark);
}

/**
 * Whether the parser would read the words as this mark, and every mark around and among
 * them as before: `**"word"**x` is only asterisks, because a closing mark can't sit
 * between punctuation and a letter.
 */
function readsAsMark(state: EditorState, words: Words, mark: Mark): boolean {
  const { from, to, marks = [] } = words;
  const parser = state.facet(language)?.parser;
  const block = enclosing(state, words, TEXT_BLOCK);
  if (!parser || !block) return false;
  const text = wordsOf(state, block);
  const between = (from: number, to: number) => text.slice(from - block.from, to - block.from);
  const bare = [...marks, { from: to, to }]
    .map((off, i) => between(marks[i - 1]?.to ?? from, off.from))
    .join("");

  const insert = markFor(state, words, mark);
  const before = between(block.from, from) + insert;
  const read = parser.parse(before + bare + insert + between(to, block.to));
  const start = before.length;
  const end = start + bare.length;
  let isIn = false;
  read.iterate({
    from: start,
    to: end,
    enter(node) {
      if (node.name === NODE[mark] && node.from < start && node.to > end) isIn = true;
    },
  });
  const off = marks.reduce((length, { from, to }) => length + to - from, 0);
  return isIn && marksIn(read) === marksIn(syntaxTree(state), block) - off + 2 * insert.length;
}

/** How much of the text is marks. */
function marksIn(tree: Tree, { from, to }: Span = { from: 0, to: tree.length }): number {
  let length = 0;
  tree.iterate({
    from,
    to,
    enter({ name, from, to }) {
      if (INLINE_MARK.test(name)) length += to - from;
    },
  });
  return length;
}

/** `_` can't open or close inside a word; `*` can, so a word's part takes `*`. Neither can
 * the marks around it, with a `_` beside them. */
function markFor(state: EditorState, { from, to, star }: Words, mark: Mark): string {
  if (mark === "bold") return "**";
  if (mark === "strike") return "~~";
  if (mark === "code") return "`";
  const before = /.?[*_~]*$/su.exec(state.sliceDoc(Math.max(0, from - 8), from));
  const after = /^[*_~]*.?/su.exec(state.sliceDoc(to, to + 8));
  return star || WORD.test(before?.[0] ?? "") || WORD.test(after?.[0] ?? "") ? "*" : "_";
}

const mapped = (pos: number, steps: readonly ChangeSet[], side: -1 | 1): number =>
  steps.reduce((pos, changes) => changes.mapPos(pos, side), pos);

const inOne = (steps: readonly ChangeSet[]): ChangeSet =>
  steps.reduce((all, changes) => all.compose(changes));

/** The edit's selection: the same words, on the inside of any mark added at its edges. */
function keepSelection(state: EditorState, ...steps: ChangeSet[]): TransactionSpec {
  const { anchor, head, from, to } = state.selection.main;
  const mappedFrom = mapped(from, steps, 1);
  const mappedTo = Math.max(mappedFrom, mapped(to, steps, -1));
  return {
    changes: inOne(steps),
    selection:
      anchor <= head
        ? EditorSelection.range(mappedFrom, mappedTo)
        : EditorSelection.range(mappedTo, mappedFrom),
    userEvent: FORMAT_EVENT,
    scrollIntoView: false,
  };
}

/** What takes the mark off its words. */
export function removeMarks(node: SyntaxNode, mark: Mark): Span[] {
  const marks = node.getChildren(MARK_NODE[mark]);
  const first = marks[0];
  const last = marks.at(-1);
  if (!first || !last || first === last) return [];
  return [
    { from: first.from, to: first.to },
    { from: last.from, to: last.to },
  ];
}

/** What takes off the marks that all these words have, and then what gives them theirs. */
function wrapping(state: EditorState, all: readonly Words[], mark: Mark): ChangeSet[] {
  const bare = state.changes(all.flatMap(({ marks = [] }) => marks));
  const added = all.flatMap((words) => {
    const insert = markFor(state, words, mark);
    return [words.from, words.to].map((at) => ({ from: bare.mapPos(at), insert }));
  });
  return [bare, ChangeSet.of(added, bare.newLength)];
}

/** What gives these words the mark, wherever it can go and they don't have it. */
export function addMarks(state: EditorState, range: Span, mark: Mark, star = false): ChangeSet {
  const all = spans(state, range)
    .filter((span) => !isActive(state, span, mark))
    .map((span) => withMarked(state, span, mark))
    .map((words) => ({ ...words, star: star || words.star === true }))
    .filter((words) => canWrap(state, words, mark));
  return inOne(wrapping(state, all, mark));
}

/** The words with this mark that a caret is among, or right after them and their mark. */
export function markedAt(
  state: EditorState,
  pos: number,
  mark: Mark,
  where: "among" | "after",
): SyntaxNode | null {
  let node: SyntaxNode | null = syntaxTree(state).resolveInner(pos, -1);
  for (; node; node = node.parent)
    if (node.name === NODE[mark] && (where === "after" ? node.to === pos : node.to > pos))
      return node.from < pos ? node : null;
  return null;
}

/** Whether what's typed here is prose, which a mark can go in. */
export const takesMarks = (state: EditorState, pos: number): boolean =>
  !blockIsFixed(state, pos, -1) &&
  !blockIsFixed(state, pos) &&
  !enclosing(state, { from: pos, to: pos }, LITERAL);

/** Adds the mark to the selection, or takes it off if all of the selection has it. */
export function toggleMark(state: EditorState, mark: Mark): TransactionSpec | null {
  const { main } = state.selection;
  if (main.empty) return toggleAtCaret(state, mark);
  const found = spans(state);
  if (!found.length) return null;
  if (found.every((span) => isActive(state, span, mark))) {
    const seen = new Set<number>();
    const changes = found.flatMap((span) => {
      const node = enclosing(state, span, NODE[mark]);
      if (!node || seen.has(node.from)) return [];
      seen.add(node.from);
      return removeMarks(node, mark);
    });
    return changes.length ? keepSelection(state, state.changes(changes)) : null;
  }
  const all = found
    .filter((span) => !isActive(state, span, mark))
    .map((span) => withMarked(state, span, mark));
  if (!all.every((words) => canWrap(state, words, mark))) return null;
  return keepSelection(state, ...wrapping(state, all, mark));
}

/** A caret takes the mark on the word it's in. An empty pair isn't Markdown (`****` is a
 * rule, `~~~~` a code fence), so away from a word nothing happens. */
function toggleAtCaret(state: EditorState, mark: Mark): TransactionSpec | null {
  const pos = state.selection.main.head;
  const node = enclosing(state, { from: pos, to: pos }, NODE[mark]);
  if (node) {
    const changes = removeMarks(node, mark);
    if (!changes.length) return null;
    const set = state.changes(changes);
    return {
      changes: set,
      selection: EditorSelection.cursor(set.mapPos(pos, 1)),
      userEvent: FORMAT_EVENT,
    };
  }
  const word = state.wordAt(pos);
  if (!word || !enclosing(state, word, TEXT_BLOCK)) return null;
  // CodeMirror takes `_` for a letter, but at the edge of a word it's a mark, and stays outside.
  const text = state.sliceDoc(word.from, word.to);
  const letters = text.replace(/^_+|_+$/g, "");
  if (!letters) return null;
  const from = word.from + text.indexOf(letters);
  const span = {
    from: onCluster(state, from, false),
    to: onCluster(state, from + letters.length, true),
  };
  const words = withMarked(state, span, mark);
  if (!canWrap(state, words, mark)) return null;
  const steps = wrapping(state, [words], mark);
  return {
    changes: inOne(steps),
    selection: EditorSelection.cursor(mapped(pos, steps, pos === span.to ? -1 : 1)),
    userEvent: FORMAT_EVENT,
  };
}

/** A line's own block mark, after any indent: `# `, `> `, `- ` or `1. `. */
const BLOCK_MARK = /^([ \t]*)(#{1,6}[ \t]+|>[ \t]?|[-*+][ \t]+|\d{1,9}[.)][ \t]+)?/;

function blockOfMark(mark: string | undefined): Block {
  if (!mark) return "text";
  if (mark.startsWith("#")) {
    const level = mark.trimEnd().length;
    return level === 1 ? "h1" : level === 2 ? "h2" : level === 3 ? "h3" : "text";
  }
  if (mark.startsWith(">")) return "quote";
  return /\d/.test(mark.charAt(0)) ? "numbered" : "bullet";
}

function markOfBlock(block: Block, number: number): string {
  switch (block) {
    case "text":
      return "";
    case "h1":
      return "# ";
    case "h2":
      return "## ";
    case "h3":
      return "### ";
    case "quote":
      return "> ";
    case "bullet":
      return "- ";
    case "numbered":
      return `${String(number)}. `;
  }
}

/** The lines "Turn into" may change: blank ones are skipped unless alone, and null means
 * the selection touches an underlined heading, whose second line a mark would break. */
function blockLines(state: EditorState): { from: number; text: string }[] | null {
  const { from, to } = state.selection.main;
  const first = state.doc.lineAt(from).number;
  // A selection ending at the very start of a line doesn't touch that line.
  const endLine = state.doc.lineAt(to);
  const last = to > from && to === endLine.from ? endLine.number - 1 : endLine.number;
  const lines: { from: number; text: string }[] = [];
  for (let n = first; n <= last; n++) {
    const line = state.doc.line(n);
    if (enclosing(state, { from: line.from, to: line.from }, /^SetextHeading[12]$/)) return null;
    if (blockIsFixed(state, line.from)) continue;
    if (!line.text.trim() && first !== last) continue;
    lines.push({ from: line.from, text: line.text });
  }
  return lines;
}

/** Changes each line's block mark and nothing else, keeping its indent. */
export function setBlock(state: EditorState, block: Block): TransactionSpec | null {
  const lines = blockLines(state);
  if (!lines?.length) return null;
  let number = 0;
  const changes = lines.flatMap((line) => {
    number += 1;
    const match = BLOCK_MARK.exec(line.text);
    const indent = match?.[1] ?? "";
    const mark = match?.[2];
    // A fourth-level heading reads as text here, but still has a mark to take off.
    if (blockOfMark(mark) === block && (block !== "text" || !mark)) return [];
    const from = line.from + indent.length;
    return [{ from, to: from + (mark?.length ?? 0), insert: markOfBlock(block, number) }];
  });
  return changes.length ? keepSelection(state, state.changes(changes)) : null;
}

/** What the bar shows: which marks the selection has, which it can take, and its block. */
export interface FormatState {
  active: Record<Mark, boolean>;
  enabled: Record<Mark, boolean>;
  /** The first line's block; null when "Turn into" can't act here. */
  block: Block | null;
}

const MARKS: readonly Mark[] = ["bold", "italic", "strike", "code"];

export function formatState(state: EditorState): FormatState {
  const found = spans(state);
  const active = {} as Record<Mark, boolean>;
  const enabled = {} as Record<Mark, boolean>;
  for (const mark of MARKS) {
    active[mark] = found.length > 0 && found.every((span) => isActive(state, span, mark));
    enabled[mark] =
      found.length > 0 &&
      (active[mark] ||
        found.every(
          (span) =>
            isActive(state, span, mark) || canWrap(state, withMarked(state, span, mark), mark),
        ));
  }
  const lines = blockLines(state);
  const first = lines?.[0];
  return {
    active,
    enabled,
    block: first ? blockOfMark(BLOCK_MARK.exec(first.text)?.[2]) : null,
  };
}

/** Whether there's anything in the selection to format; the bar stays away if not. */
export function canFormat(state: EditorState): boolean {
  if (state.readOnly || state.selection.main.empty) return false;
  const format = formatState(state);
  return format.block !== null || MARKS.some((mark) => format.enabled[mark]);
}
