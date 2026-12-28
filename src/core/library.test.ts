import { describe, expect, it } from "vitest";
import type { LibraryView } from "./ipc.ts";
import { LibraryStore } from "./library.svelte.ts";

const listing = (generation: number, active: string | null): LibraryView => ({
  kind: "ready",
  generation,
  name: "Writing",
  nodes: ["a.md", "b.md"].map((name) => ({
    name,
    path: name,
    kind: "file",
    children: [],
    unavailable: false,
  })),
  recent: [],
  active,
  truncated: false,
});

describe("library file opening", () => {
  it("keeps the open file through a late listing, and takes another folder's own", () => {
    const library = new LibraryStore();
    library.apply(listing(1, "a.md"));
    expect(library.active).toBe("a.md");
    library.setActive("b.md");
    // Rust sent this one before b.md was opened.
    library.apply(listing(1, "a.md"));
    expect(library.active).toBe("b.md");
    library.apply(listing(2, null));
    expect(library.active).toBeNull();
  });

  it("updates recency without replacing the tree or accepting a different library's history", () => {
    const library = new LibraryStore();
    expect(library.updateRecent(1, ["a.md"])).toBe(false);
    library.apply(listing(2, null));
    const files = library.files;
    library.setActive("b.md");
    expect(library.updateRecent(2, ["b.md"])).toBe(true);
    expect(library.files).toBe(files);
    expect(library.updateRecent(1, ["a.md"])).toBe(false);
    expect(library.recent).toEqual(["b.md"]);
    expect(library.active).toBe("b.md");
  });
});
