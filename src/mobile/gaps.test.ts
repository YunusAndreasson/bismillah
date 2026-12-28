import { describe, expect, it } from "vitest";
import { stateOf } from "../editor/testing.ts";
import { isGap } from "./gaps.ts";

/** The numbers of the lines that part two paragraphs. */
function gapsOf(doc: string): number[] {
  const state = stateOf(doc);
  return Array.from({ length: state.doc.lines }, (_, i) => i + 1).filter((number) =>
    isGap(state, state.doc.line(number)),
  );
}

describe("The gap between two paragraphs", () => {
  it("is the blank line there", () => {
    expect(gapsOf("one\n\ntwo\n\nthree")).toEqual([2, 4]);
    expect(gapsOf("one\ntwo")).toEqual([]);
    expect(gapsOf("# one\n\n- two\n\n- three")).toEqual([2, 4]);
    expect(gapsOf("> one\n>\n> two")).toEqual([2]);
  });

  it("isn't the first line of a text, or the last, where the next words go", () => {
    expect(gapsOf("\none")).toEqual([]);
    expect(gapsOf("one\n")).toEqual([]);
    expect(gapsOf("one\n\n")).toEqual([2]);
  });

  /** How far down a line begins, in tenths of a line. */
  const above = (doc: string, line: number): number => {
    const gaps = gapsOf(doc);
    return Array.from({ length: line - 1 }, (_, i) => (gaps.includes(i + 1) ? 6 : 10)).reduce(
      (sum, height) => sum + height,
      0,
    );
  };

  it("doesn't move the first letter of a new paragraph, nor what's under it", () => {
    // The line that's written on, and the text before the first letter is on it.
    for (const [line, before] of [
      [2, "one\n\n\ntwo"], // Enter once, at the end of a paragraph
      [3, "one\n\n\n\ntwo"], // and twice
      [2, "one\n"],
      [3, "one\n\n"],
    ] as const) {
      const lines = before.split("\n");
      lines[line - 1] = "a";
      const after = lines.join("\n");
      expect(gapsOf(before)).not.toContain(line);
      expect(above(after, line)).toBe(above(before, line));
      expect(above(after, lines.length + 1)).toBe(above(before, lines.length + 1));
    }
  });

  it("leaves a wider space that its writer made", () => {
    expect(gapsOf("one\n\n\n\n\ntwo")).toEqual([2, 5]);
  });

  it("isn't in code or frontmatter", () => {
    expect(gapsOf("```\none\n\ntwo\n```")).toEqual([]);
    expect(gapsOf("---\ntitle: one\n\nlang: ar\n---\n\ntext")).toEqual([6]);
  });
});
