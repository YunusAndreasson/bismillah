import type { Extension } from "@codemirror/state";
import { EditorView, ViewPlugin, type ViewUpdate } from "@codemirror/view";
import { arabicRuns } from "../editor/scriptRuns.ts";
import { isExcluded } from "../editor/typingAids.ts";

/** Gboard corrects a word in two steps: it takes it away, and then puts another there. That's one
 * key, so they come right after each other, on a busy phone as well. */
const STEP = 100;

/** What a word is made of, together with its compound: al-Raḥmān is one. */
const LETTERS = String.raw`\p{L}\p{M}\p{N}'’-`;
const HEAD = new RegExp(`^[${LETTERS}]*`, "u");
const TAIL = new RegExp(`[${LETTERS}]*$`, "u");
/** What follows the last word: a space, a full stop. */
const REST = new RegExp(`[^${LETTERS}]*$`, "u");
const part = (pattern: RegExp, text: string): string => pattern.exec(text)?.[0] ?? "";
const without = (rest: string, text: string): string => text.slice(0, text.length - rest.length);

/** A letter and its marks, or marks alone. */
const ONE_LETTER = /^\P{M}?\p{M}*$/u;
/** A word that comes whole, and not from the keyboard's clipboard. */
const ONE_WORD = /^\s?\S+\s?$/u;

/** What was typed after the word that came `first`. Below WebView 126 a word is read a frame after
 * it came, and on a busy phone the next keys are there by then. */
function typedNext(first: string, before: string, text: string): string {
  const now = before + text;
  const start = first === "" ? -1 : now.lastIndexOf(first, before.length);
  const end = start + first.length;
  return start < 0 || end < before.length ? "" : now.slice(end);
}

/** Whether its writer put something in it that a phone's dictionary doesn't have: a vowel of
 * Arabic, or a letter of transliteration. */
const isMarked = (words: string): boolean =>
  arabicRuns(words).some(({ vocalised, quranic }) => vocalised || quranic) ||
  /ʿ|ʾ|\u0304|\u0323|\u0331|\u032E/u.test(words.normalize("NFD"));

/**
 * A phone's keyboard corrects words, here as in any other app. One with a vowel mark or a letter
 * of transliteration in it isn't its to correct: that stays as it was typed, and only what follows
 * it goes in. In others it puts the apostrophe that one gets by typing (typingAids.ts).
 */
export const corrections: Extension = ViewPlugin.fromClass(
  class {
    private readonly view: EditorView;
    /** What the last change took away, where, and when. */
    private taken = { from: -1, text: "", at: 0 };
    /** Whether a word comes in as a whole, and not a letter from a key. */
    private whole = false;
    /** What the keyboard put in first since the page last changed. */
    private first = "";

    constructor(view: EditorView) {
      this.view = view;
    }

    announce({ inputType, data }: InputEvent): void {
      this.whole =
        inputType === "insertReplacementText" ||
        (inputType === "insertText" && !ONE_LETTER.test(data ?? ""));
      this.first ||= data ?? "";
    }

    update({ docChanged, changes, startState }: ViewUpdate): void {
      if (!docChanged) return;
      this.first = "";
      this.taken = { from: -1, text: "", at: 0 };
      changes.iterChanges((from, to, _from, _to, { length }) => {
        if (length === 0)
          this.taken = { from, text: startState.sliceDoc(from, to), at: performance.now() };
      });
    }

    private takenAt(place: number): string {
      const { from, text, at } = this.taken;
      return from === place && performance.now() - at < STEP ? text : "";
    }

    /** Whether what the keyboard changed has been dealt with here. */
    correct(from: number, to: number, all: string): boolean {
      const { state } = this.view;
      const { empty, head } = state.selection.main;
      const { whole, first } = this;
      this.whole = false;
      this.first = "";
      const line = state.doc.lineAt(from);
      // What's chosen is there to be replaced.
      if (!empty || head < to || to > line.to) return false;

      const before = part(TAIL, state.sliceDoc(line.from, from));
      const after = part(HEAD, state.sliceDoc(to, line.to));

      const atCaret = from === head;
      const next = atCaret ? "" : typedNext(first, before, all);
      const text = without(next, all);
      const taken = atCaret && !ONE_LETTER.test(text) ? this.takenAt(head) : "";
      const old = taken || state.sliceDoc(from, to);

      // As much as a key does: it puts something in at the caret, or takes something away before
      // it, or changes the letter there, as an accent does.
      const byKey = atCaret
        ? taken === ""
        : to === head && !whole && (text === "" || (ONE_LETTER.test(old) && ONE_LETTER.test(text)));
      if (!byKey && isMarked(before + old + after)) {
        const now = before + text + after;
        const rest = part(REST, now);
        const then = part(REST, before + old + after);
        const word = without(then, before + old + after);
        if (without(rest, now) === word) return false;
        // Where the word goes on there's nothing that follows it.
        if (after === "" && head === to)
          this.put(taken ? head : head - then.length, head, without(then, taken) + rest + next);
        return true;
      }

      // By itself at the caret it's a key, and typingAids.ts has it.
      if ((atCaret && text.length === 1) || !text.includes("'") || !ONE_WORD.test(text))
        return false;
      const insert = text.replaceAll("'", (mark, at: number) => {
        const between =
          /\p{L}$/u.test(before + text.slice(0, at)) && /^\p{L}/u.test(text.slice(at + 1) + after);
        return between ? "’" : mark;
      });
      if (insert === text || isExcluded(state, from)) return false;
      this.put(from, to, insert + next);
      return true;
    }

    /** With the caret as far behind it as it was. */
    private put(from: number, to: number, insert: string): void {
      const { head } = this.view.state.selection.main;
      this.view.dispatch({
        changes: { from, to, insert },
        selection: { anchor: head + insert.length - (to - from) },
        scrollIntoView: true,
        userEvent: "input.type",
      });
    }
  },
  {
    eventObservers: {
      beforeinput(event) {
        this.announce(event);
      },
    },
    provide: (plugin) =>
      EditorView.inputHandler.of(
        (view, from, to, text) => view.plugin(plugin)?.correct(from, to, text) ?? false,
      ),
  },
);
