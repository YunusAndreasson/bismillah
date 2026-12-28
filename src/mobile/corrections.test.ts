import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { afterEach, describe, expect, it, vi } from "vitest";
import { markdownDialect } from "../editor/dialect.ts";
import { corrections } from "./corrections.ts";

// jsdom lays nothing out, and CodeMirror asks where the caret is.
Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
Range.prototype.getBoundingClientRect = () => new DOMRect();

let view: EditorView;
afterEach(() => {
  view.destroy();
  vi.useRealTimers();
});

/** A page with the caret at `|`. */
function page(text: string): void {
  const caret = text.indexOf("|");
  view = new EditorView({
    parent: document.body,
    state: EditorState.create({
      doc: text.replace("|", ""),
      selection: { anchor: caret },
      extensions: [markdownDialect(), corrections],
    }),
  });
}

const shown = (): string => {
  const { doc, selection } = view.state;
  return `${doc.sliceString(0, selection.main.head)}|${doc.sliceString(selection.main.head)}`;
};

/** What the page says before it changes. */
const announce = (inputType: string, data: string | null): void => {
  view.contentDOM.dispatchEvent(new InputEvent("beforeinput", { inputType, data, bubbles: true }));
};

/** A change as CodeMirror reads it from the page: no more than what's different, with the caret
 * where the keyboard has put it. */
function change(from: number, to: number, text: string): void {
  const { head } = view.state.selection.main;
  const insert = () =>
    view.state.update({
      changes: { from, to, insert: text },
      selection: { anchor: head + text.length - (to - from) },
    });
  const { state } = view;
  const taken = state
    .facet(EditorView.inputHandler)
    .some((handler) => handler(view, from, to, text, insert));
  if (!taken) view.dispatch(insert());
}

/** As much as a key does: it puts something in at the caret, or in the place of the last letters. */
function key(inputType: string, text: string, over = 0): void {
  const { head } = view.state.selection.main;
  announce(inputType, text || null);
  change(head - over, head, text);
}

/** One word before the caret becomes another, as a phone's keyboard does it at a space. On a busy
 * phone the page is read only after the `next` keys. */
function correct(old: string, now: string, ...next: string[]): void {
  const { state } = view;
  const { head } = state.selection.main;
  const start = head - old.length;
  expect(state.sliceDoc(start, head)).toBe(old);
  for (const text of [now, ...next]) announce("insertText", text);
  now += next.join("");
  let same = 0;
  while (same < Math.min(old.length, now.length) && old[same] === now[same]) same++;
  let end = 0;
  while (
    end < Math.min(old.length, now.length) - same &&
    old[old.length - 1 - end] === now[now.length - 1 - end]
  )
    end++;
  change(start + same, head - end, now.slice(same, now.length - end));
}

/** The same as Gboard does it where the browser hands over every step. */
function correctInSteps(old: string, now: string): void {
  const { head } = view.state.selection.main;
  change(head - old.length, head, "");
  change(head - old.length, head - old.length, now);
}

describe.each([
  ["at once", correct],
  ["in two steps", correctInSteps],
])("A word that the keyboard corrects %s", (_how, by) => {
  it("is corrected as in any other app", () => {
    page("I saw teh|");
    by("teh", "the ");
    expect(shown()).toBe("I saw the |");
    page("كتبت الصبز|");
    by("الصبز", "الصبر ");
    expect(shown()).toBe("كتبت الصبر |");
  });

  it("gets the apostrophe that typing gives", () => {
    page("I dont|");
    by("dont", "don't ");
    expect(shown()).toBe("I don’t |");
    page("Yusufs|");
    by("Yusufs", "Yusuf's.");
    expect(shown()).toBe("Yusuf’s.|");
  });

  it("stays as it was with a vowel in it, and takes what follows", () => {
    page("قال الصَّبْرُ|");
    by("الصَّبْرُ", "الصبر ");
    expect(shown()).toBe("قال الصَّبْرُ |");
    page("بِسْمِ ٱللَّهِ|");
    by("ٱللَّهِ", "الله. ");
    expect(shown()).toBe("بِسْمِ ٱللَّهِ. |");
  });

  it("stays as it was with a letter of transliteration in it", () => {
    page("the ʿilm|");
    by("ilm", "film ");
    expect(shown()).toBe("the ʿilm |");
    page("al-Raḥmān|");
    by("Raḥmān", "Rahman, ");
    expect(shown()).toBe("al-Raḥmān, |");
    // As it is on the page of somebody who writes the marks apart.
    page("h\u0323adi\u0304th|");
    by("h\u0323adi\u0304th", "hadith ");
    expect(shown()).toBe("h\u0323adi\u0304th |");
  });

  it("stays as it was when the one before it is changed as well", () => {
    page("the ḥadī th|");
    by("ḥadī th", "had the ");
    expect(shown()).toBe("the ḥadī th |");
  });

  it("takes the full stop that two spaces make", () => {
    page("هذا كِتَابٌ |");
    by(" ", ". ");
    expect(shown()).toBe("هذا كِتَابٌ. |");
  });
});

describe("A word with marks that the keyboard corrects before its space comes", () => {
  it("keeps every one of them", () => {
    page("مُحمد|");
    correct("مُحمد", "محمد");
    expect(shown()).toBe("مُحمد|");
    page("الصَّبْرُ|");
    correct("الصَّبْرُ", "الصبر");
    expect(shown()).toBe("الصَّبْرُ|");
    page("ḥadth|");
    correct("ḥadth", "ḥadith");
    expect(shown()).toBe("ḥadth|");
  });

  it("keeps the last one, which says what the word does", () => {
    for (const inputType of ["insertReplacementText", "insertText"])
      for (const [now, last] of [
        ["كتاب", ""],
        ["كتابِ", "ِ"],
      ] as const) {
        page("هذا كتابُ|");
        const { head } = view.state.selection.main;
        announce(inputType, now);
        change(head - 1, head, last);
        expect(shown()).toBe("هذا كتابُ|");
      }
  });
});

describe("A word that's corrected on a busy phone", () => {
  it("is followed by what was typed next", () => {
    page("قال الصَّبْرُ|");
    correct("الصَّبْرُ", "الصبر", " ", "م");
    expect(shown()).toBe("قال الصَّبْرُ م|");
    page("al-ʿAl|");
    correct("ʿAl", "al", " ", "a");
    expect(shown()).toBe("al-ʿAl a|");
    page("I dont|");
    correct("dont", "don't", " ", "w");
    expect(shown()).toBe("I don’t w|");
    page("I saw teh|");
    correct("teh", "the", " ", "m");
    expect(shown()).toBe("I saw the m|");
  });

  it("isn't followed by a word that the keyboard made out of it", () => {
    page("فِيالبيت|");
    correct("فِيالبيت", "في البيت", " ", "ا");
    expect(shown()).toBe("فِيالبيت ا|");
  });

  it("takes the letters of a key that ended it", () => {
    page("don|");
    for (const text of ["don", "'", "t"]) announce("insertText", text);
    change(3, 3, "'t");
    expect(shown()).toBe("don’t|");
  });

  it("isn't mixed up with one that came before and changed nothing", () => {
    page("كِتَابٌ|");
    announce("insertText", "somewhere");
    correct("كِتَابٌ", "كتاب ");
    expect(shown()).toBe("كِتَابٌ |");
  });
});

describe("What a key does to a word with marks", () => {
  it("is done", () => {
    page("كِتَاب|");
    key("insertText", "ٌ");
    expect(shown()).toBe("كِتَابٌ|");
    key("deleteContentBackward", "", 1);
    expect(shown()).toBe("كِتَاب|");
    // Backspace takes a word when it's held.
    key("deleteWordBackward", "", "كِتَاب".length);
    expect(shown()).toBe("|");
  });

  it("is done to the last letter, by a keyboard that puts marks in order or an accent on it", () => {
    page("مُحَم|");
    key("insertCompositionText", "َ");
    key("insertCompositionText", "\u0651\u064e", 1);
    expect(shown()).toBe("مُحَم\u0651\u064e|");
    page("ḥa|");
    key("insertText", "ā", 1);
    expect(shown()).toBe("ḥā|");
    page("ḥˉ|");
    key("insertCompositionText", "ā", 1);
    expect(shown()).toBe("ḥā|");
  });

  it("is done where the caret is in the middle of it", () => {
    page("مُ|مد");
    key("insertText", "ح");
    expect(shown()).toBe("مُح|مد");
  });

  it("isn't taken for a correction when another word was deleted a while ago", () => {
    vi.useFakeTimers({ toFake: ["performance"] });
    page("كِتَابٌ|");
    key("deleteWordBackward", "", "كِتَابٌ".length);
    vi.advanceTimersByTime(400);
    key("insertText", "كتاب ");
    expect(shown()).toBe("كتاب |");
  });
});

describe("An apostrophe", () => {
  it("is curly in a word that comes whole", () => {
    page("I |");
    key("insertText", "don't ");
    expect(shown()).toBe("I don’t |");
  });

  it("is curly where a correction only adds it", () => {
    page("I dont|");
    correct("dont", "don't");
    expect(shown()).toBe("I don’t|");
  });

  it("stays as it is in what the keyboard pastes, in code and at the edge of a word", () => {
    page("|");
    key("insertText", "I don't know");
    expect(shown()).toBe("I don't know|");
    page("`dont|");
    correct("dont", "don't ");
    expect(shown()).toBe("`don't |");
    page("|");
    key("insertText", "'tis ");
    expect(shown()).toBe("'tis |");
  });

  it("is left to the typing aids when it comes from its key", () => {
    page("don|");
    key("insertText", "'");
    expect(shown()).toBe("don'|");
  });
});

it("What's chosen is replaced by anything", () => {
  page("كِتَابٌ|");
  view.dispatch({ selection: { anchor: 0, head: view.state.doc.length } });
  announce("insertText", "كتاب");
  change(0, view.state.doc.length, "كتاب");
  expect(shown()).toBe("كتاب|");
});
