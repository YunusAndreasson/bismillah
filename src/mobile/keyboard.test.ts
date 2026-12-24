import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { followKeyboard } from "./keyboard.ts";

/** A phone's screen, which the keyboard covers (iOS) or makes smaller (Android). */
class Screen extends EventTarget {
  width = 390;
  height = 763;
  offsetTop = 0;
  scale = 1;
  change(to: Partial<Pick<Screen, "width" | "height" | "offsetTop" | "scale">>): void {
    Object.assign(this, to);
    this.dispatchEvent(new Event("resize"));
  }
}

let screen: Screen;
let gone: ReturnType<typeof vi.fn<() => void>>;
let stop: () => void;
const root = document.documentElement;
const free = () => [
  root.style.getPropertyValue("--page-size"),
  root.style.getPropertyValue("--page-start"),
  root.hasAttribute("data-keyboard"),
];

beforeEach(() => {
  document.body.innerHTML = "<div contenteditable='true' tabindex='0'></div>";
  screen = new Screen();
  vi.stubGlobal("innerHeight", 763);
  gone = vi.fn<() => void>();
  stop = followKeyboard(screen as unknown as VisualViewport, gone);
});
afterEach(() => {
  stop();
  vi.unstubAllGlobals();
});
const write = () => document.querySelector<HTMLElement>("div")?.focus();

describe("the part of the screen the keyboard leaves free", () => {
  it("is all of it until there's a keyboard over it, and follows WebKit's own scrolling", () => {
    expect(free()).toEqual(["763px", "0px", false]);
    write();
    screen.change({ height: 427 });
    expect(free()).toEqual(["427px", "0px", true]);
    screen.change({ offsetTop: 120 });
    expect(free()).toEqual(["427px", "120px", true]);
    screen.change({ height: 763, offsetTop: 0 });
    expect(free()).toEqual(["763px", "0px", false]);
  });

  it("has no keyboard over it where the window itself gets smaller", () => {
    write();
    vi.stubGlobal("innerHeight", 427);
    screen.change({ height: 427 });
    expect(free()).toEqual(["427px", "0px", false]);
  });

  it("doesn't change when the page is zoomed", () => {
    screen.change({ height: 300, scale: 2 });
    expect(free()).toEqual(["763px", "0px", false]);
  });

  it("is let go of", () => {
    stop();
    screen.change({ height: 427 });
    expect(free()).toEqual(["763px", "0px", false]);
  });
});

describe("the keyboard being put away", () => {
  it("is noticed once all of it is gone, and not when it only gets lower", () => {
    write();
    screen.change({ height: 427 });
    screen.change({ height: 467 });
    expect(gone).not.toHaveBeenCalled();
    screen.change({ height: 763 });
    expect(gone).toHaveBeenCalledOnce();
  });

  it("isn't guessed at after the phone was turned while writing", () => {
    write();
    screen.change({ height: 427 });
    screen.change({ width: 763, height: 180 });
    screen.change({ height: 220 });
    expect(gone).not.toHaveBeenCalled();
    // Without the pen the whole height shows, and the next time it's known again.
    document.querySelector<HTMLElement>("div")?.blur();
    screen.change({ height: 390 });
    write();
    screen.change({ height: 180 });
    screen.change({ height: 390 });
    expect(gone).toHaveBeenCalledOnce();
  });
});
