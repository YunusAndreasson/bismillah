import {
  EditorSelection,
  RangeSet,
  RangeValue,
  StateEffect,
  StateField,
  type EditorState,
  type Extension,
  type Transaction,
} from "@codemirror/state";
import {
  Decoration,
  type EditorView,
  ViewPlugin,
  type ViewUpdate,
  type DecorationSet,
} from "@codemirror/view";

/**
 * Spelling and grammar diagnostics on the writing surface (DESIGN.md §11): a wavy
 * underline in `diagnostic-spelling` and a dotted one in `diagnostic-grammar`, with
 * `aria-invalid` for assistive technology. They are hidden while the caret is in the
 * word being typed, and nothing pops up unasked.
 *
 * Results arrive from Rust per block (linter.ts). A diagnostic is mapped through later
 * edits only while its own text is untouched; an edit touching it removes it until the
 * block is checked again, so a result is never stretched over text it didn't see.
 */

export type DiagnosticKind = "spelling" | "grammar";

export class Diagnostic extends RangeValue {
  constructor(
    readonly kind: DiagnosticKind,
    readonly lang: "en" | "ar",
    /** Harper's explanation (grammar); empty for spelling. */
    readonly message: string,
    /** Corrections known up front; spelling's are found when the writer asks. */
    readonly suggestions: readonly string[],
    readonly ruleId: string,
    /** The flagged text, as it was checked. */
    readonly text: string,
  ) {
    super();
  }

  /** What *Ignore* remembers: the word for spelling, the rule and text for grammar. */
  get ignoreKey(): string {
    return this.kind === "spelling" ? `spelling:${this.text}` : `${this.ruleId}:${this.text}`;
  }
}

/** A diagnostic with its place in the document. */
export interface Placed {
  from: number;
  to: number;
  diagnostic: Diagnostic;
}

export interface DiagnosticDisplay {
  spelling: boolean;
  grammar: boolean;
}

/** New results for one block: everything inside `from`–`to` is replaced. */
export interface BlockDiagnostics {
  from: number;
  to: number;
  found: Placed[];
}
/** One response contains disjoint blocks in viewport priority order. */
export const setBlockDiagnostics = StateEffect.define<readonly BlockDiagnostics[]>();
/** Which kinds are shown (Settings › Language & checking). */
export const setDisplay = StateEffect.define<DiagnosticDisplay>();
/** Words and suggestions the writer chose to ignore in this document. */
export const setIgnored = StateEffect.define<ReadonlySet<string>>();
/** Forget every result (the personal dictionary or the settings changed). */
export const clearDiagnostics = StateEffect.define<null>();
/** A word went into the personal dictionary: its spelling marks go at once. */
export const forgetWord = StateEffect.define<string>();

interface DiagnosticState {
  all: RangeSet<Diagnostic>;
  /** Where the writer is typing: the diagnostic around it stays hidden. */
  typingAt: number | null;
  display: DiagnosticDisplay;
  ignored: ReadonlySet<string>;
}

/** One mark per kind and language: an Arabic word's underline sits lower, below its
 * dots and descenders, so the element drawing it says so itself. */
const mark = (kind: DiagnosticKind, lang: "en" | "ar") =>
  Decoration.mark({
    class: `cm-diag cm-diag-${kind}${lang === "ar" ? " cm-diag-ar" : ""}`,
    attributes: { "aria-invalid": kind },
  });
const marks = {
  "spelling-en": mark("spelling", "en"),
  "spelling-ar": mark("spelling", "ar"),
  "grammar-en": mark("grammar", "en"),
  "grammar-ar": mark("grammar", "ar"),
} as const;

function visible(s: DiagnosticState, d: Diagnostic): boolean {
  return s.display[d.kind] && !s.ignored.has(d.ignoreKey);
}

/** Keep positions for the whole document for F7, but only draw the viewport.
 * Include a mark crossing either edge, even in a long wrapped paragraph. */
export function diagnosticMarks({
  state,
  viewport,
}: Pick<EditorView, "state" | "viewport">): DecorationSet {
  const s = state.field(diagnosticField);
  const ranges = [];
  for (let it = s.all.iter(viewport.from); it.value && it.from <= viewport.to; it.next()) {
    const d = it.value;
    if (!visible(s, d)) continue;
    if (s.typingAt !== null && it.from <= s.typingAt && s.typingAt <= it.to) continue;
    ranges.push(marks[`${d.kind}-${d.lang}`].range(it.from, it.to));
  }
  return Decoration.set(ranges, true);
}

/** Maps diagnostics through an edit, dropping every one the edit touched. */
function mapThrough(all: RangeSet<Diagnostic>, tr: Transaction): RangeSet<Diagnostic> {
  if (!all.size) return all;
  const changed: [number, number][] = [];
  tr.changes.iterChangedRanges((_fromA, _toA, fromB, toB) => changed.push([fromB, toB]));
  return all.map(tr.changes).update({
    filterFrom: changed[0]?.[0] ?? 0,
    filterTo: changed.at(-1)?.[1] ?? tr.newDoc.length,
    filter: (from, to) => from < to && !changed.some(([a, b]) => from <= b && to >= a),
  });
}

/** Update the range set once per batch. Updating once per paragraph leaves a
 * separate chunk for each, making future edits walk thousands of tiny chunks. */
function replaceBlocks(
  all: RangeSet<Diagnostic>,
  blocks: readonly BlockDiagnostics[],
): RangeSet<Diagnostic> {
  const ordered = [...blocks].sort((a, b) => a.from - b.from);
  const first = ordered[0];
  const last = ordered.at(-1);
  if (!first || !last) return all;
  const add = ordered.flatMap((block) => block.found.map((p) => p.diagnostic.range(p.from, p.to)));
  if (!add.length && !all.size) return all;
  return all.update({
    filterFrom: first.from,
    filterTo: last.to,
    filter(from, to) {
      // Only the last block starting at or before this mark can contain it.
      // Keep marks in gaps, including blocks omitted because of a newer edit.
      let low = 0;
      let high = ordered.length;
      while (low < high) {
        const mid = (low + high) >>> 1;
        if ((ordered[mid]?.from ?? Infinity) <= from) low = mid + 1;
        else high = mid;
      }
      const block = ordered[low - 1];
      return !block || to > block.to;
    },
    add,
    sort: true,
  });
}

const typing = (tr: Transaction) =>
  tr.docChanged && (tr.isUserEvent("input.type") || tr.isUserEvent("delete"));

export const diagnosticField = StateField.define<DiagnosticState>({
  create() {
    return {
      all: RangeSet.empty as RangeSet<Diagnostic>,
      typingAt: null,
      display: { spelling: true, grammar: true },
      ignored: new Set<string>(),
    };
  },
  update(s, tr) {
    let { all, typingAt, display, ignored } = s;
    let dirty = false;
    if (tr.docChanged) {
      all = mapThrough(all, tr);
      dirty = true;
    }
    for (const e of tr.effects) {
      if (e.is(setBlockDiagnostics)) {
        all = replaceBlocks(all, e.value);
        dirty = true;
      } else if (e.is(setDisplay)) {
        display = e.value;
        if (!display.spelling && !display.grammar) all = RangeSet.of<Diagnostic>([]);
        dirty = true;
      } else if (e.is(setIgnored)) {
        ignored = e.value;
        dirty = true;
      } else if (e.is(clearDiagnostics)) {
        all = RangeSet.of<Diagnostic>([]);
        dirty = true;
      } else if (e.is(forgetWord)) {
        const word = e.value;
        all = all.update({ filter: (_a, _b, d) => !(d.kind === "spelling" && d.text === word) });
        dirty = true;
      }
    }
    const next = typing(tr)
      ? tr.state.selection.main.head
      : tr.selection
        ? null
        : typingAt === null
          ? null
          : tr.changes.mapPos(typingAt);
    if (next !== typingAt) dirty = true;
    typingAt = next;
    if (!dirty) return s;
    return { all, typingAt, display, ignored };
  },
});

const underlines = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    constructor(view: EditorView) {
      this.decorations = diagnosticMarks(view);
    }
    update(update: ViewUpdate) {
      if (
        update.viewportChanged ||
        update.state.field(diagnosticField) !== update.startState.field(diagnosticField)
      )
        this.decorations = diagnosticMarks(update.view);
    }
  },
  { decorations: (plugin) => plugin.decorations },
);

/** The diagnostics the writer can see (shown kinds, not ignored), in document order. */
export function visibleDiagnostics(state: EditorState): Placed[] {
  const s = state.field(diagnosticField, false);
  if (!s) return [];
  const out: Placed[] = [];
  for (let it = s.all.iter(); it.value; it.next()) {
    if (visible(s, it.value)) out.push({ from: it.from, to: it.to, diagnostic: it.value });
  }
  return out;
}

/** The diagnostic at `pos`: the narrowest one around it, spelling first. */
export function diagnosticAt(state: EditorState, pos: number): Placed | null {
  const s = state.field(diagnosticField, false);
  if (!s) return null;
  const around: Placed[] = [];
  for (let it = s.all.iter(pos); it.value && it.from <= pos; it.next()) {
    if (visible(s, it.value)) around.push({ from: it.from, to: it.to, diagnostic: it.value });
  }
  around.sort(
    (a, b) =>
      Number(a.diagnostic.kind === "grammar") - Number(b.diagnostic.kind === "grammar") ||
      a.to - a.from - (b.to - b.from),
  );
  return around[0] ?? null;
}

/** The next (or previous) diagnostic after the selection, wrapping around the document. */
export function nextDiagnostic(state: EditorState, direction: 1 | -1): Placed | null {
  const all = visibleDiagnostics(state);
  if (!all.length) return null;
  const { from } = state.selection.main;
  if (direction === 1) return all.find((p) => p.from > from) ?? all[0] ?? null;
  return all.findLast((p) => p.from < from) ?? all.at(-1) ?? null;
}

/** Whether `placed` still describes the document: its text is unchanged where it was. */
export function stillValid(state: EditorState, placed: Placed): boolean {
  return (
    placed.to <= state.doc.length &&
    state.doc.sliceString(placed.from, placed.to) === placed.diagnostic.text
  );
}

/** Replaces the flagged text with a correction: one undoable edit, the caret after it. */
export function applySuggestion(view: EditorView, placed: Placed, replacement: string): boolean {
  if (view.state.readOnly || !stillValid(view.state, placed)) return false;
  view.dispatch({
    changes: { from: placed.from, to: placed.to, insert: replacement },
    selection: EditorSelection.cursor(placed.from + replacement.length),
    userEvent: "input.complete",
    scrollIntoView: true,
  });
  return true;
}

export function diagnostics(): Extension {
  return [diagnosticField, underlines];
}
