/** How far a sheet is pulled down before letting go puts it away, in CSS pixels. */
export const FAR = 72;

/** Less than the phone takes to be sure that a finger scrolls. */
const SURE = 4;

/**
 * A sheet follows a finger that pulls it down, and is put away once it's far enough, as anywhere
 * else on the phone. A list in it is scrolled back to its top first.
 */
export function pullAway(sheet: HTMLElement, away: () => void): () => void {
  /** Where the finger came down, for as long as it may be pulling. */
  let from: number | null = null;
  let pulled = 0;

  const start = ({ touches }: TouchEvent): void => {
    const top = sheet.querySelector(".list")?.scrollTop ?? 0;
    from = touches.length === 1 && top <= 0 ? (touches[0]?.clientY ?? null) : null;
  };
  const move = (event: TouchEvent): void => {
    if (from === null) return;
    const down = (event.touches[0]?.clientY ?? from) - from;
    if (pulled === 0 && Math.abs(down) < SURE) return;
    if (pulled === 0 && (down < 0 || !event.cancelable)) {
      from = null;
      return;
    }
    // Neither the list nor the page under it moves as well.
    event.preventDefault();
    pulled = Math.max(1, down);
    sheet.style.transform = `translateY(${pulled}px)`;
  };
  const end = (event: Event): void => {
    const far = pulled > FAR && event.type === "touchend";
    // It isn't a tap on what the finger was on.
    if (pulled > 0) event.preventDefault();
    sheet.style.transform = "";
    from = null;
    pulled = 0;
    if (far) away();
  };

  sheet.addEventListener("touchstart", start, { passive: true });
  sheet.addEventListener("touchmove", move, { passive: false });
  sheet.addEventListener("touchend", end);
  sheet.addEventListener("touchcancel", end);
  return () => {
    sheet.removeEventListener("touchstart", start);
    sheet.removeEventListener("touchmove", move);
    sheet.removeEventListener("touchend", end);
    sheet.removeEventListener("touchcancel", end);
  };
}
