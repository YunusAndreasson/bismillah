import { isolateHistory } from "@codemirror/commands";
import type { Extension, Transaction } from "@codemirror/state";
import { EditorView, runScopeHandlers, ViewPlugin, type ViewUpdate } from "@codemirror/view";
import { convert, planConversion, type Conversion } from "../editor/typingAids.ts";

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
 * A phone's keyboard makes a full stop of two spaces, in this app as in any other. CodeMirror
 * takes it for a mistake and puts a space there instead, before the one that was just typed,
 * which is a place where nobody can type one.
 */
export const fullStop = EditorView.inputHandler.of((view, from, to, text) => {
  const { empty, head } = view.state.selection.main;
  if (text !== " " || !empty || from !== to || from !== head - 1) return false;
  if (view.state.sliceDoc(from, head) !== " ") return false;
  view.dispatch({
    changes: { from, insert: "." },
    selection: { anchor: head + 1 },
    userEvent: "input.type",
  });
  return true;
});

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
export const phoneKeys: Extension = [keysAtOnce, fullStop, dashInTwoSteps];
