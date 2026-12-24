import { redo, redoDepth, undo, undoDepth } from "@codemirror/commands";
import { EditorSelection, EditorState, findClusterBreak, type Extension } from "@codemirror/state";
import { EditorView, runScopeHandlers, ViewPlugin } from "@codemirror/view";
import { tablePosAt } from "../editor/previewTables.ts";
import { setResting } from "../editor/rest.ts";
import { createEditor, type Editor, type EditorConfig } from "../editor/setup.ts";
import { remeasure } from "../editor/typography.ts";

export interface Shown {
  /** What a screen reader calls the page. */
  label: string;
  readOnly: boolean;
  /** The character to have in the first row, in UTF-16 code units. */
  top: number;
}

/** The page as the phone's state needs it (phone.svelte.ts), so its tests need no editor. */
export interface Page {
  /** Puts a text on the page, with the pen down. */
  show(text: string, how: Shown): void;
  text(): string;
  /** The first character of the first row in view. */
  top(): number;
  /** Takes up the pen. iOS brings its keyboard up only within the tap that asked for it. */
  write(): void;
  /** Puts the pen down, and the keyboard with it. */
  rest(): void;
  /** Whether there is something to undo, or to do again. */
  can(step: "undo" | "redo"): boolean;
  step(step: "undo" | "redo"): void;
}

export interface PageEvents {
  edited(): void;
  /** The page has the keyboard, or no longer has it. */
  writing(on: boolean): void;
}

/** What the phone's settings change on the page. */
export type PageConfig = Pick<
  EditorConfig,
  "basmallah" | "typewriter" | "zuhd" | "focusGranularity" | "smartPunctuation"
>;

/** A text that can't be written in has no use for a caret, so a tap on it reveals no Markdown. */
const alwaysAtRest = EditorState.transactionExtender.of((tr) =>
  tr.selection ? { effects: setResting.of(true) } : null,
);

/** The keyboard covers half of the page, and often the line that was tapped to bring it up. */
const caretAboveKeyboard = ViewPlugin.fromClass(
  class {
    private height: number;
    private readonly resize: ResizeObserver;

    constructor(view: EditorView) {
      this.height = view.scrollDOM.clientHeight;
      this.resize = new ResizeObserver(() => {
        const height = view.scrollDOM.clientHeight;
        const shorter = height < this.height;
        this.height = height;
        if (!shorter || !view.hasFocus) return;
        view.dispatch({
          effects: EditorView.scrollIntoView(view.state.selection.main, {
            y: "nearest",
            yMargin: view.defaultLineHeight,
          }),
        });
      });
      this.resize.observe(view.scrollDOM);
    }

    destroy(): void {
      this.resize.disconnect();
    }
  },
);

/** Where a tap that has just ended is in the text. */
function tapped(view: EditorView, event: MouseEvent): EditorSelection | null {
  // A drawn table holds none of its source, so only the table can say.
  const cell = tablePosAt(view, event.clientX, event.clientY);
  if (cell) return EditorSelection.create([EditorSelection.cursor(cell.pos, cell.assoc)]);
  const at = document.getSelection();
  if (!at?.anchorNode || !at.focusNode || !view.contentDOM.contains(at.focusNode)) return null;
  return EditorSelection.single(
    view.posAtDOM(at.anchorNode, at.anchorOffset),
    view.posAtDOM(at.focusNode, at.focusOffset),
  );
}

/**
 * CodeMirror leaves a finger's tap to the browser, which puts the caret down at once and says so
 * a moment later. In between, the release shows the tapped block's Markdown (livePreview.ts), and
 * drawing that would put the caret back where it was before. So the tap is read first.
 */
const tap = ViewPlugin.define(() => ({ finger: false }), {
  eventHandlers: {
    pointerdown(event) {
      this.finger = event.pointerType !== "mouse";
    },
    mouseup(event, view) {
      if (!this.finger || event.button !== 0) return;
      const selection = tapped(view, event);
      if (selection && !selection.eq(view.state.selection))
        view.dispatch({ selection, userEvent: "select.pointer" });
    },
  },
});

/**
 * Chrome on Android takes a letter with all its marks when a keyboard sends Backspace as a key.
 * On the desktop the last mark goes first, so that a wrong one can be mended by itself, and here
 * the key does what it does there.
 */
export const backspace = EditorView.inputHandler.of((view, from, to, text) => {
  const { empty, head } = view.state.selection.main;
  if (text || !empty || to !== head || to - from < 2) return false;
  if (findClusterBreak(view.state.sliceDoc(from, to), 0) !== to - from) return false;
  return runScopeHandlers(view, new KeyboardEvent("keydown", { key: "Backspace" }), "editor");
});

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
  #touch(): Extension {
    return [
      // The keyboard's own shift key, as in any other app. Nothing typed is changed by it.
      EditorView.contentAttributes.of({ autocapitalize: "sentences" }),
      // With the keyboard gone there is no caret to look for, so the page reads as a whole.
      EditorView.focusChangeEffect.of((_, focusing) => (focusing ? null : setResting.of(true))),
      EditorView.updateListener.of((update) => {
        if (update.focusChanged) this.#on.writing(update.view.hasFocus);
      }),
      tap,
      backspace,
      caretAboveKeyboard,
    ];
  }

  show(text: string, { label, readOnly, top }: Shown): void {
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
      extensions: readOnly ? alwaysAtRest : this.#touch(),
      onChange: () => this.#on.edited(),
    });
    this.#editor = editor;
    editor.view.dispatch({
      effects: [
        setResting.of(true),
        // At its very top the opening shows as well.
        ...(top > 0 ? [EditorView.scrollIntoView(Math.min(top, text.length), { y: "start" })] : []),
      ],
    });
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

  text(): string {
    return this.#editor?.text() ?? "";
  }

  top(): number {
    const view = this.#editor?.view;
    if (!view || view.scrollDOM.scrollTop <= 0) return 0;
    const { left, top } = view.scrollDOM.getBoundingClientRect();
    const at = view.posAtCoords({ x: left + 1, y: top + 1 }, false);
    // An Arabic row ends at the left, and where it ends the next one begins.
    return view.moveToLineBoundary(EditorSelection.cursor(at, -1), false).head;
  }

  write(): void {
    this.#editor?.view.focus();
  }

  rest(): void {
    const view = this.#editor?.view;
    if (!view) return;
    view.contentDOM.blur();
    view.dispatch({
      selection: EditorSelection.cursor(view.state.selection.main.head),
      effects: setResting.of(true),
    });
  }

  can(step: "undo" | "redo"): boolean {
    const state = this.#editor?.view.state;
    return !!state && (step === "undo" ? undoDepth(state) : redoDepth(state)) > 0;
  }

  step(step: "undo" | "redo"): void {
    if (this.#editor) (step === "undo" ? undo : redo)(this.#editor.view);
  }

  destroy(): void {
    if (this.#editor?.view.hasFocus) this.#on.writing(false);
    this.#editor?.view.destroy();
    this.#editor = null;
  }
}
