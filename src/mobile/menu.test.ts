import { describe, expect, it } from "vitest";
import {
  arrivedAt,
  dated,
  firstView,
  lately,
  matching,
  pathParts,
  type Act,
  type Menu,
  type Setting,
  type TextRow,
} from "./menu.ts";

const text = (id: string, label = id, more: Partial<TextRow> = {}): TextRow => ({
  kind: "text",
  id,
  label,
  run: () => undefined,
  ...more,
});
const act = (id: string, label: string, more: Partial<Act> = {}): Act => ({
  kind: "act",
  id,
  label,
  run: () => undefined,
  ...more,
});
const setting = (id: string, label: string, aliases: string[] = []): Setting => ({
  kind: "setting",
  id,
  label,
  aliases,
  values: [],
});

const menu = (some: Partial<Menu>): Menu => ({
  page: [],
  texts: [],
  removed: [],
  stick: [],
  standing: "",
  versions: [],
  settings: [],
  app: [],
  ...some,
});
const texts = (count: number, from = "t") =>
  Array.from({ length: count }, (_, i) => text(`${from}${i}`));

describe("the menu as it opens", () => {
  const seen = (some: Partial<Menu>) => {
    const { recent, doors } = firstView(menu(some));
    return [
      recent.map((row) => row.id),
      doors.map(({ to, count }) => `${to} ${count ?? ""}`.trim()),
    ];
  };

  it("shows the last few of the writer's texts, and the way to the others", () => {
    expect(seen({ texts: texts(9) })).toEqual([
      ["t0", "t1", "t2"],
      ["texts 9", "settings"],
    ]);
  });

  it("leaves out the text on the page, but counts it", () => {
    const [first, ...others] = texts(5);
    const list = [{ ...(first as TextRow), here: true }, ...others];
    expect(seen({ texts: list })).toEqual([
      ["t1", "t2", "t3"],
      ["texts 5", "settings"],
    ]);
  });

  it("has no way to what's in sight already", () => {
    expect(seen({})).toEqual([[], ["settings"]]);
    expect(seen({ texts: texts(3) })).toEqual([["t0", "t1", "t2"], ["settings"]]);
    expect(seen({ texts: [text("a", "a", { here: true })] })).toEqual([[], ["settings"]]);
  });

  it("offers the sample to somebody who has just begun, and to nobody else", () => {
    const app = [act("sample", "Show the sample")];
    const page = [act("share", "Share this text")];
    const offered = (some: Partial<Menu>) =>
      firstView(menu({ app, ...some })).acts.map((row) => row.id);
    expect(offered({})).toEqual(["sample"]);
    expect(offered({ page })).toEqual(["share"]);
    // An empty page, but there are others.
    expect(offered({ texts: texts(1) })).toEqual([]);
    expect(offered({ stick: texts(1) })).toEqual([]);
    expect(offered({ removed: texts(1) })).toEqual([]);
  });

  it("keeps the way to a removed text, whatever else there is", () => {
    expect(seen({ removed: texts(1) })).toEqual([[], ["texts 0", "settings"]]);
    expect(seen({ texts: texts(1), removed: texts(1, "r") })).toEqual([
      ["t0"],
      ["texts 1", "settings"],
    ]);
  });

  it("shows the stick's by themselves, or to somebody who has no others", () => {
    expect(seen({ texts: texts(1), stick: texts(2, "s") })).toEqual([
      ["t0"],
      ["stick 2", "settings"],
    ]);
    expect(seen({ stick: texts(5, "s") })).toEqual([
      ["s0", "s1", "s2"],
      ["stick 5", "settings"],
    ]);
    expect(seen({ stick: texts(2, "s") })).toEqual([["s0", "s1"], ["settings"]]);
    // How the print stands is said there.
    expect(seen({ stick: texts(2, "s"), standing: "2 of 6" })).toEqual([
      ["s0", "s1"],
      ["stick 2", "settings"],
    ]);
  });
});

describe("searching the menu", () => {
  const all = menu({
    page: [
      act("share", "Share this text", { aliases: ["send"] }),
      act("undo", "Undo", { off: true }),
    ],
    texts: [text("a", "سَلَام.md"), text("b", "al-Ṭabarī notes.md")],
    stick: [text("c", "Theme and form")],
    settings: [[setting("theme", "Theme", ["Light", "Dark"])], [setting("size", "Text size")]],
    app: [act("sample", "Show the sample")],
    removed: [text("d", "An old theme")],
  });
  const found = (query: string) =>
    matching(all, query).map(({ heading, rows }) => [heading, ...rows.map((row) => row.id)]);

  it("finds Arabic without its marks, and Latin without its diacritics", () => {
    expect(found("سلام")).toEqual([["Your texts", "a"]]);
    expect(found("tabari")).toEqual([["Your texts", "b"]]);
  });

  it("needs every word, and keeps the sections in order", () => {
    expect(found("text size")).toEqual([["Settings", "size"]]);
    expect(found("theme")).toEqual([
      ["From the stick", "c"],
      ["Settings", "theme"],
      ["Removed", "d"],
    ]);
  });

  it("finds a setting by its values, and an action by its other words", () => {
    expect(found("dark")).toEqual([["Settings", "theme"]]);
    expect(found("send")).toEqual([["This text", "share"]]);
  });

  it("finds what the app does beside its settings, and nothing that can't be done now", () => {
    expect(found("sample")).toEqual([["Settings", "sample"]]);
    expect(found("undo")).toEqual([]);
  });

  it("takes scattered letters only when nothing has the words themselves", () => {
    // Not Show the sample, which has the letters of "theme" too.
    expect(found("theme").flat()).not.toContain("sample");
    expect(found("txsz")).toEqual([["Settings", "size"]]);
  });

  it("finds nothing rather than something near, and keeps equals in their order", () => {
    expect(found("zzz")).toEqual([]);
    const list = [text("a", "نَص"), text("b", "نص")];
    expect(matching(menu({ texts: list }), "نص")).toEqual([{ heading: "Your texts", rows: list }]);
  });
});

describe("paths and dates", () => {
  it("splits a path into its folder and file, and leaves odd names whole", () => {
    expect(pathParts("a/b/نص.md")).toEqual({ folder: "a/b", file: "نص.md" });
    expect(pathParts("one.md")).toEqual({ folder: "", file: "one.md" });
    expect(pathParts("/one.md")).toEqual({ folder: "", file: "/one.md" });
    expect(pathParts("odd/")).toEqual({ folder: "", file: "odd/" });
  });

  it("does not let a damaged timestamp break the menu", () => {
    for (const ms of [Number.NaN, Number.MAX_SAFE_INTEGER, Infinity]) {
      expect(dated(ms)).toBe("");
      expect(lately(ms)).toBe("");
      expect(arrivedAt(ms)).toBe("Date unknown");
    }
  });

  it("says when a date is unknown, and tells two prints in a day apart", () => {
    expect(arrivedAt(null)).toBe("Date unknown");
    expect(arrivedAt(Date.UTC(2026, 9, 31, 12))).toMatch(/31 Oct 2026/);
    expect(arrivedAt(Date.UTC(2026, 9, 31, 12))).not.toBe(arrivedAt(Date.UTC(2026, 9, 31, 13)));
  });

  it("shows a date only when it knows one", () => {
    expect(dated(null)).toBe("");
    expect(dated(0)).toBe("");
    expect(dated(Date.UTC(2026, 9, 31, 12))).toBe("31 Oct 2026");
  });

  it("says when in as few words as it takes", () => {
    const now = new Date(2026, 9, 31, 0, 30).getTime();
    const said = (...at: [number, number, number, number, number]) =>
      lately(new Date(...at).getTime(), now);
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
    expect(lately(null, now)).toBe("");
    expect(lately(0, now)).toBe("");
  });
});
