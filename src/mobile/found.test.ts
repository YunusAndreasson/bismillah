import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { describe, expect, it } from "vitest";
import { rest, setResting } from "../editor/rest.ts";
import { found, setFound } from "./found.ts";

/** The words that are marked on the page. */
function marked(state: EditorState): string[] {
  const words: string[] = [];
  for (const marks of state.facet(EditorView.decorations))
    if (typeof marks !== "function")
      marks.between(0, state.doc.length, (from, to) => void words.push(state.sliceDoc(from, to)));
  return words;
}

const page = () => {
  const state = EditorState.create({ doc: "one two three", extensions: [rest(), found()] });
  const effects = [setResting.of(true), setFound.of({ from: 4, to: 7 })];
  return state.update({ effects }).state;
};

describe("words that a search led to", () => {
  it("are marked until the pen is taken up, or the page is tapped or changed", () => {
    expect(marked(page())).toEqual(["two"]);
    expect(marked(page().update({ effects: setResting.of(true) }).state)).toEqual(["two"]);
    for (const tr of [
      { effects: setResting.of(false) },
      { selection: { anchor: 2 }, userEvent: "select.pointer" },
      { changes: { from: 0, insert: "a" } },
    ])
      expect(marked(page().update(tr).state)).toEqual([]);
  });

  it("are the last ones that were looked for, and nothing where there are none", () => {
    const next = page().update({ effects: setFound.of({ from: 8, to: 13 }) }).state;
    expect(marked(next)).toEqual(["three"]);
    expect(marked(next.update({ effects: setFound.of({ from: 8, to: 8 }) }).state)).toEqual([]);
  });
});
