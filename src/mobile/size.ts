/** The text that follows the size, and what it measures until somebody chooses another. */
const BODY = CSS.supports("font", "-apple-system-body")
  ? { font: "-apple-system-body", size: 17 }
  : { font: "medium sans-serif", size: 16 };
/** A page's text begins larger than the phone's own, so this brings both to the same largest. */
const MOST = 2.6;

export function setTextSize(scale: number): void {
  document.documentElement.style.setProperty("--phone-scale", String(Math.min(MOST, scale)));
}

/**
 * The size of type that the phone's owner has chosen for every app (mobile.css, `--phone-scale`).
 * On the iPhone only what's set in the phone's own style follows, and on Android what a page begins
 * with (MainActivity.kt). So one letter in that is measured, out of sight.
 */
export function followTextSize(changed: () => void): () => void {
  const letter = document.createElement("span");
  letter.className = "visually-hidden";
  // Nobody reads it, and where nothing can be written “Select all” would end in it, which closes
  // Android's menu.
  letter.inert = true;
  letter.style.font = BODY.font;
  // On the page it would be more than the screen holds, and the whole app could be scrolled.
  letter.style.position = "fixed";
  // Its box has to grow with it, for the observer.
  letter.style.blockSize = "1em";
  document.body.append(letter);
  const measure = (): void => {
    setTextSize(parseFloat(getComputedStyle(letter).fontSize) / BODY.size);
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
