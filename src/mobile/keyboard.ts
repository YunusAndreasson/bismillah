import { on } from "svelte/events";

/** What a writer reaches for while the keyboard is up. A press there would take it away before it's
 * a tap, and so would one that misses a button, or finds one that can't be used just now. */
export const leaveKeyboard = (part: HTMLElement): (() => void) =>
  on(part, "mousedown", (event) => event.preventDefault());

/** Something that brings the keyboard up has the focus. */
const typing = () => document.activeElement?.matches("input, [contenteditable='true']") ?? false;

/**
 * How long a keyboard has to be away before it counts as put away. A writer who switches to
 * another keyboard app sees the page whole for a moment before the keyboard is there.
 */
export const AWAY = 1000;

/** The same when the writer comes back from another app. The phone brings the keyboard back by
 * itself then, and a slow one is busy with other things first. */
export const BACK = 3000;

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
  /** When the app last came back into sight. */
  let seen = -Infinity;
  const look = (): void => void (seen = performance.now());
  let away: ReturnType<typeof setTimeout> | undefined;
  const wait = (): void => {
    const isBack = performance.now() - seen < BACK;
    away = setTimeout(
      () => {
        // Whoever has chosen some text may have put the keyboard away to see more of it.
        if (document.getSelection()?.isCollapsed === false) wait();
        else gone();
      },
      isBack ? BACK : AWAY,
    );
  };

  const fit = (): void => {
    // A page that's zoomed in shows less of itself for another reason.
    if (viewport.scale !== 1) return;
    root.style.setProperty("--page-size", `${viewport.height}px`);
    root.style.setProperty("--page-start", `${viewport.offsetTop}px`);
    const covered = window.innerHeight - viewport.height - viewport.offsetTop;
    root.toggleAttribute("data-keyboard", covered > 1);

    const grew = viewport.height > height;
    if (viewport.height !== height) clearTimeout(away);
    height = viewport.height;
    if (viewport.width !== width) {
      // Turned while the keyboard is up, the phone doesn't say how high it is without it.
      width = viewport.width;
      whole = typing() ? Infinity : height;
    } else if (typing()) {
      if (grew && height >= whole) wait();
    } else {
      whole = whole === Infinity ? height : Math.max(whole, height);
    }
  };
  viewport.addEventListener("resize", fit);
  viewport.addEventListener("scroll", fit);
  document.addEventListener("visibilitychange", look);
  fit();
  return () => {
    clearTimeout(away);
    viewport.removeEventListener("resize", fit);
    viewport.removeEventListener("scroll", fit);
    document.removeEventListener("visibilitychange", look);
  };
}
