import { syntaxTree } from "@codemirror/language";
import { Prec, type EditorState, type Extension } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import type { SyntaxNode } from "@lezer/common";
import { linkAddress } from "../editor/previewBlocks.ts";
import { tablePosAt } from "../editor/previewTables.ts";
import { isResting } from "../editor/rest.ts";

/** Where a link leads, without the marks that Markdown needs around an address or in it. */
export function addressOf(state: EditorState, link: SyntaxNode): string | null {
  const typed = link.name === "URL" ? state.sliceDoc(link.from, link.to) : linkAddress(state, link);
  return typed?.replace(/^<|>$/gu, "").replace(/\\(?=[!-/:-@[-`{-~])/gu, "") ?? null;
}

/** What the phone opens of that: a page, or a letter to somebody. A place in the text or a file
 * beside it is neither, and starting any other app isn't for a text to do. */
export function leadsTo(address: string): string | null {
  if (/^(?:https?|mailto):./iu.test(address)) return address;
  if (/^www\../iu.test(address)) return `https://${address}`;
  return /^[^\s@:/]+@[^\s@:/]+$/u.test(address) ? `mailto:${address}` : null;
}

/** The address behind a link that's drawn as its words, under a finger. */
function under(view: EditorView, { target, clientX, clientY }: MouseEvent): string | null {
  const words = target instanceof Element ? target.closest(".cm-md-link") : null;
  if (!words) return null;
  const cell = tablePosAt(view, clientX, clientY);
  const at = cell?.pos ?? view.posAtDOM(words);
  let link: SyntaxNode | null = null;
  let node: SyntaxNode | null = syntaxTree(view.state).resolveInner(at, cell?.assoc ?? 1);
  // An address can be the words of a link that leads elsewhere, so the outermost counts.
  for (; node; node = node.parent) if (/^(?:Link|Autolink|URL)$/u.test(node.name)) link = node;
  const address = link && addressOf(view.state, link);
  return address && leadsTo(address);
}

/**
 * With the pen down a tap on a link opens it, as it does everywhere on a phone (ADR-0033). While
 * somebody writes, a tap there puts the caret in its words, as in any others.
 */
export function links(open: (address: string) => void): Extension {
  let pressed: string | null = null;
  return Prec.high(
    EditorView.domEventHandlers({
      // Nothing else may hear of it: the press would bring the keyboard, and the release the caret.
      mousedown(event, view) {
        pressed = event.button === 0 && isResting(view.state) ? under(view, event) : null;
        return pressed !== null;
      },
      mouseup: () => pressed !== null,
      click(event, view) {
        const address = pressed;
        pressed = null;
        // Whoever lets go somewhere else has changed their mind.
        if (address !== null && under(view, event) === address) open(address);
        return address !== null;
      },
    }),
  );
}
