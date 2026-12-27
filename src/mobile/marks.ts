import { isolateHistory } from "@codemirror/commands";
import { syntaxTree } from "@codemirror/language";
import {
  Prec,
  StateEffect,
  StateField,
  type ChangeDesc,
  type ChangeSet,
  type EditorState,
  type Extension,
  type Transaction,
  type TransactionSpec,
} from "@codemirror/state";
import { Decoration, EditorView, keymap, ViewPlugin } from "@codemirror/view";
import type { SyntaxNodeRef } from "@lezer/common";
import {
  addMarks,
  FORMAT_EVENT,
  formatState,
  markedAt,
  removeMarks,
  setBlock,
  takesMarks,
  toggleMark,
  type Block,
} from "../editor/format.ts";
import { revealed } from "../editor/livePreview.ts";
import { isResting, setResting } from "../editor/rest.ts";

/**
 * What the row over the keyboard does (Formats.svelte, ADR-0033).
 *
 * *Bold* and *Italic* are as in any other app: the button is lit, and what's typed next is bold.
 * Markdown can't say that before there's a word, because `****` is a rule. So the words are only
 * drawn in bold while they're typed, and the marks go around them once that's over: with the button
 * again, with Enter, or when the caret leaves their end. Until then a keyboard predicts and corrects
 * them like any others, and the space after the last of them does no harm.
 *
 * Marks that are there already stay with their words in the same way. Markdown can't read `**two **`,
 * so where an edit leaves such marks, with a space at an end, a new line between them, one of them
 * gone or nothing in them, the words go on as if they had just been typed in that style, and get
 * their marks anew once that's over.
 */

export type Style = "bold" | "italic";
export type Format = Style | Exclude<Block, "text" | "h3">;

const STYLES: readonly Style[] = ["bold", "italic"];
const isStyle = (format: Format): format is Style => STYLES.some((style) => style === format);

interface Span {
  readonly from: number;
  readonly to: number;
}

/** Words that are drawn in a style and don't have its marks yet, or only ones that can't be read. */
interface Run extends Span {
  readonly style: Style;
  /** What's typed next is in it too, and the caret is at its end. */
  readonly open: boolean;
  /** Those marks, or what's left of them. */
  readonly left: readonly Span[];
}

const setRuns = StateEffect.define<readonly Run[]>();

const LOOK: Record<Style, Decoration> = {
  bold: Decoration.mark({ class: "cm-strong" }),
  italic: Decoration.mark({ class: "cm-em" }),
};
const MARK = Decoration.mark({ class: "cm-mark" });

const isLong = ({ from, to }: Span): boolean => from < to;

const runsField = StateField.define<readonly Run[]>({
  create: () => [],
  update(runs, tr) {
    for (const effect of tr.effects) if (effect.is(setRuns)) return effect.value;
    const still = runs.length ? runs.map((run) => followed(run, tr)).filter(isWorthKeeping) : runs;
    if (!tr.docChanged) return still;
    const byHand = isByHand(tr);
    const isLeft = (run: Run): boolean =>
      !run.left.length || (areMarks(tr.state, run.left) && !(byHand && isLong(run)));
    const left = still.filter(isLeft);
    // One within the other: as long as one can't be read, writing it takes the other's away.
    const read = left.every((run) => isRead(tr.state, run));
    return [...(read ? [] : left), ...(byHand ? [] : brokenBy(tr))];
  },
  provide: (field) =>
    EditorView.decorations.from(field, (runs) =>
      Decoration.set(
        runs.flatMap((run) => {
          const drawn = around(run, ...run.left);
          return [
            ...(isLong(drawn) ? [LOOK[run.style].range(drawn.from, drawn.to)] : []),
            ...run.left.filter(isLong).map(({ from, to }) => MARK.range(from, to)),
          ];
        }),
        true,
      ),
    ),
});

const around = (...spans: Span[]): Span => ({
  from: Math.min(...spans.map(({ from }) => from)),
  to: Math.max(...spans.map(({ to }) => to)),
});

const isWorthKeeping = ({ open, from, to, left }: Run): boolean =>
  open || from < to || left.some(isLong);

const runsIn = (state: EditorState): readonly Run[] => state.field(runsField, false) ?? [];
const openIn = (state: EditorState): readonly Run[] => runsIn(state).filter(({ open }) => open);

/** Where marks are after an edit, or what it has left of them. */
function moved({ from, to }: Span, changes: ChangeDesc): Span {
  const start = changes.mapPos(from, 1);
  return { from: start, to: Math.max(start, changes.mapPos(to, -1)) };
}

function followed(run: Run, tr: Transaction): Run {
  const { changes } = tr;
  const { empty, head } = tr.newSelection.main;
  const left = run.left.map((mark) => moved(mark, changes));
  // The first letters go in where it begins, and so does the mark of a heading, which isn't in it.
  const begins = run.open && run.from === run.to && !tr.isUserEvent(FORMAT_EVENT);
  const from = changes.mapPos(run.from, begins ? -1 : 1);
  const end = changes.mapPos(run.to, 1);
  if ((run.open || isTypedOver(run, tr)) && empty && head === end && !isOver(run, tr))
    return { ...run, from, to: end, open: true, left };
  return { ...run, from, to: Math.max(from, changes.mapPos(run.to, -1)), open: false, left };
}

/** What's typed over words in a style is in it as well. */
function isTypedOver({ from, to }: Run, tr: Transaction): boolean {
  const { main } = tr.startState.selection;
  return tr.isUserEvent("input.type") && !main.empty && main.from >= from && main.to <= to;
}

/** A new line ends it, as does something pasted, the pen put down, and going back to before its
 * beginning. */
function isOver({ from }: Span, tr: Transaction): boolean {
  if (isResting(tr.state) || tr.isUserEvent("input.paste") || tr.isUserEvent("input.drop"))
    return true;
  let over = false;
  tr.changes.iterChanges((start, end, _start, _end, inserted) => {
    // A keyboard that corrects the word before it does that as well, and that ends nothing.
    const back = start < from && end >= from && !tr.isUserEvent("input");
    if (back || inserted.lines > 1) over = true;
  });
  return over;
}

// ---- Marks that are there already ------------------------------------------------------

const STYLED: Partial<Record<string, Style>> = { StrongEmphasis: "bold", Emphasis: "italic" };
const STAR: Record<Style, string> = { bold: "**", italic: "*" };

/** Whether Markdown reads the marks that are left as what they were. */
function isRead(state: EditorState, { style, left }: Pick<Run, "style" | "left">): boolean {
  if (!left.length) return false;
  const { from, to } = around(...left);
  let read = false;
  syntaxTree(state).iterate({
    from,
    to,
    enter(node) {
      if (STYLED[node.name] === style && node.from === from && node.to === to) read = true;
    },
  });
  return read;
}

const ONLY_MARKS = /^[*_]+$/;

/** Whether these are still nothing but marks, with no letter typed among them. */
const areMarks = (state: EditorState, spans: readonly Span[]): boolean =>
  spans.filter(isLong).every(({ from, to }) => ONLY_MARKS.test(state.sliceDoc(from, to)));

/** Whether the writer deals with marks themselves, as one who writes Markdown does. */
function isByHand({ changes, startState }: Transaction): boolean {
  let byHand = false;
  changes.iterChanges((from, to, _from, _to, inserted) => {
    if (ONLY_MARKS.test(startState.sliceDoc(from, to)) || /[*_]/.test(inserted.toString()))
      byHand = true;
  });
  return byHand;
}

/** The words that an edit has left with marks that can't be read. */
function brokenBy(tr: Transaction): Run[] {
  if (!tr.isUserEvent("input") && !tr.isUserEvent("delete")) return [];
  const { changes, startState, state } = tr;
  const { empty, head } = tr.newSelection.main;
  const found = new Map<number, Run>();
  const look = ({ name, node }: SyntaxNodeRef): void => {
    const style = STYLED[name];
    const [first, last] = style ? removeMarks(node, style) : [];
    if (!style || !first || !last) return;
    const words = { from: first.to, to: last.from };
    const left = [moved(first, changes), moved(last, changes)] as const;
    // What takes the place of the opening mark came before these words.
    const from = changes.mapPos(words.from, isLong(left[0]) ? -1 : 1);
    const end = changes.mapPos(words.to, 1);
    // Only marks within these may still come between.
    const atEnd = empty && from <= head && !state.sliceDoc(head, end).replace(ONLY_MARKS, "");
    const open = atEnd && head <= end && !isOver(words, tr);
    const to = open ? head : Math.max(from, changes.mapPos(words.to, -1));
    // Once both are gone there's nothing to put right.
    if (left.some(isLong) && areMarks(state, left))
      found.set(node.from, { style, from, to, open, left });
  };
  changes.iterChangedRanges((from, to) => {
    // Those within them end right beside the edit as well.
    const before = /[*_]*$/.exec(startState.sliceDoc(from - 3, from))?.[0].length ?? 0;
    const after = /^[*_]*/.exec(startState.sliceDoc(to, to + 3))?.[0].length ?? 0;
    syntaxTree(startState).iterate({ from: from - before, to: to + after, enter: look });
  });
  const runs = [...found.values()];
  return runs.every((run) => isRead(state, run)) ? [] : joined(state, runs);
}

/** Two pairs of marks with nothing but marks between them any more are one. */
function joined(state: EditorState, runs: Run[]): Run[] {
  const all: Run[] = [];
  for (const run of runs.sort((a, b) => a.from - b.from)) {
    const start = run.left[0]?.from ?? run.from;
    const before = all.findIndex(({ style, left }) => {
      const end = left.at(-1)?.to ?? start;
      return (
        style === run.style && end <= start && !state.sliceDoc(end, start).replace(ONLY_MARKS, "")
      );
    });
    const one = all[before];
    if (one) all[before] = { ...run, from: one.from, left: [...one.left, ...run.left] };
    else all.push(run);
  }
  return all;
}

/** What gives these words their marks. `*This*` doesn't become `_this_`. */
function marking(state: EditorState, words: Span, style: Style, star: boolean): ChangeSet {
  const add = (state: EditorState, words: Span): ChangeSet => {
    const marks = addMarks(state, words, style);
    return state.changes(star ? marks.map(({ from }) => ({ from, insert: STAR[style] })) : marks);
  };
  // Right before words that have it they're one, because `**a****b**` can't be read either.
  const next = markedAt(state, words.to + 1, style, "among");
  const joins = next?.from === words.to && /\S$/.test(state.sliceDoc(words.from, words.to));
  const [first, last] = joins ? removeMarks(next, style) : [];
  if (!first || !last) return add(state, words);
  const bare = state.update({ changes: [first, last] });
  const both = { from: words.from, to: bare.changes.mapPos(last.from) };
  return bare.changes.compose(add(bare.state, both));
}

/** What the history always joins to the step before. */
const WITH_THE_LAST = "input.type.compose";

/** Puts the marks where they belong. For new ones that's a step of its own, and undoing it leaves the
 * words. Marks that an edit has broken are undone with it. */
function written(state: EditorState, scrollIntoView: boolean): TransactionSpec | null {
  const over = runsIn(state).filter(({ open }) => !open);
  if (!over.length) return null;
  let next = state;
  const steps: ChangeSet[] = [];
  const take = (changes: ChangeSet): void => {
    steps.push(changes);
    next = next.update({ changes }).state;
  };
  const at = (pos: number, side: -1 | 1): number =>
    steps.reduce((pos, changes) => changes.mapPos(pos, side), pos);

  take(state.changes(over.flatMap(({ left }) => left)));
  // From the inside out: they all end where the caret was, and one that began first goes around.
  for (const { style, from, to, left } of over.sort((a, b) => b.from - a.from)) {
    const words = { from: at(from, -1), to: at(to, 1) };
    const old = left.map((mark) => state.sliceDoc(mark.from, mark.to));
    const changes = marking(next, words, style, old.join("").startsWith("*"));
    const isPair = left.length > 0 && left.every(isLong);
    // Where Markdown would read none, as between a full stop and a letter, a pair stays as it was,
    // until there's a space.
    if (changes.empty && isPair && next.sliceDoc(words.from, words.to).trim())
      take(
        next.changes(
          left.map((mark, i) => ({ from: at(mark.from, i % 2 ? 1 : -1), insert: old[i] ?? "" })),
        ),
      );
    else take(changes);
  }
  if (next.doc.eq(state.doc)) return { effects: setRuns.of(openIn(state)) };

  const goOn = openIn(state).map((run) => {
    const isAround = over.some(({ from }) => from === run.from);
    return {
      ...run,
      from: at(run.from, isAround ? -1 : 1),
      to: at(run.to, 1),
      left: run.left.map((mark) => steps.reduce(moved, mark)),
    };
  });
  const isMend = over.every(({ left }) => left.length > 0);
  // Before words whose opening mark was deleted, as after the letter that's before them.
  const isBefore = over.some(
    ({ from, left: [first] }) => first && !isLong(first) && from === state.selection.main.head,
  );
  const side = isBefore ? -1 : 1;
  const { anchor, head } = state.selection.main;
  return {
    changes: steps.reduce((all, changes) => all.compose(changes)),
    selection: { anchor: at(anchor, side), head: at(head, side) },
    // A change would take up the pen.
    effects: [setRuns.of(goOn), ...(isResting(state) ? [setResting.of(true)] : [])],
    userEvent: isMend ? WITH_THE_LAST : FORMAT_EVENT,
    annotations: isolateHistory.of(isMend ? "after" : "full"),
    scrollIntoView,
  };
}

function write(view: EditorView, scrollIntoView = false): void {
  const spec = written(view.state, scrollIntoView);
  if (spec) view.dispatch(spec);
}

/** How often to look whether the keyboard is through with its word. */
const HOLD = 50;

/** In a task of its own, because CodeMirror forgets to say that the page has lost the pen if
 * anything changes right after. Nobody sees it wait: the words are drawn in their style all the
 * same. A word that the keyboard holds open is left alone until it's through with it, and so is
 * what's chosen, or a phone would take its handles and its menu away (rest.ts). */
const writer = ViewPlugin.define((view) => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const now = (): void => {
    timer = view.composing ? setTimeout(now, HOLD) : undefined;
    if (!timer && view.state.selection.main.empty) write(view);
  };
  return {
    update({ state }) {
      if (state.selection.main.empty && runsIn(state).some(({ open }) => !open))
        timer ??= setTimeout(now);
    },
    destroy: () => clearTimeout(timer),
  };
});

/** Ends what's being typed in a style, because the app may not come back to it. */
export function finish(view: EditorView): void {
  const runs = runsIn(view.state);
  if (!runs.length || view.composing) return;
  view.dispatch({
    effects: setRuns.of(runs.map((run) => ({ ...run, open: false })).filter(isWorthKeeping)),
  });
  write(view);
}

const begun = (style: Style, at: number): Run => ({
  style,
  from: at,
  to: at,
  open: true,
  left: [],
});

/** Ends one of them. What began within it can't go on beyond it, and begins again after it. */
function without(runs: readonly Run[], ended: Run): Run[] {
  return runs
    .flatMap((run) => {
      if (run === ended) return [{ ...run, open: false }];
      if (!run.open || run.from <= ended.from) return [run];
      return [{ ...run, open: false }, begun(run.style, run.to)];
    })
    .filter(isWorthKeeping);
}

/** Whether a caret is in this style, so that the next letter is as well. */
const isLit = (state: EditorState, style: Style): boolean =>
  openIn(state).some((run) => run.style === style) ||
  markedAt(state, state.selection.main.head, style, "among") !== null;

/** What's left between a caret and the end of the marked words it's in. */
const CLOSING = /^[*_]+$/;

/** Goes on after the marked words that the caret is at the end of. What else was lit stays so. */
function goPast(view: EditorView, style: Style): boolean {
  const { head } = view.state.selection.main;
  const node = markedAt(view.state, head, style, "among");
  if (!node || !CLOSING.test(view.state.sliceDoc(head, node.to))) return false;
  const others = STYLES.filter(
    (other) =>
      other !== style && isLit(view.state, other) && !markedAt(view.state, node.to, other, "among"),
  );
  // What was begun in there gets its marks first, and then its end is further away.
  finish(view);
  const { state } = view;
  const end = markedAt(state, state.selection.main.head, style, "among")?.to ?? head;
  view.dispatch({
    selection: { anchor: end },
    effects: setRuns.of(others.map((other) => begun(other, end))),
    scrollIntoView: true,
    userEvent: "select",
  });
  return true;
}

/** Whether a caret is between two letters. A `_` counts as one elsewhere. */
function isInWord(state: EditorState, at: number): boolean {
  const word = state.wordAt(at);
  return !!word && word.from < at && at < word.to && !state.sliceDoc(at - 1, at + 1).includes("_");
}

function pressStyle(view: EditorView, style: Style): void {
  // What's chosen may have a style that isn't written yet.
  if (!view.composing) write(view);
  const { state } = view;
  const { empty, head } = state.selection.main;
  const runs = runsIn(state);
  const run = runs.find((one) => one.open && one.style === style);
  if (run) {
    view.dispatch({ effects: setRuns.of(without(runs, run)) });
    if (!view.composing) write(view, true);
    return;
  }
  if (empty && goPast(view, style)) return;

  // Among letters, or among words that have it, it's for all of them, as on the desktop.
  if (!empty || isInWord(state, head) || markedAt(state, head, style, "among")) {
    const spec = toggleMark(state, style);
    if (spec) view.dispatch(spec);
    return;
  }
  if (!takesMarks(state, head)) return;

  // Right after words that have it, it goes on from them: two pairs of marks would run together.
  const before = markedAt(state, head, style, "after");
  const changes = state.changes(before ? removeMarks(before, style) : []);
  const at = changes.mapPos(head);
  const goOn = runs.map((one) => ({
    ...one,
    from: changes.mapPos(one.from, 1),
    to: changes.mapPos(one.to, 1),
  }));
  view.dispatch({
    changes,
    selection: { anchor: at },
    effects: setRuns.of([...goOn, { ...begun(style, at), from: before ? before.from : at }]),
    userEvent: FORMAT_EVENT,
  });
}

// ---- Backspace behind marks -----------------------------------------------------------

/** Whether a place is drawn without its marks (livePreview.ts). */
function isDrawn(state: EditorState, at: number): boolean {
  const lines = state.field(revealed, false)?.lines;
  return !!lines && (at < lines.from || at > lines.to);
}

/** The marks right before a place, one around the other. */
function marksBefore(state: EditorState, at: number): Span[] {
  const marks: Span[] = [];
  for (let end = at; ;) {
    const { name, from, to } = syntaxTree(state).resolveInner(end, -1);
    if (name !== "EmphasisMark" || to !== end) return marks;
    marks.push({ from, to });
    end = from;
  }
}

/** Marks that nobody typed or saw before they had the caret behind them: those that the row wrote,
 * and those that came into sight only then. */
const unseen = StateField.define<readonly Span[]>({
  create: () => [],
  update(marks, tr) {
    const { changes, startState, state } = tr;
    if (tr.docChanged) {
      const still = marks
        .map((mark) => [mark, moved(mark, changes)] as const)
        .filter(([was, is]) => is.to - is.from === was.to - was.from)
        .map(([, is]) => is);
      if (tr.isUserEvent(FORMAT_EVENT) || tr.effects.some((effect) => effect.is(setRuns)))
        changes.iterChanges((_from, _to, from, to, inserted) => {
          if (ONLY_MARKS.test(inserted.toString())) still.push({ from, to });
        });
      return still;
    }
    const { head } = state.selection.main;
    const appear = isDrawn(startState, head) && !isDrawn(state, head);
    if (!appear && head === startState.selection.main.head) return marks;
    const before = marksBefore(state, head);
    if (!before.length) return marks;
    const others = marks.filter((mark) => !before.some(({ to }) => to === mark.to));
    return appear ? [...others, ...before] : others;
  },
});

/** Enter ends a style before it ends the line. A keyboard looks at the line's beginning for whether
 * the next word has a capital, and marks that came after it would hide that. */
function finishLine(view: EditorView): boolean {
  if (openIn(view.state).length) finish(view);
  return false;
}

/** Backspace is then for the letter before them, as in any other app, and not for a star. */
function goBefore(view: EditorView): boolean {
  const { empty, head } = view.state.selection.main;
  if (!empty || view.composing) return false;
  const marks = view.state.field(unseen);
  let at = head;
  for (let mark; (mark = marks.find(({ to }) => to === at));) at = mark.from;
  if (at < head) view.dispatch({ selection: { anchor: at } });
  return false;
}

/** A line has one of these, and pressed again it's text. */
function pressBlock(view: EditorView, block: Block): void {
  const { state } = view;
  const spec = setBlock(state, formatState(state).block === block ? "text" : block);
  if (spec) view.dispatch(spec);
}

export function press(view: EditorView, format: Format): void {
  if (isStyle(format)) pressStyle(view, format);
  else pressBlock(view, format);
}

/** What the row shows of each: whether the next letter has it, or all that's chosen, and `null`
 * where it can't be. */
export type Formats = Readonly<Record<Format, boolean | null>>;

export function formatsAt(state: EditorState): Formats {
  const { active, enabled, block } = formatState(state);
  const { empty, from, to, head } = state.selection.main;
  const style = (style: Style): boolean | null => {
    if (empty) return isLit(state, style) || (takesMarks(state, head) ? false : null);
    const drawn = runsIn(state).some(
      (run) => run.style === style && run.from <= from && to <= run.to,
    );
    return drawn || active[style] || (enabled[style] ? false : null);
  };
  const is = (one: Block): boolean | null => (block === null ? null : block === one);
  return {
    h1: is("h1"),
    h2: is("h2"),
    bold: style("bold"),
    italic: style("italic"),
    bullet: is("bullet"),
    numbered: is("numbered"),
    quote: is("quote"),
  };
}

/** An iPhone's own menu over what's chosen has these too, and so has a keyboard that's plugged in.
 * The browser would make the words bold on the page alone, and not in the text. */
const PHONE: Partial<Record<string, Style>> = { formatBold: "bold", formatItalic: "italic" };

const fromThePhone = EditorView.domEventHandlers({
  beforeinput({ inputType }, view) {
    const style = PHONE[inputType];
    if (style) press(view, style);
    return style !== undefined;
  },
});

export const marks: Extension = [
  runsField,
  writer,
  fromThePhone,
  unseen,
  Prec.highest(
    keymap.of([
      { key: "Backspace", run: goBefore },
      { key: "Enter", run: finishLine },
    ]),
  ),
];
