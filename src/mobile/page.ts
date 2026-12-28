import { redo, redoDepth, undo, undoDepth } from "@codemirror/commands";
import { EditorSelection, EditorState, type Extension } from "@codemirror/state";
import { BlockType, EditorView, ViewPlugin } from "@codemirror/view";
import { flushSync } from "svelte";
import { gapCloses } from "../editor/paragraphs.ts";
import { setResting } from "../editor/rest.ts";
import { createEditor, type Editor, type EditorConfig } from "../editor/setup.ts";
import { remeasure } from "../editor/typography.ts";
import { focusedRange, setExample } from "../editor/zuhd.ts";
import { caretAboveKeyboard, evenCaret } from "./caret.ts";
import { toTop } from "./clock.ts";
import { found, setFound } from "./found.ts";
import { gaps } from "./gaps.ts";
import { endWord, phoneKeys } from "./keys.ts";
import { put } from "./letters.ts";
import { links } from "./links.ts";
import { finish, formatsAt, marks, press, type Format, type Formats } from "./marks.ts";
import { phoneTouch } from "./touch.ts";

/** A place on the page, in UTF-16 code units: the character to have in the first row, or words
 * that were searched for, to have in the middle and marked. */
export type Spot = number | { readonly from: number; readonly to: number };

export interface Shown {
  /** What a screen reader calls the page. */
  label: string;
  readOnly: boolean;
  at: Spot;
}

/** The page as the phone's state needs it (phone.svelte.ts), so its tests need no editor. */
export interface Page {
  /** Puts a text on the page, with the pen down. */
  show(text: string, how: Shown): void;
  text(): string;
  /** The first character of the first row in view, or of the next where only its foot is left. */
  top(): number;
  /** Scrolls there, as `show` does. Zero leaves the page where it is. */
  go(at: Spot): void;
  /** Takes up the pen. iOS brings its keyboard up only within the tap that asked for it. */
  write(): void;
  /** Puts the pen down, and the keyboard with it. */
  rest(): void;
  /** Waits until what the screen shows is the page as it is now. */
  drawn(): Promise<void>;
  /** Whether there is something to undo, or to do again. */
  can(step: "undo" | "redo"): boolean;
  step(step: "undo" | "redo"): void;
}

export interface PageEvents {
  edited(): void;
  /** The page has the keyboard, or no longer has it. */
  writing(on: boolean): void;
  /** The line that the text goes by has left the page at the top, or is back on it. */
  under(on: boolean): void;
  /** The next letter may be in another format than the last one. */
  moved(): void;
  /** A link was tapped. */
  follow(address: string): void;
}

/** What the phone's settings change on the page. */
export type PageConfig = Pick<
  EditorConfig,
  "basmallah" | "typewriter" | "zuhd" | "focusGranularity"
>;

/** A text that can't be written in has no use for a caret, so a tap on it reveals no Markdown. */
const alwaysAtRest = EditorState.transactionExtender.of((tr) =>
  tr.selection ? { effects: setResting.of(true) } : null,
);

const WORDS = /[\p{L}\p{N}]/u;

/** Where the first line with words in it begins, which is what a text goes by (writing.rs). */
function firstWords({ doc }: EditorState): number | null {
  let from = 0;
  for (const line of doc.iterLines()) {
    if (WORDS.test(line)) return from;
    from += line.length + 1;
  }
  return null;
}

/** Says when that line has gone under the top edge, because then the page alone doesn't say any
 * more which text it is. */
const beginning = (under: (on: boolean) => void): Extension =>
  ViewPlugin.define((view) => {
    let is = false;
    const look = (): void =>
      view.requestMeasure({
        key: beginning,
        read: () => {
          const at = firstWords(view.state);
          if (at === null) return false;
          const bottom = view.documentTop + view.lineBlockAt(at).bottom;
          return bottom <= view.scrollDOM.getBoundingClientRect().top;
        },
        write: (now) => {
          if (now !== is) under((is = now));
        },
      });
    view.scrollDOM.addEventListener("scroll", look, { passive: true });
    look();
    return {
      update: ({ docChanged, geometryChanged }) => {
        if (docChanged || geometryChanged) look();
      },
      destroy: () => view.scrollDOM.removeEventListener("scroll", look),
    };
  });

/** A place in a text that's in view over `foot`: where the pen last was, or else in the middle. */
function placeInView(view: EditorView, foot: number): number | null {
  const { state, scrollDOM } = view;
  const { left, top, width } = scrollDOM.getBoundingClientRect();
  const { head } = state.selection.main;
  const pen = view.coordsAtPos(head);
  if (pen && pen.top >= top && pen.bottom <= foot && focusedRange(state, "paragraph", head))
    return head;
  const middle = (top + foot) / 2;
  for (let away = 0; away < middle - top; away += view.defaultLineHeight / 2)
    for (const y of [middle - away, middle + away]) {
      const at = view.posAtCoords({ x: left + width / 2, y }, false);
      // A drawn table is lit or dimmed as a whole.
      const drawn = view.lineBlockAt(at).type === BlockType.WidgetRange;
      if (!drawn && focusedRange(state, "paragraph", at)) return at;
    }
  return null;
}

/** The editor on a phone: a finger, and a keyboard that comes and goes. */
export class WritingPage implements Page {
  #parent: () => HTMLElement | undefined;
  #on: PageEvents;
  #editor: Editor | null = null;
  #config: Partial<PageConfig> = {};

  constructor(parent: () => HTMLElement | undefined, on: PageEvents) {
    this.#parent = parent;
    this.#on = on;
  }

  /** What only a text that's being written needs. */
  #writing(): Extension {
    return [
      // The keyboard helps as it does in any other app. What it may not touch is in
      // corrections.ts. The underlines and quotes that iOS would add stay off with `spellcheck`
      // (setup.ts).
      EditorView.contentAttributes.of({ autocapitalize: "sentences", autocorrect: "on" }),
      // With the keyboard gone there is no caret to look for, so the page reads as a whole.
      EditorView.focusChangeEffect.of((_, focusing) => (focusing ? null : setResting.of(true))),
      EditorView.updateListener.of((update) => {
        if (update.focusChanged) this.#on.writing(update.view.hasFocus);
        this.#on.moved();
      }),
      phoneKeys,
      marks,
      gapCloses.of(true),
      evenCaret,
      caretAboveKeyboard(() => this.#config.typewriter ?? false),
      beginning((on) => this.#on.under(on)),
    ];
  }

  show(text: string, { label, readOnly, at }: Shown): void {
    const parent = this.#parent();
    if (!parent) return;
    this.destroy();
    const editor = createEditor({
      parent,
      doc: text,
      readOnly,
      label,
      config: {
        ...this.#config,
        ...(readOnly && { typewriter: false }),
        spelling: false,
        grammar: false,
        formatBar: false,
      },
      extensions: [
        links((address) => this.#on.follow(address)),
        phoneTouch,
        gaps,
        found(),
        readOnly ? alwaysAtRest : this.#writing(),
      ],
      onChange: () => this.#on.edited(),
    });
    this.#editor = editor;
    editor.view.dispatch({ effects: setResting.of(true) });
    this.go(at);
    // Marks and headings are measured in the document's fonts, which can arrive after them.
    void document.fonts.ready.then(() => this.remeasure(editor));
  }

  /** Measures the page again: its fonts, its size or its margins changed. */
  remeasure(only: Editor | null = this.#editor): void {
    if (only && only === this.#editor) remeasure(only.view);
  }

  configure(config: PageConfig): void {
    this.#config = config;
    if (!this.#editor) return;
    const readOnly = this.#editor.view.state.readOnly;
    this.#editor.configure({ ...config, typewriter: config.typewriter && !readOnly });
  }

  /** Shows on the page what Zuhd mode does, while it's chosen in the sheet that covers the page from
   * `foot` on. Without one that's over. */
  showZuhd(foot: number | null): void {
    const view = this.#editor?.view;
    view?.dispatch({ effects: setExample.of(foot === null ? null : placeInView(view, foot)) });
  }

  text(): string {
    return this.#editor?.text() ?? "";
  }

  top(): number {
    const view = this.#editor?.view;
    if (!view || view.scrollDOM.scrollTop <= 0) return 0;
    const { left, top } = view.scrollDOM.getBoundingClientRect();
    // A row that has gone halfway under the edge isn't the one that's being read.
    const y = top + view.defaultLineHeight / 2;
    const at = view.posAtCoords({ x: left + 1, y }, false);
    // An Arabic row ends at the left, and where it ends the next one begins.
    return view.moveToLineBoundary(EditorSelection.cursor(at, -1), false).head;
  }

  go(at: Spot): void {
    const view = this.#editor?.view;
    // A page that's new is at its very top, where the opening shows as well.
    if (!view || at === 0) return;
    const within = (place: number) => Math.min(place, view.state.doc.length);
    if (typeof at === "number") {
      view.dispatch({ effects: EditorView.scrollIntoView(within(at), { y: "start" }) });
      return;
    }
    const [from, to] = [within(at.from), within(at.to)];
    view.dispatch({
      effects: [setFound.of({ from, to }), EditorView.scrollIntoView(from, { y: "center" })],
    });
  }

  /** Glides to the very beginning. */
  toTop(): void {
    const scroller = this.#editor?.view.scrollDOM;
    if (scroller) toTop(scroller);
  }

  write(): void {
    // Nothing that is covered can have the keyboard, and what covered the page is gone by now.
    flushSync();
    this.#editor?.view.focus();
  }

  /** One of the letters over the keyboard. */
  put(letter: string): void {
    const view = this.#editor?.view;
    if (!view) return;
    endWord(view);
    put(view, letter);
  }

  /** One of the formats over the keyboard. */
  format(format: Format): void {
    const view = this.#editor?.view;
    if (!view) return;
    endWord(view);
    press(view, format);
  }

  /** Which of them there are where the pen is. */
  formats(): Formats | null {
    const view = this.#editor?.view;
    return view ? formatsAt(view.state) : null;
  }

  /** Writes what's only drawn so far (marks.ts). */
  finish(): void {
    const view = this.#editor?.view;
    if (!view) return;
    endWord(view);
    finish(view);
  }

  /** The next frame is drawn with what changed, and is on the screen by the third. */
  async drawn(): Promise<void> {
    for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame);
  }

  rest(): void {
    const view = this.#editor?.view;
    if (!view) return;
    endWord(view);
    view.contentDOM.blur();
    view.dispatch({
      selection: EditorSelection.cursor(view.state.selection.main.head),
      effects: setResting.of(true),
    });
    // The browser would keep what was chosen, and the phone its handles and its menu there.
    document.getSelection()?.removeAllRanges();
  }

  can(step: "undo" | "redo"): boolean {
    const state = this.#editor?.view.state;
    return !!state && (step === "undo" ? undoDepth(state) : redoDepth(state)) > 0;
  }

  step(step: "undo" | "redo"): void {
    const view = this.#editor?.view;
    if (!view) return;
    (step === "undo" ? undo : redo)(view);
    // The sheet it's chosen from stays open, over the lower half of the page.
    const { head } = view.state.selection.main;
    view.dispatch({ effects: EditorView.scrollIntoView(head, { y: "center" }) });
  }

  destroy(): void {
    if (this.#editor?.view.hasFocus) this.#on.writing(false);
    this.#on.under(false);
    this.#editor?.view.destroy();
    this.#editor = null;
  }
}
