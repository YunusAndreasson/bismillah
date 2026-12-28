import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { describe, expect, it } from "vitest";
import { LETTERS, put } from "./letters.ts";

/** The page after a tap on one of the letters, with the caret at `|`. */
function tap(text: string, letter: string, head = text.indexOf("|")): string {
  const doc = text.replace("|", "");
  const view = new EditorView({
    state: EditorState.create({ doc, selection: { anchor: text.indexOf("|"), head } }),
  });
  put(view, letter);
  const { doc: now, selection } = view.state;
  view.destroy();
  expect(selection.main.empty).toBe(true);
  return `${now.sliceString(0, selection.main.head)}|${now.sliceString(selection.main.head)}`;
}

describe("A letter over the keyboard", () => {
  it("goes in where the caret is", () => {
    expect(tap("Qur|an", "ʾ")).toBe("Qurʾ|an");
    expect(tap("the |", "ʿ")).toBe("the ʿ|");
    expect(tap("|", "ḥ")).toBe("ḥ|");
    expect(tap("a|", "ḥ")).toBe("aḥ|");
  });

  it("takes the place of its plain letter, and its case", () => {
    expect(tap("h|", "ḥ")).toBe("ḥ|");
    expect(tap("the H|", "ḥ")).toBe("the Ḥ|");
    expect(tap("Kita|b", "ā")).toBe("Kitā|b");
    expect(tap("I|", "ī")).toBe("Ī|");
  });

  it("stands beside itself in a doubled letter", () => {
    expect(tap("qaṣ|", "ṣ")).toBe("qaṣṣ|");
  });

  it("takes the place of what's chosen", () => {
    expect(tap("a|bc", "ā", 3)).toBe("aā|");
  });

  it("is one that the file keeps as one", () => {
    for (const letter of LETTERS) {
      expect([...letter]).toHaveLength(1);
      expect(letter.normalize("NFC")).toBe(letter);
      expect(letter.toUpperCase()).toHaveLength(1);
    }
  });
});
