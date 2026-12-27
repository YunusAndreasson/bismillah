/** Less than the phone takes to be sure that a finger scrolls. */
const SURE = 4;

export interface Pull {
  /** The way in which it can be pulled, as a sign on that axis. */
  along: "x" | "y";
  towards: 1 | -1;
  /** Nothing else moves under the finger meanwhile. The browser then waits for a word from us
   * before it scrolls anything there. */
  still: boolean;
  /** Whether a finger that comes down here may be about to pull. */
  from?: (touch: Touch) => boolean;
  /** How far it's pulled already as that finger comes down, and then it can be put back too. */
  at?: () => number;
  /** How far before letting go does it, in CSS pixels. */
  far: () => number;
  /** Follows the finger, and with `null` it has been let go. */
  to: (pulled: number | null) => void;
  /** It's far enough now, so that the finger can be told. */
  loose: () => void;
  done: () => void;
}

/**
 * Something that follows a finger, and has moved for good once it's far enough, as anywhere else on
 * the phone. Until the finger has clearly set off that way, it may still scroll or tap.
 *
 * What's pulled sideways needs `touch-action: pan-y` (mobile.css), which leaves that way to us. On an
 * iPhone the same finger still scrolls up and down what it's on, unless that's kept `still`.
 */
export function pull(target: HTMLElement, how: Pull): () => void {
  /** Where the finger came down, for as long as it may be pulling. */
  let from: Touch | null = null;
  let already = 0;
  let pulled = 0;
  let loose = false;

  const start = ({ touches }: TouchEvent): void => {
    const [touch] = touches;
    from = touch && touches.length === 1 && (how.from?.(touch) ?? true) ? touch : null;
    already = (from && how.at?.()) ?? 0;
  };
  const follow = (gone: number): void => {
    pulled = Math.max(1, gone);
    how.to(pulled);
    const enough = pulled > how.far();
    if (enough && !loose) how.loose();
    loose = enough;
  };
  /** How far it is from where the finger came down: on its way, and across that. */
  const way = (to: Touch, { clientX, clientY }: Touch): [gone: number, across: number] => {
    const [x, y] = [to.clientX - clientX, to.clientY - clientY];
    return how.along === "x" ? [x * how.towards, y] : [y * how.towards, x];
  };
  const move = (event: TouchEvent): void => {
    const [touch] = event.touches;
    if (!from || !touch) return;
    const [gone, across] = way(touch, from);
    if (pulled === 0) {
      if (Math.max(Math.abs(gone), Math.abs(across)) < SURE) return;
      // The other way it scrolls already, once it can't be stopped. Sideways nothing does, whether
      // it can be or not.
      const set = already > 0 ? Math.abs(gone) : gone;
      if (set < Math.abs(across) || (how.along === "y" && !event.cancelable)) {
        from = null;
        return;
      }
    }
    if (how.still && event.cancelable) event.preventDefault();
    follow(already + gone);
  };
  const end = (event: TouchEvent): void => {
    const letGo = event.type === "touchend";
    // A busy phone tells of the last stretch only now.
    const [touch] = event.changedTouches;
    if (letGo && from && touch && pulled > 0) follow(already + way(touch, from)[0]);
    const done = letGo && loose;
    // It isn't a tap on what the finger was on.
    if (pulled > 0) event.preventDefault();
    if (pulled > 0) how.to(null);
    from = null;
    pulled = 0;
    loose = false;
    if (done) how.done();
  };

  target.addEventListener("touchstart", start, { passive: true });
  target.addEventListener("touchmove", move, { passive: !how.still });
  target.addEventListener("touchend", end);
  target.addEventListener("touchcancel", end);
  return () => {
    target.removeEventListener("touchstart", start);
    target.removeEventListener("touchmove", move);
    target.removeEventListener("touchend", end);
    target.removeEventListener("touchcancel", end);
  };
}

/** How far a sheet is pulled down before letting go puts it away. */
export const FAR = 72;

/** Puts a sheet away, by its bar at any time. A finger on its list scrolls that back first. */
export function pullAway(
  sheet: HTMLElement,
  { loose, away }: { loose: () => void; away: () => void },
): () => void {
  return pull(sheet, {
    along: "y",
    towards: 1,
    still: true,
    from: ({ target }) => ((target as Element).closest(".list")?.scrollTop ?? 0) <= 0,
    far: () => FAR,
    to: (pulled) => void (sheet.style.transform = pulled === null ? "" : `translateY(${pulled}px)`),
    loose,
    done: away,
  });
}
