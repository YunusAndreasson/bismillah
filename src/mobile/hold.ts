/** How long a finger rests on something before it holds it, as anywhere else on the phone. */
export const LONG = 500;
/** How far it may stray meanwhile, in CSS pixels. */
const STRAY = 10;

/**
 * Something that shows more when a finger holds it. `held` says whether there was anything to show,
 * and then lifting the finger isn't a tap as well.
 *
 * Android and a mouse ask for a menu by themselves, and so does the key that a keyboard has for it,
 * so whichever comes first counts.
 */
export function hold(target: HTMLElement, held: (on: Element) => boolean): () => void {
  let from: Touch | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** This finger has done what it came for. */
  let spent = false;

  const forget = (): void => {
    clearTimeout(timer);
    from = null;
  };
  const start = ({ touches }: TouchEvent): void => {
    forget();
    spent = false;
    const [touch] = touches;
    if (!touch || touches.length > 1) return;
    from = touch;
    timer = setTimeout(() => {
      forget();
      spent = held(touch.target as Element);
    }, LONG);
  };
  const move = (event: TouchEvent): void => {
    // Nothing follows this one any more, neither what pull.ts moves nor the list.
    if (spent) {
      event.stopImmediatePropagation();
      if (event.cancelable) event.preventDefault();
    }
    const [touch] = event.touches;
    if (!from || !touch) return;
    if (Math.hypot(touch.clientX - from.clientX, touch.clientY - from.clientY) > STRAY) forget();
  };
  const end = (event: TouchEvent): void => {
    forget();
    if (spent) event.preventDefault();
    spent = false;
  };
  const menu = (event: Event): void => {
    const finger = from !== null;
    forget();
    if (!spent && !held(event.target as Element)) return;
    spent ||= finger;
    event.preventDefault();
  };

  // Before anything else hears of the finger.
  target.addEventListener("touchstart", start, { capture: true, passive: true });
  target.addEventListener("touchmove", move, { capture: true, passive: false });
  target.addEventListener("touchend", end, { capture: true });
  target.addEventListener("touchcancel", end, { capture: true });
  target.addEventListener("contextmenu", menu);
  return () => {
    forget();
    target.removeEventListener("touchstart", start, { capture: true });
    target.removeEventListener("touchmove", move, { capture: true });
    target.removeEventListener("touchend", end, { capture: true });
    target.removeEventListener("touchcancel", end, { capture: true });
    target.removeEventListener("contextmenu", menu);
  };
}
