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
    private readonly request = {
      read: () => this.measure(),
      write: (caret: Caret | null) => this.draw(caret),
    };

    constructor(view: EditorView) {
      this.view = view;
      view.requestMeasure(this.request);
    }

    update({ docChanged, selectionSet, geometryChanged, view }: ViewUpdate): void {
      if (docChanged || selectionSet || geometryChanged) view.requestMeasure(this.request);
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
      const { caret, view } = this;
      const { scrollDOM } = view;
      if (!caret || y !== "start" || margin !== typewriterMargin(scrollDOM.clientHeight))
        return false;
      const move = view.documentTop + caret.top - scrollDOM.getBoundingClientRect().top - margin;
      // Less than a pixel is rounding.
      if (Math.abs(move) >= 1) scrollDOM.scrollTop += move;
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
