import type { EditorView } from "@codemirror/view";

/** What IJMES transliteration has and a phone's keyboard doesn't. The desktop types them as
 * sequences (typingAids.ts), which on a phone would take the keyboard's second page. */
export const LETTERS = ["ʿ", "ʾ", "ā", "ī", "ū", "ḥ", "ṣ", "ḍ", "ṭ", "ẓ"] as const;

/**
 * Puts one of them in at the caret. Right after its plain letter it takes that one's place, and
 * its case: a capital comes from the keyboard, as any other does, so H and then ḥ is Ḥ. No word of
 * Arabic has the two after each other.
 */
export function put(view: EditorView, letter: string): void {
  const { state } = view;
  const { empty, from, to } = state.selection.main;
  const plain = letter.normalize("NFD").charAt(0);
  const last = empty ? state.sliceDoc(Math.max(0, from - 1), from) : "";
  const replaces = plain !== letter && last.toLowerCase() === plain;
  const start = replaces ? from - 1 : from;
  const insert = replaces && last !== plain ? letter.toUpperCase() : letter;
  view.dispatch({
    changes: { from: start, to, insert },
    selection: { anchor: start + insert.length },
    scrollIntoView: true,
    userEvent: "input.type",
  });
}
