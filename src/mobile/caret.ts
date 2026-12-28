import type { Extension } from "@codemirror/state";
import { EditorView, ViewPlugin, type ViewUpdate } from "@codemirror/view";
import { typewriterMargin } from "../editor/typewriter.ts";

const near = (a: number, b: number): boolean => Math.abs(a - b) < 1;

/** From the top of the text and from where CodeMirror draws it, in pixels. */
interface Caret {
  top: number;
  shift: number;
  height: number;
}

/** Places for the caret, from the top of what's in view: where typewriter scrolling has it, and the
 * highest and the lowest at which its whole row can be read. */
export interface Room {
  usual: number;
  first: number;
  last: number;
}

/**
 * Where typewriter scrolling holds the caret, which stood at `before` and would be at `now` if the
 * page stayed (ADR-0033). The line that was tapped stays under the finger that tapped it: on a page
 * this small the usual place can be half of it away, and whoever mends a word would lose it with the
 * first letter. From over the usual place new lines go down to that. From there on, or from wherever
 * lower it was tapped, the paper moves and the line doesn't.
 */
export function heldAt(before: number | null, now: number, { usual, first, last }: Room): number {
  if (before === null) return usual;
  const held = now <= before ? before : Math.min(now, Math.max(usual, before));
  return Math.max(first, Math.min(held, last));
}

/**
 * The caret is as tall as the letters of its line, wherever it stands there. Amiri reaches far
 * over and under its own letters, so a caret after a word of Arabic would be nearly twice as tall
 * as after the space that follows. Typewriter scrolling goes by its top, so the whole page went
 * up and down with every space as well.
 */
export const evenCaret: Extension = ViewPlugin.fromClass(
  class {
    private readonly view: EditorView;
    private readonly canvas = document.createElement("canvas").getContext("2d");
    private caret: Caret | null = null;
    /** Where it stood before what's about to be scrolled for, unless that was out of sight. */
    private before: number | null | undefined;
    /** Where it's held. The page scrolls in whole pixels, and what that leaves over would add up. */
    private held = -Infinity;
    private readonly request = {
      read: () => this.measure(),
      write: (caret: Caret | null) => this.draw(caret),
    };

    constructor(view: EditorView) {
      this.view = view;
      view.requestMeasure(this.request);
    }

    update({ docChanged, selectionSet, geometryChanged, transactions, view }: ViewUpdate): void {
      // Several changes can come before the page is drawn again, and then the first one counts.
      if (this.before === undefined && transactions.some((tr) => tr.scrollIntoView))
        this.before = this.inSight();
      if (docChanged || selectionSet || geometryChanged) view.requestMeasure(this.request);
    }

    /** Where it was last drawn, from the top of what's in view now. */
    private place({ top }: Caret): number {
      const { documentTop, scrollDOM } = this.view;
      return documentTop + top - scrollDOM.getBoundingClientRect().top;
    }

    private inSight(): number | null {
      const { caret, held, view } = this;
      if (!caret) return null;
      const at = this.place(caret);
      if (at + caret.height <= 0 || at >= view.scrollDOM.clientHeight) return null;
      return near(at, held) ? held : at;
    }

    /** How far the font there reaches over the baseline and under it. */
    private reach(element: Element): { over: number; under: number } | null {
      if (!this.canvas) return null;
      const { fontStyle, fontWeight, fontSize, fontFamily } = getComputedStyle(element);
      this.canvas.font = `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;
      const { fontBoundingBoxAscent, fontBoundingBoxDescent } = this.canvas.measureText("x");
      return { over: fontBoundingBoxAscent, under: fontBoundingBoxDescent };
    }

    private measure(): Caret | null {
      const { view } = this;
      const { head, assoc } = view.state.selection.main;
      const box = view.coordsAtPos(head, assoc < 0 ? -1 : 1);
      const { node } = view.domAtPos(view.state.doc.lineAt(head).from);
      const line = (node instanceof Element ? node : node.parentElement)?.closest(".cm-line");
      if (!box || !line) return null;
      // The words that it stands beside may be in a font of their own.
      const words = [...line.querySelectorAll("*")].findLast((run) =>
        [...run.getClientRects()].some(
          ({ top, bottom, left, right }) =>
            near(top, box.top) &&
            near(bottom, box.bottom) &&
            left - 1 < box.left &&
            box.left < right + 1,
        ),
      );
      const own = this.reach(line);
      const font = words ? this.reach(words) : own;
      if (!own || !font) return null;
      const baseline = box.top + ((box.bottom - box.top) * font.over) / (font.over + font.under);
      const top = baseline - own.over;
      return { top: top - view.documentTop, shift: top - box.top, height: own.over + own.under };
    }

    /** CodeMirror draws it, and mobile.css puts it right. */
    private draw(caret: Caret | null): void {
      this.caret = caret;
      if (!caret) return;
      const { style } = this.view.scrollDOM;
      style.setProperty("--caret-shift", `${String(caret.shift)}px`);
      style.setProperty("--caret-height", `${String(caret.height)}px`);
    }

    /** Whether typewriter scrolling has been done here. */
    follow(y: string, margin: number): boolean {
      const { before = null, caret, view } = this;
      this.before = undefined;
      const { scrollDOM } = view;
      if (!caret || y !== "start" || margin !== typewriterMargin(scrollDOM.clientHeight))
        return false;
      const now = this.place(caret);
      const row = view.defaultLineHeight;
      this.held = heldAt(before, now, {
        usual: margin,
        first: row / 2,
        last: scrollDOM.clientHeight - (row + caret.height) / 2,
      });
      // Less than a pixel is rounding.
      if (!near(now, this.held)) scrollDOM.scrollTop += Math.round(now - this.held);
      return true;
    }
  },
  {
    provide: (plugin) =>
      EditorView.scrollHandler.of(
        (view, _range, { y, yMargin }) => view.plugin(plugin)?.follow(y, yMargin) ?? false,
      ),
  },
);

/**
 * The keyboard covers half of the page, and often the line that was tapped to bring it up. That line
 * then goes no further than it has to, so that it's still near where one looks. But whoever writes on
 * at the end gets the room for it that typewriter scrolling leaves under a line.
 */
export const caretAboveKeyboard = (typewriter: () => boolean): Extension =>
  ViewPlugin.define((view) => {
    const { scrollDOM } = view;
    let height = scrollDOM.clientHeight;
    const resize = new ResizeObserver(() => {
      const before = height;
      height = scrollDOM.clientHeight;
      if (height >= before || !view.hasFocus) return;
      const { main } = view.state.selection;
      const row = view.defaultLineHeight;
      const caret = view.coordsAtPos(main.head);
      const covered = !caret || caret.bottom + row > scrollDOM.getBoundingClientRect().bottom;
      // A row of keys that's added to the keyboard takes less than this.
      const arrives = height < 0.75 * before;
      const writesOn = main.head === view.state.doc.length;
      view.dispatch({
        effects: EditorView.scrollIntoView(
          main,
          covered && arrives && writesOn && typewriter()
            ? { y: "start", yMargin: typewriterMargin(height) }
            : { y: "nearest", yMargin: row },
        ),
      });
    });
    resize.observe(scrollDOM);
    return { destroy: () => resize.disconnect() };
  });
