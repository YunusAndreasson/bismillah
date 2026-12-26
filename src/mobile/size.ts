/** What `-apple-system-body` measures until somebody chooses another size. */
const BODY = 17;
/** A page's text begins larger than the phone's own, so this brings both to the same largest. */
const MOST = 2.6;

export function setTextSize(scale: number): void {
  document.documentElement.style.setProperty("--phone-scale", String(Math.min(MOST, scale)));
}

/**
 * The size of type that the phone's owner has chosen for every app (mobile.css, `--phone-scale`).
 * Android enlarges a page by itself. On the iPhone only what's set in the phone's own style
 * follows, so one letter in it is measured, out of sight.
 */
export function followTextSize(changed: () => void): () => void {
  if (!CSS.supports("font", "-apple-system-body")) return () => undefined;
  const letter = document.createElement("span");
  letter.className = "visually-hidden";
  letter.setAttribute("aria-hidden", "true");
  letter.style.font = "-apple-system-body";
  // Its box has to grow with it, for the observer.
  letter.style.blockSize = "1em";
  document.body.append(letter);
  const measure = (): void => {
    setTextSize(parseFloat(getComputedStyle(letter).fontSize) / BODY);
    changed();
  };
  const watch = new ResizeObserver(measure);
  watch.observe(letter);
  measure();
  return () => {
    watch.disconnect();
    letter.remove();
  };
}
