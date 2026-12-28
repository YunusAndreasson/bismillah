import { pull } from "./pull.ts";

/** How much of the width a row has to give way before letting go of it is enough. */
const FAR = 0.6;

export interface Swipe {
  /** The row that this is in, if it can be swiped away. */
  row: (on: Element) => HTMLElement | null;
  /** Puts behind the row, as the last thing in it, what's to come into view, and says how wide that
   * has to be. */
  behind: (row: HTMLElement) => number;
  /** It's far enough now, so that the finger can be told. */
  loose: () => void;
  away: (row: HTMLElement) => void;
}

export interface Swiped {
  /** The row that stays aside, until it's closed. */
  readonly row: HTMLElement | null;
  close(): void;
  stop(): void;
}

/**
 * Rows that give way to the left under a finger, with what can be done behind them, as in any list on
 * the phone (ADR-0033). After a short way that stays in view, to be tapped, and after a long one
 * letting go does it.
 *
 * How far a row has given way is its `--by`, and the rest is for the style sheet.
 */
export function swipe(list: HTMLElement, how: Swipe): Swiped {
  let row: HTMLElement | null = null;
  /** The one under the finger, which hasn't said yet that it swipes. */
  let next: HTMLElement | null = null;
  let by = 0;
  let wide = 0;

  const put = (to: number): void => {
    by = to;
    row?.style.setProperty("--by", `${String(to)}px`);
  };
  const close = (): void => {
    put(0);
    row = null;
  };
  const far = () => list.clientWidth * FAR;

  const stop = pull(list, {
    along: "x",
    towards: -1,
    still: true,
    from: ({ target }) => (next = how.row(target as Element)) !== null,
    at: () => (next === row ? by : 0),
    far,
    to(pulled) {
      if (pulled === null) {
        row?.removeAttribute("data-held");
        if (by < wide / 2) close();
        else put(wide);
        return;
      }
      if (row !== next) {
        close();
        row = next;
        if (row) wide = how.behind(row);
      }
      row?.setAttribute("data-held", pulled > far() ? "loose" : "");
      put(pulled);
    },
    loose: how.loose,
    done() {
      const gone = row;
      row = null;
      if (gone) how.away(gone);
    },
  });
  return {
    get row() {
      return row;
    },
    close,
    stop,
  };
}
