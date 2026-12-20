import { describe, expect, it } from "vitest";
import { LibraryStore } from "./library.svelte.ts";

describe("library file opening", () => {
  it("updates recency without replacing the tree or accepting a different library's history", () => {
    const library = new LibraryStore();
    expect(library.updateRecent(1, ["a.md"])).toBe(false);
    library.apply({
      kind: "ready",
      generation: 2,
      name: "Writing",
      nodes: [{ name: "b.md", path: "b.md", kind: "file", children: [], unavailable: false }],
      recent: [],
      active: null,
      truncated: false,
    });
    const files = library.files;
    library.setActive("b.md");
    expect(library.updateRecent(2, ["b.md"])).toBe(true);
    expect(library.files).toBe(files);
    expect(library.updateRecent(1, ["a.md"])).toBe(false);
    expect(library.recent).toEqual(["b.md"]);
    expect(library.active).toBe("b.md");
  });
});
