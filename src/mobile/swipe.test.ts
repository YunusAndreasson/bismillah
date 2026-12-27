// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { swipe, type Swiped } from "./swipe.ts";

const [WIDTH, WORD] = [400, 90];
let list: HTMLElement;
let rows: Swiped;
const away = vi.fn();
const loose = vi.fn();
const behind = vi.fn(() => WORD);

beforeEach(() => {
  vi.clearAllMocks();
  list = document.createElement("ul");
  Object.defineProperty(list, "clientWidth", { value: WIDTH });
  // A heading that stays where it is, and two rows.
  list.innerHTML = "<h2>Texts</h2><li></li><li></li>";
  rows = swipe(list, { row: (on) => on.closest("li"), behind, loose, away });
});
afterEach(() => {
  rows.stop();
});

const at = (index: number) => list.children[index] as HTMLElement;
const by = (index: number) => at(index).style.getPropertyValue("--by");

/** What a finger does on a row at this place, and whether the browser may still act on it. */
function finger(type: string, index: number, x: number, y = 0, cancelable = true): boolean {
  const on = at(index);
  const touch = { clientX: x, clientY: y, target: on };
  const event = Object.assign(new Event(type, { bubbles: true, cancelable }), {
    touches: type === "touchend" ? [] : [touch],
    changedTouches: [touch],
  });
  return on.dispatchEvent(event);
}

/** Draws a finger over a row, from 300 pixels to each of these. */
function draw(index: number, ...to: number[]): void {
  finger("touchstart", index, 300);
  for (const x of to) finger("touchmove", index, x);
  finger("touchend", index, to.at(-1) ?? 300);
}

it("leaves in view what's behind a row after a short way, until it's closed", () => {
  draw(1, 280, 240);
  expect(behind).toHaveBeenCalledExactlyOnceWith(at(1));
  expect(by(1)).toBe(`${WORD}px`);
  expect(rows.row).toBe(at(1));
  expect(at(1).hasAttribute("data-held")).toBe(false);
  rows.close();
  expect(by(1)).toBe("0px");
  expect(rows.row).toBeNull();
  expect(away).not.toHaveBeenCalled();
});

it("does it when it's let go after a long one, and the finger has been told", () => {
  draw(1, 200, 59, 61, 59);
  expect(loose).toHaveBeenCalledTimes(2);
  expect(away).toHaveBeenCalledExactlyOnceWith(at(1));
  expect(rows.row).toBeNull();
});

it("goes back to its place if it has hardly moved, or the finger thinks better of it", () => {
  draw(1, 270);
  expect(by(1)).toBe("0px");
  draw(1, 40, 290);
  expect(by(1)).toBe("0px");
  expect(away).not.toHaveBeenCalled();
});

it("goes on from where it stays, and back from there", () => {
  draw(1, 200);
  draw(1, 130);
  // The 170 pixels of the second, and the word's own 90.
  expect(away).toHaveBeenCalledOnce();
  draw(1, 200);
  draw(1, 370);
  expect(by(1)).toBe("0px");
  expect(rows.row).toBeNull();
});

it("closes one row as the next gives way, and leaves alone what isn't a row", () => {
  draw(1, 200);
  draw(2, 200);
  expect([by(1), by(2)]).toEqual(["0px", `${WORD}px`]);
  draw(0, 20);
  expect(rows.row).toBe(at(2));
  expect(away).not.toHaveBeenCalled();
});

it("keeps the list from scrolling with the finger, and only while a row gives way", () => {
  finger("touchstart", 1, 300);
  expect(finger("touchmove", 1, 260, 12)).toBe(false);
  expect(finger("touchmove", 1, 250, 60)).toBe(false);
  finger("touchend", 1, 250, 60);
  finger("touchstart", 2, 300);
  expect(finger("touchmove", 2, 296, 30)).toBe(true);
  expect(finger("touchmove", 2, 100, 30)).toBe(true);
  finger("touchend", 2, 100, 30);
  expect(by(2)).toBe("");
});

it("follows a finger that came down while the list still scrolled", () => {
  finger("touchstart", 1, 300, 0, false);
  finger("touchmove", 1, 200, 5, false);
  finger("touchend", 1, 200, 5);
  expect(by(1)).toBe(`${WORD}px`);
});
