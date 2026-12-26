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

/** Draws a finger over a row, from 300 pixels to each of these. */
function draw(index: number, ...to: number[]): void {
  const on = at(index);
  const touch = (x: number) => ({ clientX: x, clientY: 0, target: on });
  const fire = (type: string, x: number, lifted = false) =>
    on.dispatchEvent(
      Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
        touches: lifted ? [] : [touch(x)],
        changedTouches: [touch(x)],
      }),
    );
  fire("touchstart", 300);
  for (const x of to) fire("touchmove", x);
  fire("touchend", to.at(-1) ?? 300, true);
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
