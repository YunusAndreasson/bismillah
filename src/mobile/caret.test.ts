import { describe, expect, it } from "vitest";
import { heldAt, type Room } from "./caret.ts";

/** A page over a keyboard, with rows of 32 pixels. */
const ROOM: Room = { usual: 160, first: 16, last: 355 };

describe("the line that's written on (ADR-0033)", () => {
  it("stays where it was tapped", () => {
    for (const at of [40, 160, 300, 355]) expect(heldAt(at, at, ROOM)).toBe(at);
  });

  it("is held there while new lines come", () => {
    expect(heldAt(300, 332, ROOM)).toBe(300);
    expect(heldAt(160, 192, ROOM)).toBe(160);
    // A paste of many.
    expect(heldAt(300, 2000, ROOM)).toBe(300);
  });

  it("goes down to the usual place first, from over it", () => {
    expect(heldAt(40, 72, ROOM)).toBe(72);
    expect(heldAt(140, 172, ROOM)).toBe(160);
    expect(heldAt(40, 2000, ROOM)).toBe(160);
  });

  it("is held there while lines go", () => {
    expect(heldAt(300, 268, ROOM)).toBe(300);
    expect(heldAt(40, 8, ROOM)).toBe(40);
  });

  it("comes to the usual place from out of sight", () => {
    expect(heldAt(null, -500, ROOM)).toBe(160);
    expect(heldAt(null, 900, ROOM)).toBe(160);
  });

  it("is moved as far as its whole row can be read", () => {
    expect(heldAt(-4, -4, ROOM)).toBe(16);
    expect(heldAt(370, 370, ROOM)).toBe(355);
  });
});
