import { isolateHistory } from "@codemirror/commands";
import type { Extension, Transaction } from "@codemirror/state";
import { EditorView, runScopeHandlers, ViewPlugin, type ViewUpdate } from "@codemirror/view";
import { convert, planConversion, type Conversion } from "../editor/typingAids.ts";
import { corrections } from "./corrections.ts";

/**
 * CodeMirror holds Enter and Backspace back for a frame on Android, because keyboards there used
 * to change the page around them. With EditContext, in WebViews from 126 on, nothing but the
 * editor changes the page, and holding a key back does harm: a letter that comes within the frame
 * makes it forget Enter, as when a busy phone hands over several keys at once, and Chrome has by
 * then taken a letter with all its marks. So there the keys do at once what they do on the
 * desktop, where the last mark goes first.
 */
const keysAtOnce = ViewPlugin.define((view) => {
  const page = view.contentDOM as HTMLElement & { editContext?: unknown };
  const keydown = (event: KeyboardEvent): void => {
    if (!page.editContext || event.isComposing) return;
    if (event.key !== "Enter" && event.key !== "Backspace") return;
    if (!runScopeHandlers(view, event, "editor")) return;
    event.preventDefault();
    event.stopPropagation();
  };
  // CodeMirror listens on the same element, and what captures comes first.
  page.addEventListener("keydown", keydown, true);
  return { destroy: () => page.removeEventListener("keydown", keydown, true) };
});

/**
 * Ends the word that the keyboard holds open, before something else than its own keys changes the
 * page. Many keyboards put a whole word in again with each of its letters. With an EditContext none
 * is told that the word has changed, or has moved, and it would put its own over that: a letter of
 * the row was gone again, and so was a title. Below WebView 126 Chrome ends the word by itself.
 */
export function endWord(view: EditorView): void {
  const page = view.contentDOM as HTMLElement & { editContext?: object | null };
  const context = page.editContext;
  if (!context || !view.compositionStarted) return;
  page.editContext = null;
  page.editContext = context;
}

/** Hyphens that are on the page and will be a dash after the next frame. */
interface Hyphens {
  readonly typed: Transaction;
  readonly conversion: Conversion;
  readonly text: string;
  /** Where they are by now. */
  from: number;
  to: number;
}

/**
 * Two hyphens make one dash, so the caret has the same number after the dash as before the
 * second hyphen. Android tells a keyboard only of a number that changes, so the keyboard would
 * take the text to be a character longer than it is, and from there on look for everything one
 * place too far: Gboard left a space before the full stop that it makes of two spaces. So the
 * second hyphen is on the page for a frame, and the keyboard hears of it and then of the dash.
 */
export const dashInTwoSteps = ViewPlugin.fromClass(
  class {
    private waiting: Hyphens[] = [];
    private frame = 0;
    private readonly view: EditorView;

    constructor(view: EditorView) {
      this.view = view;
    }

    update({ changes }: ViewUpdate): void {
      for (const hyphens of this.waiting) {
        hyphens.from = changes.mapPos(hyphens.from, 1);
        hyphens.to = changes.mapPos(hyphens.to, -1);
      }
    }

    wait(typed: Transaction, conversion: Conversion): void {
      const { from } = conversion;
      const to = typed.state.selection.main.head;
      // A third hyphen takes the two before it along.
      this.waiting = this.waiting.filter((hyphens) => hyphens.to <= from);
      this.waiting.push({ typed, conversion, text: typed.state.sliceDoc(from, to), from, to });
      this.frame ||= requestAnimationFrame(() => this.convert());
    }

    private convert(): void {
      this.frame = 0;
      for (let next = this.waiting.shift(); next; next = this.waiting.shift()) {
        const { typed, conversion, text, from, to } = next;
        const { state, composing } = this.view;
        // Nothing changes around a word that the keyboard holds open.
        if (composing || state.sliceDoc(from, to) !== text) continue;
        if (state.doc.eq(typed.state.doc) && state.selection.main.head === to) {
          this.view.dispatch(convert({ changes: typed.changes, state }, conversion));
          continue;
        }
        // On a busy phone more letters have come meanwhile.
        this.view.dispatch({
          changes: { from, to, insert: conversion.output },
          userEvent: "input.type.aid",
          annotations: isolateHistory.of("full"),
        });
      }
    }

    destroy(): void {
      cancelAnimationFrame(this.frame);
    }
  },
  {
    provide: (plugin) =>
      EditorView.inputHandler.of((view, from, to, text, insert) => {
        if (view.composing || from !== to || view.state.selection.main.head !== from) return false;
        const conversion = planConversion(view.state, text);
        if (!conversion || conversion.output.length !== conversion.to - conversion.from)
          return false;
        const typed = insert();
        view.dispatch(typed);
        view.plugin(plugin)?.wait(typed, conversion);
        return true;
      }),
  },
);

/** What the keyboards of phones need of the editor. */
export const phoneKeys: Extension = [keysAtOnce, corrections, dashInTwoSteps];
