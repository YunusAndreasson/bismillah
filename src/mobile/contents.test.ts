import { describe, expect, it, vi } from "vitest";
import {
  ALL,
  called,
  folders,
  matching,
  onShelf,
  pathParts,
  REMOVED,
  sameFolder,
  shelves,
  type Contents,
  type TextRow,
} from "./contents.ts";

const text = (id: string, more: Partial<TextRow> = {}): TextRow => ({
  id,
  file: id,
  label: id,
  folder: null,
  run: () => undefined,
  ...more,
});
const contents = (some: Partial<Contents>): Contents => ({
  own: [],
  stick: [],
  standing: "",
  removed: [],
  folders: [],
  ...some,
});
/** Each section as its heading and its rows. */
const read = (sections: ReturnType<typeof onShelf>) =>
  sections.map(({ heading, rows }) => [heading ?? "", ...rows.map(({ id }) => id)]);

describe("the shelves", () => {
  it("aren't there until there's something to choose between", () => {
    expect(shelves(contents({}))).toEqual([]);
    expect(shelves(contents({ own: [text("a")], stick: [text("b")] }))).toEqual([]);
    expect(shelves(contents({ removed: [text("a")] }))).toEqual([ALL, REMOVED]);
  });

  it("are the folders of both, by name, between all and what was deleted", () => {
    const all = contents({
      own: [
        text("a", { folder: "Poems" }),
        text("b", { folder: "Letters 10" }),
        text("c", { folder: "Letters 2" }),
      ],
      stick: [text("d", { folder: "Books" }), text("e", { folder: "poems" })],
      removed: [text("f")],
      // Nothing is in one of them yet.
      folders: [{ name: "Poems" }, { name: "Drafts" }],
    });
    expect(shelves(all).map(({ label }) => label)).toEqual([
      "All",
      "Books",
      "Drafts",
      "Letters 2",
      "Letters 10",
      "Poems",
      "Recently Deleted",
    ]);
    expect(onShelf(all, shelves(all)[2] ?? ALL)).toEqual([]);
  });

  it("hold a folder's texts, however its name is marked, and the stick's by themselves", () => {
    const all = contents({
      own: [text("a", { folder: "تفسير" }), text("b")],
      stick: [text("c", { folder: "تَفْسِير" }), text("d", { folder: "Books" })],
      standing: "2 of 3",
    });
    expect(folders(all)).toEqual(["Books", "تفسير"]);
    const [, books, tafsir] = shelves(all);
    if (!books || !tafsir) throw new Error("a shelf is missing");
    expect(read(onShelf(all, tafsir))).toEqual([
      ["", "a"],
      ["From the stick", "c"],
    ]);
    expect(read(onShelf(all, books))).toEqual([["From the stick", "d"]]);
    expect(read(onShelf(all, ALL))).toEqual([
      ["", "a", "b"],
      ["From the stick", "c", "d"],
    ]);
    // How the print stands is about all of it.
    expect(onShelf(all, ALL)[1]?.note).toBe("2 of 3");
    expect(onShelf(all, books)[0]?.note).toBeUndefined();
  });

  it("show how a print stands of which nothing is here yet", () => {
    expect(onShelf(contents({ standing: "0 of 3" }), ALL)).toEqual([
      { heading: "From the stick", note: "0 of 3", rows: [] },
    ]);
  });

  it("never take a folder for one of the other two", () => {
    const all = contents({
      own: [text("a", { folder: "Recently Deleted" }), text("b", { folder: "All" })],
      removed: [text("c")],
    });
    const [every, one, two, gone] = shelves(all);
    expect([every, gone]).toEqual([ALL, REMOVED]);
    expect(read(onShelf(all, one ?? ALL))).toEqual([["", "b"]]);
    expect(read(onShelf(all, two ?? ALL))).toEqual([["", "a"]]);
    expect(read(onShelf(all, REMOVED))).toEqual([["", "c"]]);
  });

  it("know a folder that's there already", () => {
    const all = ["Letters", "Khuṭba", "تَفْسِير"];
    expect(sameFolder(" letters ", all)).toBe("Letters");
    expect(sameFolder("khutba", all)).toBe("Khuṭba");
    expect(sameFolder("تفسير", all)).toBe("تَفْسِير");
    expect(sameFolder("Letters home", all)).toBe("Letters home");
  });
});

describe("searching the contents", () => {
  const all = contents({
    own: [
      text("a", { label: "سَلَام" }),
      text("b", { label: "al-Ṭabarī, notes" }),
      text("e", { label: "The first draft", folder: "Letters" }),
    ],
    stick: [text("c", { label: "Theme and form", aliases: ["Letters/Theme and form.md"] })],
    removed: [text("d", { label: "An old theme" })],
  });
  const found = (query: string) => read(matching(all, query));

  it("finds Arabic without its marks, and Latin without its diacritics", () => {
    expect(found("سلام")).toEqual([["", "a"]]);
    expect(found("tabari")).toEqual([["", "b"]]);
  });

  it("looks on every shelf, and keeps them in order", () => {
    expect(found("theme")).toEqual([
      ["From the stick", "c"],
      ["Recently Deleted", "d"],
    ]);
  });

  it("needs every word, and finds a print by its folder or its file", () => {
    expect(found("notes al")).toEqual([["", "b"]]);
    expect(found("letters form.md")).toEqual([["From the stick", "c"]]);
  });

  it("takes scattered letters only when nothing has the words themselves", () => {
    // The first draft has the letters of "theme" too, but one.
    expect(found("frm").flat()).toEqual(["From the stick", "c"]);
    expect(found("tabnts")).toEqual([["", "b"]]);
  });

  it("finds what the words are in after what goes by them, and opens it there", () => {
    const run = vi.fn();
    const some = contents({
      own: [
        text("a", { label: "Bread", under: "Copy of bread" }),
        text("b", { label: "To my son", under: "Copy of letter", run }),
      ],
      stick: [text("c")],
      removed: [text("d"), text("e")],
    });
    const inside = {
      a: { line: "She baked bread.", from: 10, to: 15 },
      b: { line: "And there was bread.", from: 40, to: 45 },
      c: { line: "bread", from: 7, to: 12 },
      d: { line: "No bread", from: 3, to: 8 },
    };
    const sections = matching(some, "bread", inside);
    expect(read(sections)).toEqual([
      ["", "a", "b"],
      ["From the stick", "c"],
      ["Recently Deleted", "d"],
    ]);
    // Its name says already why it's here.
    expect(sections[0]?.rows.map(({ under }) => under)).toEqual([
      "Copy of bread",
      "And there was bread.",
    ]);
    sections[0]?.rows[1]?.run();
    expect(run).toHaveBeenCalledWith(inside.b);
  });

  it("takes no scattered letters when a text has the words in it", () => {
    const inside = { a: { line: "a form", from: 2, to: 6 } };
    expect(read(matching(all, "form", inside))).toEqual([
      ["", "a"],
      ["From the stick", "c"],
    ]);
    expect(read(matching(all, "frm", inside))).toEqual([["", "a"]]);
  });

  it("finds nothing rather than something near, and keeps equals in their order", () => {
    expect(found("zzz")).toEqual([]);
    const own = [text("a", { label: "نَص" }), text("b", { label: "نص" })];
    expect(matching(contents({ own }), "نص")).toEqual([{ rows: own }]);
  });
});

describe("a print's name", () => {
  it("splits into the folders and the file, and odd ones stay whole", () => {
    expect(pathParts("a/b/نص.md")).toEqual({ folders: ["a", "b"], file: "نص.md" });
    expect(pathParts("one.md")).toEqual({ folders: [], file: "one.md" });
    expect(pathParts("/one.md")).toEqual({ folders: [], file: "/one.md" });
    expect(pathParts("odd/")).toEqual({ folders: [], file: "odd/" });
  });

  it("goes without the ending that they all have", () => {
    expect(called("Letters/نص.md")).toBe("نص");
    expect(called("Chapter.MARKDOWN")).toBe("Chapter");
    expect(called("notes.txt")).toBe("notes.txt");
    expect(called("a.md.md")).toBe("a.md");
    expect(called(".md")).toBe(".md");
    expect(called(null)).toBe("Unnamed text");
  });
});
