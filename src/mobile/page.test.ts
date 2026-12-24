import { defaultKeymap } from "@codemirror/commands";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { afterEach, describe, expect, it } from "vitest";
import { backspace } from "./page.ts";

// jsdom lays nothing out, and CodeMirror asks where the caret is.
Range.prototype.getClientRects = () => [] as unknown as DOMRectList;

let view: EditorView;
afterEach(() => view.destroy());

/** What the browser reports as deleted, answered as CodeMirror does. */
function deleted(doc: string, from: number, to: number, caret = to): string {
  view = new EditorView({
    state: EditorState.create({
      doc,
      selection: { anchor: caret },
      extensions: [backspace, keymap.of(defaultKeymap)],
    }),
  });
  const whole = view.state.update({ changes: { from, to } });
  const answered = view.state
    .facet(EditorView.inputHandler)
    .some((handler) => handler(view, from, to, "", () => whole));
  if (!answered) view.dispatch(whole);
  return view.state.doc.toString();
}

describe("Backspace from a phone's keyboard", () => {
  it("takes the last mark and leaves its letter", () => {
    expect(deleted("بِسْمِ", 4, 6)).toBe("بِسْم");
    expect(deleted("ر\u0651\u064e", 0, 3)).toBe("ر\u0651");
    expect(deleted("h\u0323", 0, 2)).toBe("h");
  });

  it("takes what is one sign as one", () => {
    expect(deleted("a👨‍👩‍👧", 1, 9)).toBe("a");
    expect(deleted("a❤\ufe0f", 1, 3)).toBe("a");
  });

  it("leaves every other deletion as the keyboard made it", () => {
    // A word, a letter elsewhere, and a bare letter.
    expect(deleted("قَالَ لَهُ", 6, 10)).toBe("قَالَ ");
    expect(deleted("بِسْمِ", 0, 2, 6)).toBe("سْمِ");
    expect(deleted("قال", 2, 3)).toBe("قا");
  });
});
