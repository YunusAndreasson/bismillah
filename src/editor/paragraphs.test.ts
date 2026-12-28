import { defaultKeymap } from "@codemirror/commands";
import { EditorSelection, EditorState, type Extension } from "@codemirror/state";
import { ensureSyntaxTree } from "@codemirror/language";
import { EditorView, keymap, runScopeHandlers } from "@codemirror/view";
import { describe, expect, it } from "vitest";
import { markdownDialect } from "./dialect.ts";
import { gapCloses, paragraphBreak, paragraphs, undoBreak } from "./paragraphs.ts";

/** A parsed state with the caret at `|` (removed from the text). */
function at(marked: string, more: Extension = []): EditorState {
  const caret = marked.indexOf("|");
  const doc = marked.replaceAll("|", "");
  const state = EditorState.create({
    doc,
    selection: EditorSelection.cursor(caret),
    extensions: [markdownDialect(), paragraphs(), keymap.of(defaultKeymap), more],
  });
  ensureSyntaxTree(state, state.doc.length, 5000);
  return state.update({}).state;
}

/** The document after Enter, with the caret marked, or null where Enter keeps its meaning. */
function enter(marked: string): string | null {
  const state = at(marked);
  const spec = paragraphBreak(state);
  if (!spec) return null;
  const next = state.update(spec).state;
  const head = next.selection.main.head;
  return `${next.sliceDoc(0, head)}|${next.sliceDoc(head)}`;
}

describe("Enter as a paragraph break", () => {
  it.each([
    ["the end of a paragraph", "One.|", "One.\n\n|"],
    ["the end of a paragraph before the next", "One.|\n\nTwo.", "One.\n\n|\n\nTwo."],
    ["the middle of a line", "One.| Two.", "One.\n\n| Two."],
    ["a heading", "# Title|", "# Title\n\n|"],
    ["Arabic", "بسم الله.|", "بسم الله.\n\n|"],
    ["a line whose paragraph runs on below", "One|\ntwo.", "One\n\n|\n\ntwo."],
    ["spaces before the caret, kept as typed", "One.  |", "One.  \n\n|"],
  ])("breaks the paragraph at %s", (_name, before, after) => {
    expect(enter(before)).toBe(after);
  });

  it.each([
    ["a list item (lang-markdown continues the list)", "- one|"],
    ["a quote (lang-markdown continues the quote)", "> one|"],
    ["fenced code", "```\ncode|\n```"],
    ["a blank line", "One.\n\n|"],
    ["the start of a line", "|One."],
    ["frontmatter", "---\ntitle: x|\n---\n\nText."],
    ["a table", "| a | b |\n|---|---|\n| 1 | 2 ||"],
    ["a setext heading", "Title|\n====="],
  ])("keeps the usual Enter in %s", (_name, before) => {
    expect(enter(before)).toBeNull();
  });

  it("replaces a selection within the line", () => {
    const state = EditorState.create({
      doc: "One two.",
      selection: EditorSelection.range(3, 7),
      extensions: [markdownDialect(), paragraphs()],
    });
    ensureSyntaxTree(state, state.doc.length, 5000);
    const parsed = state.update({}).state;
    const spec = paragraphBreak(parsed);
    expect(spec).not.toBeNull();
    if (spec) expect(parsed.update(spec).state.doc.toString()).toBe("One\n\n.");
  });
});

describe("Backspace after a paragraph break", () => {
  it("takes the whole break back, and only straight after", () => {
    for (const before of ["One.|", "One|\ntwo."]) {
      const state = at(before);
      const spec = paragraphBreak(state);
      expect(spec).not.toBeNull();
      if (!spec) continue;
      const broken = state.update(spec).state;
      const back = undoBreak(broken);
      expect(back).not.toBeNull();
      if (back) {
        const restored = broken.update(back).state;
        expect(restored.doc.toString()).toBe(before.replaceAll("|", ""));
        expect(restored.selection.main.head).toBe(before.indexOf("|"));
      }
      // Typing after the break ends it: Backspace is an ordinary Backspace again.
      const typed = broken.update({
        changes: { from: broken.selection.main.head, insert: "x" },
        selection: { anchor: broken.selection.main.head + 1 },
        userEvent: "input.type",
      }).state;
      expect(undoBreak(typed)).toBeNull();
    }
  });

  it("does nothing after an ordinary newline", () => {
    const state = at("One.|");
    const typed = state.update({
      changes: { from: 4, insert: "\n" },
      selection: { anchor: 5 },
      userEvent: "input",
    }).state;
    expect(undoBreak(typed)).toBeNull();
  });
});

describe("without a Shift-Enter, on a phone (ADR-0033)", () => {
  /** What's typed there, with `⏎` for Enter and `⌫` for Backspace, and the caret marked. */
  function typed(keys: string, marked = "|"): string {
    const view = new EditorView({ state: at(marked, gapCloses.of(true)) });
    for (const key of keys) {
      const name = { "⏎": "Enter", "⌫": "Backspace" }[key];
      if (name) {
        const pressed = new KeyboardEvent("keydown", { key: name });
        expect(runScopeHandlers(view, pressed, "editor")).toBe(true);
      } else view.dispatch(view.state.replaceSelection(key));
    }
    const { state } = view;
    const { head } = state.selection.main;
    view.destroy();
    return `${state.sliceDoc(0, head)}|${state.sliceDoc(head)}`;
  }

  it("begins a paragraph with Enter, as anywhere", () => {
    expect(typed("One.⏎Two.")).toBe("One.\n\nTwo.|");
  });

  it("closes the gap with Backspace, and joins the lines with the next", () => {
    expect(typed("One.⏎⌫")).toBe("One.\n|");
    expect(typed("One.⏎⌫⌫")).toBe("One.|");
    // Later as well, because it's an ordinary Backspace.
    expect(typed("⌫", "One.\n\n|Two.")).toBe("One.\n|Two.");
  });

  it("goes on with lines where there are lines", () => {
    expect(typed("12 High Street⏎⌫Leeds⏎England")).toBe("12 High Street\nLeeds\nEngland|");
    expect(typed("⏎Floor 2", "12 High Street|\nLeeds")).toBe("12 High Street\nFloor 2|\nLeeds");
  });

  it("begins a paragraph with Enter on the empty line after them", () => {
    expect(typed("One,⏎⌫two⏎⏎Three")).toBe("One,\ntwo\n\nThree|");
  });

  it("leaves lists to themselves", () => {
    expect(typed("- one⏎two")).toBe("- one\n- two|");
  });

  it.each([
    ["with a gap", "- one⏎⏎Two", "|", "- one\n\nTwo|"],
    ["that Backspace closes", "1. one⏎⏎⌫", "|", "1. one\n|"],
    ["before what comes after it", "⏎Two", "- one\n- |\n\nThree", "- one\n\nTwo|\n\nThree"],
    [
      "and begins another for what's left",
      "⏎Two",
      "- one\n- |\n- three",
      "- one\n\nTwo|\n\n- three",
    ],
    ["one level at a time", "⏎", "- one\n  - two\n  - |", "- one\n  - two\n- |"],
    ["where there's a gap already", "⏎Two", "- one\n\n- |", "- one\n\nTwo|"],
    ["where nothing was in it", "⏎", "One.\n\n- |", "One.\n\n|"],
  ])("ends a list %s", (_name, keys, before, after) => {
    expect(typed(keys, before)).toBe(after);
  });

  it("doesn't take a rule for a list", () => {
    expect(typed("⏎", "Title\n-|")).toBe("Title\n-\n|");
  });
});
