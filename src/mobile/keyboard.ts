/** Something that brings the keyboard up has the focus. */
const typing = () => document.activeElement?.matches("input, [contenteditable='true']") ?? false;

/**
 * Tells the page which part of the screen the keyboard leaves free (mobile.css), and when the
 * keyboard has been put away.
 *
 * iOS lays its keyboard over the page and says so only through the visual viewport, which also
 * moves when WebKit scrolls to the caret. Android makes the window itself smaller
 * (MainActivity.kt), so there the free part is always the whole. Its back gesture puts the
 * keyboard away and leaves the page the focus, which `gone` is for.
 */
export function followKeyboard(viewport: VisualViewport, gone: () => void): () => void {
  const root = document.documentElement;
  let { width, height } = viewport;
  /** How high the screen is without a keyboard, while it's this wide. */
  let whole = height;

  const fit = (): void => {
    // A page that's zoomed in shows less of itself for another reason.
    if (viewport.scale !== 1) return;
    root.style.setProperty("--page-size", `${viewport.height}px`);
    root.style.setProperty("--page-start", `${viewport.offsetTop}px`);
    const covered = window.innerHeight - viewport.height - viewport.offsetTop;
    root.toggleAttribute("data-keyboard", covered > 1);

    const grew = viewport.height > height;
    height = viewport.height;
    if (viewport.width !== width) {
      // Turned while the keyboard is up, the phone doesn't say how high it is without it.
      width = viewport.width;
      whole = typing() ? Infinity : height;
    } else if (typing()) {
      if (grew && height >= whole) gone();
    } else {
      whole = whole === Infinity ? height : Math.max(whole, height);
    }
  };
  viewport.addEventListener("resize", fit);
  viewport.addEventListener("scroll", fit);
  fit();
  return () => {
    viewport.removeEventListener("resize", fit);
    viewport.removeEventListener("scroll", fit);
  };
}
