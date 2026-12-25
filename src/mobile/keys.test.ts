import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { afterEach, describe, expect, it, vi } from "vitest";
import { paragraphs } from "../editor/paragraphs.ts";
import { markdownDialect } from "../editor/dialect.ts";
import { typingAids } from "../editor/typingAids.ts";
import { fullStop, phoneKeys } from "./keys.ts";

/** What a keyboard does to the page: it puts letters in where the caret is. */
interface Keyboard {
  readonly text: string;
  readonly selectionEnd: number;
  commit(text: string): void;
}

/** Android's browser, with as much of its EditContext as CodeMirror uses. */
vi.hoisted(() => {
  // CodeMirror looks at the browser once, when it's loaded.
  Object.defineProperty(navigator, "userAgent", {
    value: "Mozilla/5.0 (Linux; Android 10; K; wv) Chrome/149.0.0.0 Mobile Safari/537.36",
  });
  class Context extends EventTarget implements Keyboard {
    text: string;
    selectionStart: number;
    selectionEnd: number;
    constructor(init: { text: string; selectionStart: number; selectionEnd: number }) {
      super();
      this.text = init.text;
      this.selectionStart = init.selectionStart;
      this.selectionEnd = init.selectionEnd;
    }
    updateText(from: number, to: number, text: string): void {
      this.text = this.text.slice(0, from) + text + this.text.slice(to);
    }
    updateSelection(start: number, end: number): void {
      this.selectionStart = start;
      this.selectionEnd = end;
    }
    updateSelectionBounds(): void {}
    updateCharacterBounds(): void {}
    /** Chrome changes its own copy first and says so after. */
    commit(text: string): void {
      const { selectionStart: from, selectionEnd: to } = this;
      this.updateText(from, to, text);
      this.updateSelection(from + text.length, from + text.length);
      const { selectionStart, selectionEnd } = this;
      const range = { updateRangeStart: from, updateRangeEnd: to, selectionStart, selectionEnd };
      this.dispatchEvent(Object.assign(new Event("textupdate"), { text, ...range }));
    }
  }
  Object.assign(window, { EditContext: Context });
});

// jsdom lays nothing out, and CodeMirror asks where the caret is.
Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
Range.prototype.getBoundingClientRect = () => new DOMRect();

const frame = () => new Promise((done) => requestAnimationFrame(done));

let view: EditorView;
afterEach(() => view.destroy());

type Key = (name: "Enter" | "Backspace") => void;

function open(doc: string): { keyboard: Keyboard; key: Key } {
  view = new EditorView({
    parent: document.body,
    state: EditorState.create({
      doc,
      selection: { anchor: doc.length },
      extensions: [
        markdownDialect(),
        history(),
        phoneKeys,
        typingAids(),
        paragraphs(),
        keymap.of([...defaultKeymap, ...historyKeymap]),
      ],
    }),
  });
  const { contentDOM } = view;
  return {
    keyboard: (contentDOM as unknown as { editContext: Keyboard }).editContext,
    key(name) {
      const keyCode = { Enter: 13, Backspace: 8 }[name];
      const how = { key: name, keyCode, bubbles: true, cancelable: true };
      contentDOM.dispatchEvent(new KeyboardEvent("keydown", how));
    },
  };
}

describe("Backspace from a phone's keyboard", () => {
  it("takes the last mark and leaves its letter", () => {
    const { keyboard, key } = open("ر\u0651\u064e");
    key("Backspace");
    expect(view.state.doc.toString()).toBe("ر\u0651");
    key("Backspace");
    expect(view.state.doc.toString()).toBe("ر");
    expect(keyboard.text).toBe("ر");
  });

  it("takes what is one sign as one", () => {
    const { key } = open("a👨\u200d👩\u200d👧");
    key("Backspace");
    expect(view.state.doc.toString()).toBe("a");
  });
});

describe("a keyboard on a phone that was busy", () => {
  it("keeps the line break when a letter comes with it", () => {
    const { keyboard, key } = open("one");
    key("Enter");
    keyboard.commit("t");
    expect(view.state.doc.toString()).toBe("one\n\nt");
    expect(keyboard.text).toBe("one\n\nt");
  });

  it("goes on with a list", () => {
    const { keyboard, key } = open("- one");
    key("Enter");
    keyboard.commit("t");
    expect(view.state.doc.toString()).toBe("- one\n- t");
  });

  it("keeps a Backspace when another mark comes with it", () => {
    const { keyboard, key } = open("بِسْمِ");
    key("Backspace");
    keyboard.commit("ُ");
    expect(view.state.doc.toString()).toBe("بِسْمُ");
    expect(keyboard.text).toBe("بِسْمُ");
  });
});

describe("hyphens on a phone", () => {
  it("become a dash a frame later, so that Android has two places to tell", async () => {
    const { keyboard } = open("so ");
    keyboard.commit("-");
    const before = keyboard.selectionEnd;
    keyboard.commit("-");
    expect(keyboard.text).toBe("so --");
    expect(keyboard.selectionEnd).toBe(before + 1);
    await frame();
    expect(keyboard.text).toBe("so –");
    expect(keyboard.selectionEnd).toBe(before);
    keyboard.commit("-");
    await frame();
    expect(view.state.doc.toString()).toBe("so —");
  });

  it("come back at a Backspace", async () => {
    const { keyboard, key } = open("so ");
    keyboard.commit("-");
    keyboard.commit("-");
    await frame();
    key("Backspace");
    expect(view.state.doc.toString()).toBe("so --");
  });

  it("become a dash when more letters come with them", async () => {
    const { keyboard } = open("so ");
    for (const letter of "---sure, --") keyboard.commit(letter);
    await frame();
    expect(view.state.doc.toString()).toBe("so —sure, –");
    expect(keyboard.text).toBe("so —sure, –");
    expect(view.state.selection.main.head).toBe(11);
  });

  it("stay as they are when they're gone from their place by then", async () => {
    const { keyboard, key } = open("so ");
    keyboard.commit("-");
    keyboard.commit("-");
    key("Backspace");
    await frame();
    expect(view.state.doc.toString()).toBe("so -");
  });
});

/** A change that CodeMirror read from the page, with the caret where it was before it. */
function typed(doc: string, at: number, text: string, caret = doc.length): string {
  view = new EditorView({
    state: EditorState.create({ doc, selection: { anchor: caret }, extensions: [fullStop] }),
  });
  const whole = view.state.update(view.state.replaceSelection(text));
  const answered = view.state
    .facet(EditorView.inputHandler)
    .some((handler) => handler(view, at, at, text, () => whole));
  if (!answered) view.dispatch(whole);
  const { doc: now, selection } = view.state;
  return `${now.sliceString(0, selection.main.head)}|${now.sliceString(selection.main.head)}`;
}

describe("Two spaces on a phone's keyboard", () => {
  it("are the full stop that it made of them", () => {
    expect(typed("I am sure ", 9, " ")).toBe("I am sure. |");
    expect(typed("هذا كتابي ", 9, " ")).toBe("هذا كتابي. |");
  });

  it("change nothing else that's typed", () => {
    expect(typed("sure", 4, " ")).toBe("sure |");
    expect(typed("sure ", 5, " ")).toBe("sure  |");
    expect(typed("sure ", 5, "a")).toBe("sure a|");
  });
});
