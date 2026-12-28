import { EditorSelection, type Extension } from "@codemirror/state";
import { ViewPlugin, type EditorView } from "@codemirror/view";
import { tablePosAt } from "../editor/previewTables.ts";
import { stillWhileChoosing } from "../editor/rest.ts";

/** Longer than Android takes to act on its menu, and too short for anybody to type in. */
export const MENU = 100;

/** Where in its source a finger is on a drawn table. It holds none of it, so only it can say. */
function inTable(view: EditorView, event: MouseEvent): EditorSelection | null {
  const cell = tablePosAt(view, event.clientX, event.clientY);
  return cell && EditorSelection.create([EditorSelection.cursor(cell.pos, cell.assoc)]);
}

/** Where the browser has put the caret. */
function onPage(view: EditorView): EditorSelection | null {
  const at = document.getSelection();
  if (!at?.anchorNode || !at.focusNode || !view.contentDOM.contains(at.focusNode)) return null;
  return EditorSelection.single(
    view.posAtDOM(at.anchorNode, at.anchorOffset),
    view.posAtDOM(at.focusNode, at.focusOffset),
  );
}

/** Below the text there's only its end to write on at, as on the desktop. The browser takes the
 * place in the last line that's above the finger. */
function toTheEnd(view: EditorView, event: MouseEvent): void {
  const end = view.state.doc.length;
  if (event.clientY <= view.documentTop + view.lineBlockAt(end).bottom) return;
  const { node, offset } = view.domAtPos(end);
  document.getSelection()?.collapse(node, offset);
}

/** A finger that comes and goes. The mouse's two come once more after a tap, when the finger has
 * lifted, and the browser puts the caret down between them. */
const PRESSES = ["pointerdown", "pointerup", "pointercancel", "mousedown", "mouseup"];

class Finger {
  /** Whether it's a finger, and whether it's on the screen now. */
  touch = false;
  down = false;

  constructor(readonly view: EditorView) {
    // CodeMirror passes on nothing from what it has drawn itself, as the Basmallah.
    for (const type of PRESSES) document.addEventListener(type, this.press, true);
    document.addEventListener("selectstart", this.all);
  }

  readonly press = (event: Event): void => {
    this.down = event.type.endsWith("down");
    if (event.type === "pointerdown") this.touch = (event as PointerEvent).pointerType !== "mouse";
  };

  /**
   * “Select all” in the menu begins without a finger, at the page or, where that can't be written
   * in, at the whole window. The browser takes everything between the first and the last thing
   * that can be chosen, which leaves out a drawn table at either end, and in a long text what's
   * out of view.
   */
  readonly all = ({ target }: Event): void => {
    const { view, down } = this;
    if (down || (target !== view.contentDOM && target !== document.body)) return;
    // It may also be asked for in a sheet over the page.
    if (!view.contentDOM.contains(document.getSelection()?.anchorNode ?? null)) return;
    setTimeout(() => {
      const { empty, from, to } = view.state.selection.main;
      const { length } = view.state.doc;
      // Never where the browser chose nothing: the next letter would take the whole text's place.
      if (!empty && (from > 0 || to < length))
        view.dispatch({ selection: { anchor: 0, head: length }, userEvent: "select" });
    }, MENU);
  };

  destroy(): void {
    for (const type of PRESSES) document.removeEventListener(type, this.press, true);
    document.removeEventListener("selectstart", this.all);
  }
}

const finger = ViewPlugin.fromClass(Finger, {
  eventHandlers: {
    /**
     * CodeMirror leaves a finger's tap to the browser, which puts the caret down at once and
     * says so a moment later. In between, the release shows the tapped block's Markdown
     * (livePreview.ts), and drawing that would put the caret back where it was before. So the
     * tap is read first.
     */
    mouseup(event, view) {
      if (!this.touch || event.button !== 0) return;
      toTheEnd(view, event);
      const selection = inTable(view, event) ?? onPage(view);
      if (selection && !selection.eq(view.state.selection))
        view.dispatch({ selection, userEvent: "select.pointer" });
    },
    /** A long press chooses a word. In a drawn table there's none to choose (mobile.css), so
     * there it does what a tap does. */
    contextmenu(event, view) {
      const selection = this.touch && this.down ? inTable(view, event) : null;
      if (selection) view.dispatch({ selection, userEvent: "select.pointer" });
    },
  },
});

/**
 * As Android closes its menu, Chrome moves the caret to the end of what was chosen. In WebViews
 * from 126 on it counts that place in the keyboard's copy of the text (the EditContext) and then
 * looks for it on the page, which has more in it, as the Basmallah, or less, as where Markdown is
 * hidden or a long text goes on out of view. So the caret came out somewhere else, and in the
 * Basmallah it took the keyboard away as well. While the menu closes, the page therefore stands
 * without the keyboard's copy, and Chrome counts on the page alone.
 */
const menuCloses = ViewPlugin.define((view) => {
  const page = view.contentDOM as HTMLElement & { editContext?: object | null };
  let aside: object | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const back = (): void => {
    page.editContext = aside;
    aside = null;
  };
  const act = (): void => {
    aside ??= page.editContext ?? null;
    if (!aside) return;
    page.editContext = null;
    clearTimeout(timer);
    // The wait begins once the page has dealt with what may be a long paste.
    timer = setTimeout(() => (timer = setTimeout(back, MENU)));
  };
  const actions = ["copy", "cut", "paste"];
  // CodeMirror listens on the same element, and what captures comes first.
  for (const action of actions) page.addEventListener(action, act, true);
  return {
    destroy() {
      clearTimeout(timer);
      for (const action of actions) page.removeEventListener(action, act, true);
    },
  };
});

/** What a finger needs of the editor, and the menu that Android and iOS show over a word. */
export const phoneTouch: Extension = [finger, menuCloses, stillWhileChoosing.of(true)];
