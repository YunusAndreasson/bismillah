import { describe, expect, it } from "vitest";
import { arrivedAt, lately } from "./dates.ts";

const now = new Date(2026, 9, 31, 0, 30).getTime();
const at = (...when: [number, number, number, number, number]) => new Date(...when).getTime();

describe("dates", () => {
  it("say when in as few words as it takes", () => {
    const said = (...when: Parameters<typeof at>) => lately(at(...when), now);
    expect(said(2026, 9, 31, 0, 5)).toBe("00:05");
    // The day before, however few hours ago.
    expect(said(2026, 9, 30, 23, 50)).toBe("Yesterday");
    expect(said(2026, 9, 30, 0, 10)).toBe("Yesterday");
    // Over the night on which the clocks change in most of Europe.
    expect(said(2026, 9, 25, 0, 10)).toBe("Sunday");
    // A week ago has the same name as today.
    expect(said(2026, 9, 24, 12, 0)).toBe("24 Oct");
    expect(said(2025, 11, 31, 12, 0)).toBe("31 Dec 2025");
    // The phone's clock was put back.
    expect(said(2026, 10, 2, 12, 0)).toBe("2 Nov");
  });

  it("tell two prints of one day apart", () => {
    expect(arrivedAt(at(2026, 9, 31, 0, 5), now)).toBe("00:05");
    expect(arrivedAt(at(2026, 9, 30, 9, 15), now)).toBe("Yesterday, 09:15");
    expect(arrivedAt(at(2025, 11, 31, 12, 0), now)).toBe("31 Dec 2025, 12:00");
  });

  it("are never made up", () => {
    for (const ms of [null, 0, Number.NaN, Number.MAX_SAFE_INTEGER, Infinity]) {
      expect(lately(ms, now)).toBe("");
      expect(arrivedAt(ms, now)).toBe("Date unknown");
    }
  });
});
