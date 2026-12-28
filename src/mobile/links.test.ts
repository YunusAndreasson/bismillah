import { ensureSyntaxTree } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { afterEach, describe, expect, it } from "vitest";
import { markdownDialect } from "../editor/dialect.ts";
import { livePreview } from "../editor/livePreview.ts";
import { rest, setResting } from "../editor/rest.ts";
import { leadsTo, links } from "./links.ts";

// jsdom lays nothing out.
Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
document.elementFromPoint = () => null;

let view: EditorView;
let opened: string[] = [];
afterEach(() => {
  view.destroy();
  opened = [];
});

/** A page with the pen down. */
function page(doc: string): void {
  view = new EditorView({
    parent: document.body,
    state: EditorState.create({
      doc: `${doc}\n\nThe end.`,
      extensions: [
        links((address) => opened.push(address)),
        markdownDialect(),
        livePreview(),
        rest(),
      ],
    }),
  });
  ensureSyntaxTree(view.state, view.state.doc.length, 5000);
  view.dispatch({ effects: setResting.of(true) });
}

/** The words that look like links, as they're drawn. */
const drawn = () => [...view.contentDOM.querySelectorAll(".cm-md-link")];

/** Presses on one place and lets go at another, and says what the browser still did itself. */
function tap(on: Element, off = on): string[] {
  const left: string[] = [];
  const send = (type: string, at: Element) => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true });
    if (at.dispatchEvent(event)) left.push(type);
  };
  send("mousedown", on);
  send("mouseup", off);
  send("click", off);
  return left;
}

describe("a tap on a link", () => {
  it.each([
    ["[she](https://a.b/c)", "https://a.b/c"],
    ['[she](https://a.b/c "of rye")', "https://a.b/c"],
    ["[she](<https://a.b/c d>)", "https://a.b/c d"],
    ["[she](https://a.b/c_\\(d\\))", "https://a.b/c_(d)"],
    ["[**she** baked](https://a.b/c)", "https://a.b/c"],
    ["[أَمَانَةٌ](https://a.b/أمانة)", "https://a.b/أمانة"],
    ["[https://a.b](https://c.d)", "https://c.d"],
    ["[she][1]\n\n[1]: https://a.b/c", "https://a.b/c"],
    ["<https://a.b/c>", "https://a.b/c"],
    ["<her@a.b>", "mailto:her@a.b"],
    ["https://a.b/c", "https://a.b/c"],
    ["www.a.b/c", "https://www.a.b/c"],
    ["her@a.b", "mailto:her@a.b"],
  ])("opens %s", (text, address) => {
    page(`She said: ${text}`);
    const words = drawn();
    expect(words.length).toBeGreaterThan(0);
    for (const word of words) {
      opened = [];
      // Nothing is left for the browser, which would bring the keyboard.
      expect(tap(word)).toEqual([]);
      expect(opened).toEqual([address]);
    }
  });

  it("is a tap on words where it leads nowhere outside", () => {
    page("A [place](#here), a [file](chapter.md) and an [app](shortcuts://run).");
    expect(drawn()).toHaveLength(3);
    for (const word of drawn()) expect(tap(word)).toContain("click");
    expect(opened).toEqual([]);
  });

  it("opens nothing while somebody writes", () => {
    page("She said: [she](https://a.b/c)");
    view.dispatch({ effects: setResting.of(false), selection: { anchor: view.state.doc.length } });
    const [word] = drawn();
    if (!word) throw new Error("there's no link");
    tap(word);
    expect(opened).toEqual([]);
  });

  it("opens nothing if it ends somewhere else", () => {
    page("[she](https://a.b/c) and [he](https://a.b/d)");
    const [she, he] = drawn();
    if (!she || !he) throw new Error("there are no links");
    tap(she, he);
    tap(she, view.contentDOM);
    expect(opened).toEqual([]);
    tap(he);
    expect(opened).toEqual(["https://a.b/d"]);
  });
});

describe("what a phone opens", () => {
  it.each(["https://a.b", "HTTP://a.b", "mailto:her@a.b"])("opens %s", (address) => {
    expect(leadsTo(address)).toBe(address);
  });
  it.each([
    "",
    "#here",
    "chapter.md",
    "../chapter.md",
    "/etc/passwd",
    "https:",
    "tel:123",
    "file:///etc/passwd",
    "javascript:alert(1)",
    "shortcuts://run",
    "a b@c.d",
  ])("leaves “%s” alone", (address) => {
    expect(leadsTo(address)).toBeNull();
  });
});
