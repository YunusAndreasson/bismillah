import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MENU, phoneTouch } from "./touch.ts";

// jsdom lays nothing out, and CodeMirror asks where the caret is.
Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
Range.prototype.getBoundingClientRect = () => new DOMRect();
document.elementFromPoint = () => null;

const TEXT = "She baked loaves.\n\n| a | b |\n|---|---|\n| 1 | 2 |";

let view: EditorView;
let page: HTMLElement & { editContext?: object | null };

beforeEach(() => {
  vi.useFakeTimers();
  view = new EditorView({
    parent: document.body,
    state: EditorState.create({ doc: TEXT, selection: { anchor: 4 }, extensions: phoneTouch }),
  });
  page = view.contentDOM;
});
afterEach(() => {
  view.destroy();
  vi.useRealTimers();
});

const send = (type: string) => page.dispatchEvent(new Event(type, { bubbles: true }));
const chosen = () => {
  const { from, to } = view.state.selection.main;
  return view.state.sliceDoc(from, to);
};

describe("a tap below the text", () => {
  /** The browser puts the caret into the last line, above the finger, and then says so. */
  function tapBelow(): void {
    send("pointerdown");
    send("pointerup");
    send("mousedown");
    const { node } = view.domAtPos(TEXT.length);
    document.getSelection()?.collapse(node, 2);
    page.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, clientY: 1000 }));
  }
  /** Where the page's own caret is, in the text. */
  const caret = () => {
    const at = document.getSelection();
    return at?.focusNode ? view.posAtDOM(at.focusNode, at.focusOffset) : -1;
  };

  it("puts the caret at its end", () => {
    tapBelow();
    expect(view.state.selection.main.head).toBe(TEXT.length);
    expect(caret()).toBe(TEXT.length);
  });

  it("leaves it there when it's there already", () => {
    view.dispatch({ selection: { anchor: TEXT.length } });
    tapBelow();
    expect(view.state.selection.main.head).toBe(TEXT.length);
    expect(caret()).toBe(TEXT.length);
  });
});

describe("Android's menu", () => {
  it.each(["copy", "cut", "paste"])("closes on a page without the keyboard's text: %s", (act) => {
    const keyboards = {};
    page.editContext = keyboards;
    send(act);
    // Chrome moves the caret in this moment, and counts on the page.
    expect(page.editContext).toBeNull();
    vi.advanceTimersByTime(MENU + 1);
    expect(page.editContext).toBe(keyboards);
  });

  it("gives the keyboard's text back once, however often one pastes", () => {
    const keyboards = {};
    page.editContext = keyboards;
    send("paste");
    vi.advanceTimersByTime(MENU / 2);
    send("paste");
    vi.advanceTimersByTime(MENU - 1);
    expect(page.editContext).toBeNull();
    vi.advanceTimersByTime(2);
    expect(page.editContext).toBe(keyboards);
  });

  it("leaves a page alone that has no such text, as on the iPhone", () => {
    send("copy");
    vi.advanceTimersByTime(MENU + 1);
    expect(page.editContext).toBeUndefined();
  });

  /** The menu's “Select all”, as the browser does it: from `target`, up to the drawn table. */
  function selectAll(target: EventTarget): void {
    target.dispatchEvent(new Event("selectstart", { bubbles: true }));
    view.dispatch({ selection: { anchor: 0, head: 19 }, userEvent: "select" });
    vi.advanceTimersByTime(MENU);
  }
  const caretOnPage = () =>
    document.getSelection()?.selectAllChildren(page.firstElementChild ?? page);

  it("chooses all of a text, also what the browser passes over", () => {
    caretOnPage();
    selectAll(page);
    expect(chosen()).toBe(TEXT);
  });

  it("does so where a text can't be written in as well, but not for the sheet above it", () => {
    selectAll(document.body);
    expect(chosen()).toBe(TEXT.slice(0, 19));
    caretOnPage();
    selectAll(document.body);
    expect(chosen()).toBe(TEXT);
  });

  it("isn't mistaken for a finger that chooses a word", () => {
    caretOnPage();
    send("pointerdown");
    send("selectstart");
    view.dispatch({ selection: { anchor: 4, head: 9 }, userEvent: "select" });
    send("pointercancel");
    vi.advanceTimersByTime(MENU);
    expect(chosen()).toBe("baked");
  });

  it("isn't mistaken for a tap below the text, which begins there as well", () => {
    caretOnPage();
    for (const step of ["pointerdown", "pointerup", "mousedown"]) send(step);
    selectAll(page);
    send("mouseup");
    expect(chosen()).toBe(TEXT.slice(0, 19));
    // The next one is the menu's again.
    selectAll(page);
    expect(chosen()).toBe(TEXT);
  });

  it("never chooses all where the browser only put the caret down", () => {
    caretOnPage();
    send("selectstart");
    vi.advanceTimersByTime(MENU);
    expect(chosen()).toBe("");
  });
});
