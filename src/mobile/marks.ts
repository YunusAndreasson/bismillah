import { isolateHistory } from "@codemirror/commands";
import {
  ChangeSet,
  StateEffect,
  StateField,
  type EditorState,
  type Extension,
  type Transaction,
  type TransactionSpec,
} from "@codemirror/state";
import { Decoration, EditorView, ViewPlugin } from "@codemirror/view";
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
import { isResting, setResting } from "../editor/rest.ts";

/**
 * What the row over the keyboard does (Formats.svelte, ADR-0033).
 *
 * *Bold* and *Italic* are as in any other app: the button is lit, and what's typed next is bold.
 * Markdown can't say that before there's a word, because `****` is a rule. So the words are only
 * drawn in bold while they're typed, and the marks go around them once that's over: with the button
 * again, with Enter, or when the caret leaves their end. Until then a keyboard predicts and corrects
 * them like any others, and the space after the last of them does no harm.
 */

export type Style = "bold" | "italic";
export type Format = Style | Exclude<Block, "text" | "h3">;

const STYLES: readonly Style[] = ["bold", "italic"];
const isStyle = (format: Format): format is Style => STYLES.some((style) => style === format);

/** Words that are drawn in a style and don't have its marks yet. */
interface Run {
  readonly style: Style;
  readonly from: number;
  /** Where the caret is, while it's `open`. */
  readonly to: number;
  /** What's typed next is in it too. */
  readonly open: boolean;
}

const setRuns = StateEffect.define<readonly Run[]>();

const LOOK: Record<Style, Decoration> = {
  bold: Decoration.mark({ class: "cm-strong" }),
  italic: Decoration.mark({ class: "cm-em" }),
};

const runsField = StateField.define<readonly Run[]>({
  create: () => [],
  update(runs, tr) {
    for (const effect of tr.effects) if (effect.is(setRuns)) return effect.value;
    return runs.length ? runs.map((run) => followed(run, tr)).filter(isWorthKeeping) : runs;
  },
  provide: (field) =>
    EditorView.decorations.from(field, (runs) =>
      Decoration.set(
        runs.flatMap(({ style, from, to }) => (from < to ? LOOK[style].range(from, to) : [])),
        true,
      ),
    ),
});

const isWorthKeeping = ({ open, from, to }: Run): boolean => open || from < to;

const runsIn = (state: EditorState): readonly Run[] => state.field(runsField, false) ?? [];
const openIn = (state: EditorState): readonly Run[] => runsIn(state).filter(({ open }) => open);

function followed(run: Run, tr: Transaction): Run {
  const { changes } = tr;
  const { empty, head } = tr.newSelection.main;
  // The first letters go in where it begins, and so does the mark of a heading, which isn't in it.
  const begins = run.open && run.from === run.to && !tr.isUserEvent(FORMAT_EVENT);
  const from = changes.mapPos(run.from, begins ? -1 : 1);
  const end = changes.mapPos(run.to, 1);
  if ((run.open || isTypedOver(run, tr)) && empty && head === end && !isOver(run, tr))
    return { ...run, from, to: end, open: true };
  return { ...run, from, to: Math.max(from, changes.mapPos(run.to, -1)), open: false };
}

/** What's typed over words in a style is in it as well. */
function isTypedOver({ from, to }: Run, tr: Transaction): boolean {
  const { main } = tr.startState.selection;
  return tr.isUserEvent("input.type") && !main.empty && main.from >= from && main.to <= to;
}

/** A new line ends it, as does something pasted, the pen put down, and going back to before its
 * beginning. */
function isOver({ from }: Run, tr: Transaction): boolean {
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

/** Puts the marks where they belong, as a step of its own: undoing it leaves the words. */
function written(state: EditorState, scrollIntoView: boolean): TransactionSpec | null {
  const over = runsIn(state).filter(({ open }) => !open);
  if (!over.length) return null;
  let next = state;
  let all = ChangeSet.empty(state.doc.length);
  // From the inside out: they all end where the caret was, and one that began first goes around.
  for (const { style, from, to } of over.sort((a, b) => b.from - a.from)) {
    const words = { from: all.mapPos(from, -1), to: all.mapPos(to, 1) };
    const { changes, state: marked } = next.update({ changes: addMarks(next, words, style) });
    all = all.compose(changes);
    next = marked;
  }
  const goOn = openIn(state).map((run) => {
    const isAround = over.some(({ from }) => from === run.from);
    return { ...run, from: all.mapPos(run.from, isAround ? -1 : 1), to: all.mapPos(run.to, 1) };
  });
  return {
    changes: all,
    selection: state.selection.map(all, 1),
    // A change would take up the pen.
    effects: [setRuns.of(goOn), ...(isResting(state) ? [setResting.of(true)] : [])],
    annotations: isolateHistory.of("full"),
    userEvent: FORMAT_EVENT,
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

const begun = (style: Style, at: number): Run => ({ style, from: at, to: at, open: true });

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

/** Whether a caret is between two letters. */
function isInWord(state: EditorState, at: number): boolean {
  const word = state.wordAt(at);
  return !!word && word.from < at && at < word.to;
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

export const marks: Extension = [runsField, writer, fromThePhone];
