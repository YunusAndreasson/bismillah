import { listen } from "@tauri-apps/api/event";

/** After this long a third of the way is left, in milliseconds. */
const PACE = 70;

/** Until it's stopped, a tap on the iPhone's clock does this. Rust hears it (phone.rs). */
export function onClock(act: () => void): () => void {
  const listening = listen("clock", act);
  return () => void listening.then((stop) => stop());
}

/**
 * What that tap does in every other app. However far it is, the page glides only the last screen
 * of the way. The browser's own gliding doesn't get there in a long text: the editor measures a
 * line when it comes near, and as it puts the page right for one that's taller than it thought,
 * that gliding stops. So here each step begins where the page is by then.
 */
export function toTop(scroller: HTMLElement): void {
  scroller.scrollTop = Math.min(scroller.scrollTop, scroller.clientHeight);
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const glide = new AbortController();
  const { signal } = glide;
  // Whoever touches the page has it.
  for (const type of ["pointerdown", "wheel"])
    scroller.addEventListener(type, () => glide.abort(), { passive: true, signal });
  let before = performance.now();
  const step = (now: number): void => {
    if (signal.aborted) return;
    scroller.scrollTop = still ? 0 : scroller.scrollTop * Math.exp((before - now) / PACE) - 1;
    before = now;
    if (scroller.scrollTop > 0) requestAnimationFrame(step);
    else glide.abort();
  };
  step(before);
}
