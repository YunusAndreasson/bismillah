import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toTop } from "./clock.ts";

const FRAME = 16;
let scroller: HTMLElement;
let still = false;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", () => ({ matches: still }));
  scroller = document.createElement("div");
  Object.defineProperty(scroller, "clientHeight", { value: 700 });
  // A page can't be over its top, which jsdom doesn't know.
  let top = 0;
  Object.defineProperty(scroller, "scrollTop", {
    get: () => top,
    set: (to: number) => (top = Math.max(0, to)),
  });
});
afterEach(() => {
  still = false;
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** Where the page is after each frame, until it has stood still for one. */
function frames(): number[] {
  const tops = [scroller.scrollTop];
  do {
    vi.advanceTimersByTime(FRAME);
    tops.push(scroller.scrollTop);
  } while (tops.at(-1) !== tops.at(-2));
  return tops;
}

describe("a tap on the clock", () => {
  it("brings the beginning, and glides the last screen of the way", () => {
    scroller.scrollTop = 40_000;
    toTop(scroller);
    const tops = frames();
    expect(tops[0]).toBeLessThanOrEqual(700);
    expect(tops[0]).toBeGreaterThan(600);
    expect(tops).toEqual(tops.toSorted((a, b) => b - a));
    expect(tops.length).toBeGreaterThan(10);
    expect(tops.at(-1)).toBe(0);
  });

  it("gets there when the lines above turn out to be taller", () => {
    scroller.scrollTop = 40_000;
    toTop(scroller);
    vi.advanceTimersByTime(FRAME);
    scroller.scrollTop += 900;
    expect(frames().at(-1)).toBe(0);
  });

  it("leaves the page to a finger that comes down on it", () => {
    scroller.scrollTop = 500;
    toTop(scroller);
    vi.advanceTimersByTime(3 * FRAME);
    scroller.dispatchEvent(new Event("pointerdown"));
    const { scrollTop } = scroller;
    expect(scrollTop).toBeGreaterThan(0);
    vi.advanceTimersByTime(50 * FRAME);
    expect(scroller.scrollTop).toBe(scrollTop);
  });

  it("is there at once for somebody who wants no motion", () => {
    still = true;
    scroller.scrollTop = 40_000;
    toTop(scroller);
    expect(scroller.scrollTop).toBe(0);
  });
});
