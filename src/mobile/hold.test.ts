// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { hold, LONG } from "./hold.ts";

let word: HTMLElement;
let stop: () => void;
const held = vi.fn(() => true);

beforeEach(() => {
  vi.useFakeTimers();
  held.mockReset().mockReturnValue(true);
  word = document.createElement("button");
  stop = hold(word, held);
});
afterEach(() => {
  stop();
});

function finger(type: string, x = 50, count = 1): Event {
  const touches = Array.from({ length: count }, () => ({ clientX: x, clientY: 0, target: word }));
  const event = Object.assign(new Event(type, { bubbles: true, cancelable: true }), { touches });
  word.dispatchEvent(event);
  return event;
}

it("shows more once a finger has rested on it, and lifting that isn't a tap", () => {
  finger("touchstart");
  vi.advanceTimersByTime(LONG - 1);
  // No finger is quite still.
  finger("touchmove", 55);
  expect(held).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(held).toHaveBeenCalledOnce();
  expect(finger("touchend", 50, 0).defaultPrevented).toBe(true);
  // The next one is.
  finger("touchstart");
  expect(finger("touchend", 50, 0).defaultPrevented).toBe(false);
});

it("leaves alone a finger that taps, moves, or has another beside it", () => {
  finger("touchstart");
  finger("touchend", 50, 0);
  finger("touchstart");
  finger("touchmove", 61);
  finger("touchstart", 50, 2);
  vi.advanceTimersByTime(2 * LONG);
  expect(held).not.toHaveBeenCalled();
});

it("is a tap after all where there's nothing more to show", () => {
  held.mockReturnValue(false);
  finger("touchstart");
  vi.advanceTimersByTime(LONG);
  expect(finger("touchend", 50, 0).defaultPrevented).toBe(false);
});

it("shows it once, whether the phone or this is the first to notice", () => {
  for (const phoneFirst of [true, false]) {
    held.mockClear();
    finger("touchstart");
    if (phoneFirst) expect(finger("contextmenu").defaultPrevented).toBe(true);
    vi.advanceTimersByTime(LONG);
    if (!phoneFirst) expect(finger("contextmenu").defaultPrevented).toBe(true);
    expect(finger("touchend", 50, 0).defaultPrevented).toBe(true);
    expect(held).toHaveBeenCalledOnce();
  }
  // From a mouse or the keyboard's own key there's no finger to lift.
  held.mockClear();
  for (let i = 0; i < 2; i++) expect(finger("contextmenu").defaultPrevented).toBe(true);
  expect(held).toHaveBeenCalledTimes(2);
});

it("keeps what follows a finger from this one, once it has held", () => {
  const follows = vi.fn();
  word.addEventListener("touchmove", follows);
  finger("touchstart");
  expect(finger("touchmove", 52).defaultPrevented).toBe(false);
  vi.advanceTimersByTime(LONG);
  expect(finger("touchmove", 90).defaultPrevented).toBe(true);
  expect(follows).toHaveBeenCalledOnce();
});
