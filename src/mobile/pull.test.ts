// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FAR, pullAway } from "./pull.ts";

let sheet: HTMLElement;
let list: HTMLElement;
let stop: () => void;
const away = vi.fn();

beforeEach(() => {
  away.mockClear();
  sheet = document.createElement("div");
  list = document.createElement("div");
  list.className = "list";
  sheet.append(list);
  stop = pullAway(sheet, away);
});
afterEach(() => {
  stop();
});

function finger(type: string, y?: number, cancelable = true): Event {
  const touches = y === undefined ? [] : [{ clientY: y }];
  const event = Object.assign(new Event(type, { bubbles: true, cancelable }), { touches });
  list.dispatchEvent(event);
  return event;
}

describe("a sheet that's pulled", () => {
  it("follows the finger, and is put away once it's far enough", () => {
    finger("touchstart", 100);
    expect(finger("touchmove", 110).defaultPrevented).toBe(true);
    expect(sheet.style.transform).toBe("translateY(10px)");
    finger("touchmove", 100 + FAR + 1);
    expect(away).not.toHaveBeenCalled();
    expect(finger("touchend").defaultPrevented).toBe(true);
    expect(away).toHaveBeenCalledOnce();
    expect(sheet.style.transform).toBe("");
  });

  it("goes back to its place if the finger thinks better of it", () => {
    finger("touchstart", 100);
    finger("touchmove", 100 + FAR + 1);
    finger("touchmove", 130);
    finger("touchend");
    finger("touchstart", 100);
    finger("touchmove", 300);
    finger("touchcancel");
    expect(away).not.toHaveBeenCalled();
    expect(sheet.style.transform).toBe("");
  });

  it("leaves a tap alone, however unsteady", () => {
    finger("touchstart", 100);
    expect(finger("touchmove", 103).defaultPrevented).toBe(false);
    expect(finger("touchend").defaultPrevented).toBe(false);
    expect(sheet.style.transform).toBe("");
  });

  it("lets the list scroll, and scrolls it back to its top before it moves", () => {
    finger("touchstart", 100);
    expect(finger("touchmove", 80).defaultPrevented).toBe(false);
    expect(finger("touchmove", 300).defaultPrevented).toBe(false);
    finger("touchend");
    list.scrollTop = 40;
    finger("touchstart", 100);
    expect(finger("touchmove", 300).defaultPrevented).toBe(false);
    finger("touchend");
    // The phone has begun to scroll already, and can't be stopped.
    list.scrollTop = 0;
    finger("touchstart", 100);
    finger("touchmove", 300, false);
    finger("touchend");
    expect(away).not.toHaveBeenCalled();
  });
});
