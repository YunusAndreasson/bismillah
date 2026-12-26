import { StateEffect, StateField, type Extension } from "@codemirror/state";
import { Decoration, EditorView, type DecorationSet } from "@codemirror/view";
import { setResting } from "../editor/rest.ts";

/** Marks the words that a search led to, so that the eye finds them on the page. */
export const setFound = StateEffect.define<{ from: number; to: number }>();

const marked = Decoration.mark({ class: "found" });

const foundField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(marks, tr) {
    for (const effect of tr.effects) {
      if (effect.is(setFound)) {
        const { from, to } = effect.value;
        return from < to ? Decoration.set(marked.range(from, to)) : Decoration.none;
      }
      if (effect.is(setResting) && !effect.value) return Decoration.none;
    }
    return tr.docChanged || tr.isUserEvent("select") ? Decoration.none : marks;
  },
  provide: (field) => EditorView.decorations.from(field),
});

/** The mark goes with the first tap on the page, once it has been seen. */
export function found(): Extension {
  return foundField;
}
