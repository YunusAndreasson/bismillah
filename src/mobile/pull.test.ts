// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FAR, pull, pullAway } from "./pull.ts";

let target: HTMLElement;
let list: HTMLElement;
let stop: () => void;
const away = vi.fn();
const loose = vi.fn();

beforeEach(() => {
  away.mockClear();
  loose.mockClear();
  target = document.createElement("div");
  list = document.createElement("div");
  list.className = "list";
  target.append(list);
});
afterEach(() => {
  stop();
});

/** Where the finger is, or was when it let go. */
let last: [x: number, y: number] = [0, 0];

/** What a finger does at this place, that came down on the list or on something beside it. */
function finger(type: string, at?: [x: number, y: number], cancelable = true, on = list): Event {
  last = at ?? last;
  const changedTouches = [{ clientX: last[0], clientY: last[1], target: on }];
  const touches = at ? changedTouches : [];
  const event = Object.assign(new Event(type, { bubbles: true, cancelable }), {
    touches,
    changedTouches,
  });
  list.dispatchEvent(event);
  return event;
}
const down = (y: number) => finger("touchstart", [50, y]);
const to = (y: number, cancelable = true) => finger("touchmove", [50, y], cancelable);
const up = () => finger("touchend");
/** On a busy phone, which hadn't said yet that the finger had come this far. */
const upAt = (y: number) => {
  last = [50, y];
  up();
};

describe("a sheet that's pulled", () => {
  beforeEach(() => {
    stop = pullAway(target, { loose, away });
  });

  it("follows the finger, and is put away once it's far enough", () => {
    down(100);
    expect(to(110).defaultPrevented).toBe(true);
    expect(target.style.transform).toBe("translateY(10px)");
    to(100 + FAR + 1);
    expect(away).not.toHaveBeenCalled();
    expect(up().defaultPrevented).toBe(true);
    expect(away).toHaveBeenCalledOnce();
    expect(target.style.transform).toBe("");
  });

  it("goes by where the finger lets go, on a busy phone too", () => {
    down(100);
    to(110);
    upAt(300);
    expect(away).toHaveBeenCalledOnce();
    expect(loose).toHaveBeenCalledOnce();
    down(100);
    to(300);
    upAt(110);
    // It was a tap, or not clear yet what the finger wanted.
    down(100);
    upAt(300);
    expect(away).toHaveBeenCalledOnce();
    expect(target.style.transform).toBe("");
  });

  it("goes back to its place if the finger thinks better of it", () => {
    down(100);
    to(100 + FAR + 1);
    to(130);
    up();
    down(100);
    to(300);
    finger("touchcancel");
    expect(away).not.toHaveBeenCalled();
    expect(target.style.transform).toBe("");
  });

  it("tells the finger each time that letting go would do it", () => {
    down(100);
    to(100 + FAR);
    expect(loose).not.toHaveBeenCalled();
    to(100 + FAR + 1);
    to(100 + FAR + 9);
    expect(loose).toHaveBeenCalledOnce();
    to(120);
    to(200);
    expect(loose).toHaveBeenCalledTimes(2);
    up();
  });

  it("leaves a tap alone, however unsteady", () => {
    down(100);
    expect(to(103).defaultPrevented).toBe(false);
    expect(up().defaultPrevented).toBe(false);
    expect(target.style.transform).toBe("");
  });

  it("lets the list scroll, and scrolls it back to its top before it moves", () => {
    down(100);
    expect(to(80).defaultPrevented).toBe(false);
    expect(to(300).defaultPrevented).toBe(false);
    up();
    list.scrollTop = 40;
    down(100);
    expect(to(300).defaultPrevented).toBe(false);
    up();
    expect(away).not.toHaveBeenCalled();
    // The phone has begun to scroll already, and can't be stopped.
    list.scrollTop = 0;
    down(100);
    to(300, false);
    up();
    expect(away).not.toHaveBeenCalled();
  });

  it("is put away by its bar, however far the list has scrolled", () => {
    list.scrollTop = 40;
    finger("touchstart", [50, 100], true, target);
    to(300);
    up();
    expect(away).toHaveBeenCalledOnce();
  });
});

describe("a page that's pulled aside", () => {
  const pulled: (number | null)[] = [];

  beforeEach(() => {
    pulled.length = 0;
    stop = pull(target, {
      along: "x",
      towards: 1,
      still: false,
      from: ({ clientX }) => clientX < 24,
      far: () => 100,
      to: (by) => pulled.push(by),
      loose,
      done: away,
    });
  });

  it("has moved for good once it's far enough", () => {
    finger("touchstart", [10, 200]);
    finger("touchmove", [60, 205]);
    finger("touchmove", [120, 210]);
    expect(pulled).toEqual([50, 110]);
    up();
    expect(pulled.at(-1)).toBeNull();
    expect(away).toHaveBeenCalledOnce();
  });

  it("follows the finger where the browser won't wait for an answer", () => {
    finger("touchstart", [10, 200]);
    finger("touchmove", [60, 205], false);
    expect(pulled).toEqual([50]);
    up();
  });

  it("never keeps the browser waiting", () => {
    finger("touchstart", [10, 200]);
    expect(finger("touchmove", [60, 205]).defaultPrevented).toBe(false);
    up();
  });

  it("only comes from the edge", () => {
    finger("touchstart", [24, 200]);
    finger("touchmove", [224, 200]);
    up();
    expect(pulled).toEqual([]);
    expect(away).not.toHaveBeenCalled();
  });

  it("stays where it is under a finger that goes down the page, or back", () => {
    for (const at of [
      [20, 260],
      [2, 200],
    ] as const) {
      finger("touchstart", [10, 200]);
      finger("touchmove", [...at]);
      finger("touchmove", [220, 200]);
      up();
    }
    expect(pulled).toEqual([]);
    expect(away).not.toHaveBeenCalled();
  });

  it("goes on from where it is, and back from there too", () => {
    stop();
    let at = 40;
    stop = pull(target, {
      along: "x",
      towards: 1,
      still: false,
      at: () => at,
      far: () => 100,
      to: (by) => pulled.push(by),
      loose,
      done: away,
    });
    finger("touchstart", [200, 200]);
    finger("touchmove", [220, 200]);
    finger("touchmove", [150, 200]);
    up();
    expect(pulled).toEqual([60, 1, 1, null]);
    // From its own place a finger that goes the other way isn't after it.
    at = 0;
    finger("touchstart", [200, 200]);
    finger("touchmove", [150, 200]);
    up();
    expect(pulled).toHaveLength(4);
  });

  it("isn't pulled by two fingers", () => {
    const touches = [
      { clientX: 10, clientY: 200 },
      { clientX: 90, clientY: 200 },
    ];
    list.dispatchEvent(Object.assign(new Event("touchstart", { bubbles: true }), { touches }));
    finger("touchmove", [220, 200]);
    up();
    expect(pulled).toEqual([]);
  });
});
