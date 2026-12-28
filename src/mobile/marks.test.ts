import { defaultKeymap, history, historyKeymap, undo } from "@codemirror/commands";
import { ensureSyntaxTree } from "@codemirror/language";
import { EditorSelection, EditorState, type SelectionRange } from "@codemirror/state";
import { EditorView, keymap, runScopeHandlers } from "@codemirror/view";
import { afterEach, describe, expect, it } from "vitest";
import { markdownDialect } from "../editor/dialect.ts";
import { gapCloses, paragraphs } from "../editor/paragraphs.ts";
import { rest, setResting } from "../editor/rest.ts";
import { finish, formatsAt, marks, press, type Format } from "./marks.ts";

// jsdom measures nothing.
Range.prototype.getClientRects = () => [] as unknown as DOMRectList;

let view: EditorView;
afterEach(() => view.destroy());

/** A page with the selection between two `|`, or the caret at one. */
function page(marked = "|"): void {
  const start = marked.indexOf("|");
  const end = marked.indexOf("|", start + 1);
  open(
    marked.replaceAll("|", ""),
    end < 0 ? EditorSelection.cursor(start) : EditorSelection.range(start, end - 1),
  );
}

function open(doc: string, selection: SelectionRange): void {
  view = new EditorView({
    state: EditorState.create({
      doc,
      selection,
      extensions: [
        markdownDialect(),
        history(),
        paragraphs(),
        gapCloses.of(true),
        rest(),
        marks,
        keymap.of([...defaultKeymap, ...historyKeymap]),
      ],
    }),
  });
  ensureSyntaxTree(view.state, view.state.doc.length, 5000);
  view.dispatch({});
}

/** Marks are written once what ended the words is through. */
const written = (): Promise<void> => new Promise((done) => setTimeout(done));

async function type(keys: string): Promise<void> {
  for (const key of keys) {
    const name = { "⏎": "Enter", "⌫": "Backspace" }[key];
    if (name) runScopeHandlers(view, new KeyboardEvent("keydown", { key: name }), "editor");
    else view.dispatch(view.state.replaceSelection(key), { userEvent: "input.type" });
    await written();
  }
}

async function choose(from: number, to = from): Promise<void> {
  view.dispatch({ selection: { anchor: from, head: to }, userEvent: "select.pointer" });
  await written();
}

const text = (): string => view.state.doc.toString();
/** The text with the selection in it. */
function shown(): string {
  const { from, to } = view.state.selection.main;
  const doc = text();
  const chosen = from === to ? "|" : `|${doc.slice(from, to)}|`;
  return `${doc.slice(0, from)}${chosen}${doc.slice(to)}`;
}
const lit = (): string[] =>
  Object.entries(formatsAt(view.state)).flatMap(([format, is]) => (is ? [format] : []));
/** What's drawn in a style. */
const drawn = (style: "strong" | "em"): string =>
  [...view.contentDOM.querySelectorAll(`.cm-${style}`)].map((span) => span.textContent).join("");

describe("bold from the row over the keyboard", () => {
  it("is on for what's typed next, and writes nothing until it's off", async () => {
    page();
    await type("This is ");
    press(view, "bold");
    expect(lit()).toEqual(["bold"]);
    expect(text()).toBe("This is ");
    await type("very important");
    expect([text(), drawn("strong")]).toEqual(["This is very important", "very important"]);
    press(view, "bold");
    expect(shown()).toBe("This is **very important**|");
    expect(lit()).toEqual([]);
    await type(" to me.");
    expect(shown()).toBe("This is **very important** to me.|");
  });

  it("leaves the spaces around the words outside the marks", async () => {
    page();
    await type("This");
    press(view, "bold");
    await type(" is ");
    press(view, "bold");
    await type("it");
    expect(shown()).toBe("This **is** it|");
  });

  it("ends with the line, and never makes a rule or an empty pair", async () => {
    page();
    press(view, "bold");
    await type("Flour⏎Butter");
    expect(shown()).toBe("**Flour**\n\nButter|");
    page();
    press(view, "bold");
    press(view, "bold");
    expect(text()).toBe("");
    press(view, "bold");
    await type("  ⏎");
    expect(text()).not.toContain("*");
  });

  it("goes on in the next item of a list without it", async () => {
    page();
    press(view, "bullet");
    press(view, "bold");
    await type("Flour⏎Butter");
    expect(shown()).toBe("- **Flour**\n- Butter|");
  });

  it("ends as the caret leaves the words, wherever that goes", async () => {
    page("One |\n\nTwo");
    press(view, "bold");
    await type("more");
    await choose(2);
    expect(shown()).toBe("On|e **more**\n\nTwo");
    await choose(text().length);
    expect(shown()).toBe("One **more**\n\nTwo|");
  });

  it("ends with the pen, which stays down", async () => {
    page();
    press(view, "bold");
    await type("words");
    view.dispatch({ effects: setResting.of(true) });
    await written();
    expect(text()).toBe("**words**");
    expect(view.dom.classList.contains("cm-resting")).toBe(true);
  });

  it("ends at once for an app that goes out of sight", async () => {
    page();
    press(view, "bold");
    await type("words ");
    finish(view);
    expect(text()).toBe("**words** ");
    finish(view);
    expect(text()).toBe("**words** ");
  });

  it("doesn't take in what's pasted", async () => {
    page();
    press(view, "bold");
    await type("mine");
    view.dispatch(view.state.replaceSelection(" theirs"), { userEvent: "input.paste" });
    await written();
    expect(shown()).toBe("**mine** theirs|");
  });

  it("lets a keyboard correct the words in it, and the one before it", async () => {
    page();
    await type("teh");
    press(view, "bold");
    // It does so with the space.
    view.dispatch({
      changes: { from: 1, to: 3, insert: "he " },
      selection: { anchor: 4 },
      userEvent: "input.type",
    });
    expect(lit()).toEqual(["bold"]);
    await type("wrod");
    view.dispatch({
      changes: { from: 5, to: 8, insert: "ord " },
      selection: { anchor: 9 },
      userEvent: "input.type",
    });
    press(view, "bold");
    expect(shown()).toBe("the **word** |");
  });

  it("is off again once one has gone back beyond where it began", async () => {
    page("One |");
    press(view, "bold");
    await type("a⌫");
    expect(lit()).toEqual(["bold"]);
    await type("⌫");
    expect(lit()).toEqual([]);
    expect(text()).toBe("One");
  });

  it("undoes the marks before the words", async () => {
    page();
    press(view, "bold");
    await type("words");
    press(view, "bold");
    undo(view);
    expect(text()).toBe("words");
    undo(view);
    expect(text()).toBe("");
  });

  it("goes on from the words before it, where two pairs would run together", async () => {
    page("An **import**|");
    press(view, "bold");
    expect(shown()).toBe("An import|");
    expect(drawn("strong")).toBe("import");
    await type("ant one");
    press(view, "bold");
    expect(shown()).toBe("An **important one**|");
  });

  it("steps past the marks of the words that the caret is at the end of", () => {
    page("An **important|** one");
    expect(lit()).toEqual(["bold"]);
    press(view, "bold");
    expect(shown()).toBe("An **important**| one");
    expect(lit()).toEqual([]);
  });

  it("is for the whole word that the caret is in, on and off", () => {
    page("An impor|tant one");
    press(view, "bold");
    expect(shown()).toBe("An **impor|tant** one");
    press(view, "bold");
    expect(shown()).toBe("An impor|tant one");
  });

  it("is for all that's chosen", () => {
    page("An |important one|");
    press(view, "bold");
    expect(shown()).toBe("An **|important one|**");
    expect(lit()).toEqual(["bold"]);
    press(view, "bold");
    expect(shown()).toBe("An |important one|");
  });

  it("waits with the marks while something is chosen, and is lit for that", async () => {
    page();
    press(view, "bold");
    await type("two words");
    await choose(4, 9);
    expect(text()).toBe("two words");
    expect(lit()).toEqual(["bold"]);
    // Typed over, it's still bold.
    await type("days");
    expect([shown(), drawn("strong")]).toEqual(["two days|", "two days"]);
    press(view, "bold");
    expect(text()).toBe("**two days**");
  });

  it("comes off words whose marks were still to come", async () => {
    page();
    press(view, "bold");
    await type("word");
    await choose(0, 4);
    press(view, "bold");
    expect(shown()).toBe("|word|");
    expect(lit()).toEqual([]);
  });
});

describe("marks that are there already", () => {
  it.each([
    // The words go on, and Markdown reads them again with the next letter.
    ["a space at their end", "a **two|** b", " ", "a **two |** b", "a **two**  b"],
    ["the last of the words", "a **two |buns|** b", "⌫", "a **two |** b", "a **two**  b"],
    ["all of the words", "a **|two|** b", "⌫", "a **|** b", "a  b"],
    ["letter by letter", "a **of|** b", "⌫⌫", "a **|** b", "a  b"],
    ["all of them and one more", "a **o|** b", "⌫⌫", "a | b", "a  b"],
  ])("stay with them after %s", async (_, before, keys, after, over) => {
    page(before);
    await type(keys);
    expect(shown()).toBe(after);
    await choose(0);
    expect(shown()).toBe(`|${over}`);
  });

  it("take in what's typed next, as before", async () => {
    page("a **two |buns|** b");
    await type("⌫");
    expect([lit(), drawn("strong")]).toEqual([["bold"], "**two **"]);
    await type("loaves");
    expect(shown()).toBe("a **two loaves|** b");
    await choose(0);
    expect(text()).toBe("a **two loaves** b");
  });

  it("part with a new line, so that each has its own", async () => {
    page("a **two| buns** b");
    await type("⏎");
    expect(shown()).toBe("a **two**\n\n| **buns** b");
    page("- **two |buns**");
    await type("⏎");
    expect(shown()).toBe("- **two**\n- **|buns**");
    page("a **two|**");
    await type("⏎");
    expect(shown()).toBe("a **two**\n\n|");
    page("# **_two_ |buns**");
    await type("⏎");
    expect(shown()).toBe("# **_two_** \n\n**|buns**");
    page("> a **|two** b");
    await type("⏎");
    expect(shown()).toBe("> a \n> **|two** b");
  });

  it("come together again with the lines", async () => {
    page("**two|buns**");
    await type("⏎");
    expect(shown()).toBe("**two**\n\n**|buns**");
    await type("⌫⌫");
    expect(shown()).toBe("**two|buns**");
    page("**two**| and |**buns**");
    await type("⌫");
    expect(shown()).toBe("**two|buns**");
    page("**_two|buns_**");
    await type("⏎");
    expect(shown()).toBe("**_two_**\n\n**_|buns_**");
    await type("⌫⌫");
    expect(shown()).toBe("**_two|buns_**");
  });

  it("stay with the words of theirs that aren't deleted", async () => {
    page("a **two |buns** of| b");
    await type("⌫");
    await choose(0);
    expect(shown()).toBe("|a **two**  b");
    page("a |b **two| buns** c");
    await type("⌫");
    await choose(0);
    expect(shown()).toBe("|a  **buns** c");
    page("a |b **two buns** c| d");
    await type("⌫");
    expect(shown()).toBe("a | d");
  });

  it("keep one within the other", async () => {
    page("a **_two buns|_** b");
    await type(" ");
    await choose(0);
    expect(text()).toBe("a **_two buns_**  b");
    page("a _**two |buns|**_ b");
    await type("⌫");
    await choose(0);
    expect(text()).toBe("a _**two**_  b");
    page("a **_one_ |two|** b");
    await type("⌫");
    await choose(0);
    expect(text()).toBe("a **_one_**  b");
  });

  it("are the writer's own to type and to delete", async () => {
    page("a **two**| b");
    await type("⌫");
    await choose(0);
    expect(text()).toBe("a **two* b");
    page("a **|two** b");
    await type("⌫");
    await choose(0);
    expect(text()).toBe("a *two** b");
    page("a |**|two** b");
    await type("⌫");
    await choose(0);
    expect(text()).toBe("a two** b");
    page("a **two|** b");
    await type("*");
    await choose(0);
    expect(text()).toBe("a **two*** b");
    page("a **two*|* b");
    await type("x");
    await choose(0);
    expect(text()).toBe("a **two*x* b");
  });

  it("go on as they were typed, wherever they can be read", async () => {
    page("a *two |buns|* b");
    await type("⌫");
    await choose(0);
    expect(text()).toBe("a *two*  b");
    // Between letters only a star is read.
    page("a _two_| b");
    await type("s");
    expect(shown()).toBe("a *two*s| b");
    // And here no mark at all, until there's a space.
    page("a **two!**| b");
    await type("x");
    expect(shown()).toBe("a **two!**x| b");
  });

  it("are back with one undo", async () => {
    page("a **two |buns|** b");
    await type("⌫");
    undo(view);
    await written();
    expect(shown()).toBe("a **two |buns|** b");
    await choose(0);
    expect(text()).toBe("a **two buns** b");
    page("a **two| buns** b");
    await type("⏎");
    undo(view);
    await written();
    expect(shown()).toBe("a **two| buns** b");
  });

  it("are for each line that becomes one of its own", async () => {
    page("> **two⏎> bu|ns**".replace("⏎", "\n"));
    press(view, "bullet");
    await written();
    expect(shown()).toBe("> **two**\n- **bu|ns**");
    undo(view);
    expect(shown()).toBe("> **two\n> bu|ns**");
  });

  it("don't stay behind alone", async () => {
    page("a|b **!|c** d");
    await type("⌫");
    expect(shown()).toBe("a|**c** d");
    page("a|b **!|c** d");
    await type("xy");
    expect(shown()).toBe("axy|**c** d");
    page("a **tw|o** b|c");
    await type("xy");
    await choose(0);
    expect(shown()).toBe("|a **twxy**c");
  });
});

describe("Backspace behind marks", () => {
  it("is for the letter before those that the row wrote", async () => {
    page();
    press(view, "bold");
    await type("two bunz");
    press(view, "bold");
    await type(" x⌫⌫⌫");
    expect(shown()).toBe("**two bun|**");
    expect(lit()).toEqual(["bold"]);
    await type("s");
    press(view, "bold");
    await type(" of");
    expect(shown()).toBe("**two buns** of|");
  });

  it("is for the mark that somebody types", async () => {
    page("a |");
    await type("**two**⌫");
    expect(shown()).toBe("a **two*|");
  });
});

describe("the phone's own Bold and Italic", () => {
  const ask = (inputType: string): boolean => {
    const event = new InputEvent("beforeinput", { inputType, bubbles: true, cancelable: true });
    view.contentDOM.dispatchEvent(event);
    return event.defaultPrevented;
  };

  it("do what the row does, and leave the page to the editor", () => {
    page("An |important| one");
    expect(ask("formatBold")).toBe(true);
    expect(shown()).toBe("An **|important|** one");
    expect(ask("formatItalic")).toBe(true);
    expect(text()).toMatch(/^An (?:\*\*_important_\*\*|_\*\*important\*\*_) one$/u);
  });

  it("aren't asked about anything else", () => {
    page("An |important| one");
    expect(ask("formatUnderline")).toBe(false);
    expect(shown()).toBe("An |important| one");
  });
});

describe("bold and italic together", () => {
  it("are both on for the same words", async () => {
    page();
    press(view, "bold");
    press(view, "italic");
    await type("both");
    expect([drawn("strong"), drawn("em")]).toEqual(["both", "both"]);
    await type("⏎");
    expect(text().trim()).toMatch(/^(?:\*\*_both_\*\*|_\*\*both\*\*_)$/u);
  });

  it("is one with words that have it already", async () => {
    page("a |**buns** b");
    press(view, "bold");
    await type("two-");
    press(view, "bold");
    expect(shown()).toBe("a **two-|buns** b");
    page("a |**buns** b");
    press(view, "bold");
    await type("two ");
    press(view, "bold");
    expect(shown()).toBe("a **two** |**buns** b");
  });

  it("begins at the end of a word that has the other", async () => {
    page("a _b|_ c");
    press(view, "bold");
    expect(shown()).toBe("a _b|_ c");
    await type("d");
    press(view, "bold");
    expect(shown()).toBe("a _b**d**|_ c");
  });

  it("lets italic come and go within bold", async () => {
    page();
    press(view, "bold");
    await type("a ");
    press(view, "italic");
    await type("b");
    press(view, "italic");
    expect(lit()).toEqual(["bold"]);
    await type(" c");
    press(view, "bold");
    expect(shown()).toBe("**a _b_ c**|");
  });

  it("closes what's within it, and goes on with that after it", async () => {
    page();
    press(view, "bold");
    await type("a ");
    press(view, "italic");
    await type("b");
    press(view, "bold");
    expect(lit()).toEqual(["italic"]);
    await type(" c");
    press(view, "italic");
    expect(shown()).toBe("**a _b_** _c_|");
  });

  it("steps out of written words in the same way", async () => {
    page("**a _b|_**");
    expect(lit()).toEqual(["bold", "italic"]);
    press(view, "bold");
    expect(shown()).toBe("**a _b_**|");
    expect(lit()).toEqual(["italic"]);
    await type(" c");
    press(view, "italic");
    expect(shown()).toBe("**a _b_** _c_|");
  });
});

describe("in Arabic", () => {
  it("never parts a letter from its vowel marks", async () => {
    page();
    await type("قال ");
    press(view, "bold");
    await type("بِسْمِ ٱللَّهِ");
    press(view, "bold");
    await type(" ثم");
    expect(shown()).toBe("قال **بِسْمِ ٱللَّهِ** ثم|");
  });
});

describe("titles, lists and quotes from the row", () => {
  it.each<[Format, string, string]>([
    ["h1", "Bre|ad", "# Bre|ad"],
    ["h1", "|", "# |"],
    ["h1", "# Bre|ad", "Bre|ad"],
    ["h2", "# Bre|ad", "## Bre|ad"],
    ["bullet", "Flour|", "- Flour|"],
    ["bullet", "- Flour|", "Flour|"],
    ["numbered", "- Flour|", "1. Flour|"],
    ["quote", "She said|", "> She said|"],
  ])("makes %s of a line, and pressed again it's text", (format, before, after) => {
    page(before);
    press(view, format);
    expect(shown()).toBe(after);
  });

  it("says what a line is", () => {
    page("## Bread|");
    expect(lit()).toEqual(["h2"]);
    page("1. Flour|");
    expect(lit()).toEqual(["numbered"]);
    page("### Less|");
    expect(lit()).toEqual([]);
  });

  it("keeps bold on, and out of the mark of the line", async () => {
    page();
    press(view, "bold");
    press(view, "h1");
    await type("Bread");
    press(view, "h1");
    press(view, "bullet");
    expect(lit()).toEqual(["bold", "bullet"]);
    press(view, "bold");
    expect(shown()).toBe("- **Bread**|");
  });
});

describe("where nothing can be formatted", () => {
  it.each(["```\ncode\n```", "| a | b |\n|---|---|\n| code | d |", "---\ncode: 1\n---\n"])(
    "says so in %j",
    (doc) => {
      open(doc, EditorSelection.cursor(doc.indexOf("code") + 4));
      expect(formatsAt(view.state)).toMatchObject({ h1: null, bold: null, italic: null });
      press(view, "bold");
      press(view, "h1");
      expect(text()).toBe(doc);
      expect(lit()).toEqual([]);
    },
  );
});
