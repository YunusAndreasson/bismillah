import { describe, expect, it } from "vitest";
import { wordsOf } from "./words.ts";

describe("a text in a message", () => {
  it.each([
    ["a title", "# To my son\n\nI made bread.", "To my son\n\nI made bread."],
    ["a title that's closed", "## Bread ##", "Bread"],
    ["a title with a line under it", "Bread\n=====\n\nFlour", "Bread\n\nFlour"],
    ["bold and italic", "I made **two loaves _of rye_** today.", "I made two loaves of rye today."],
    ["what's struck and what's code", "~~No~~ `ls *`", "No ls *"],
    ["a list", "- Flour\n- Salt\n  * Fine", "• Flour\n• Salt\n  • Fine"],
    ["numbers", "1. Flour\n2. Salt", "1. Flour\n2. Salt"],
    ["boxes", "- [ ] Flour\n- [x] Salt", "- [ ] Flour\n- [x] Salt"],
    ["a quotation", "> She said\n> **no**.\n\nAnd left.", "She said\nno.\n\nAnd left."],
    ["code", "Type\n\n```sh\nls\n```\n\nthere", "Type\n\nls\n\nthere"],
    ["what's escaped", "2 \\* 3\\\nis 6", "2 * 3\nis 6"],
    ["frontmatter", "---\ntitle: Bread\n---\n\nFlour", "Flour"],
    ["a rule", "One\n\n---\n\nTwo", "One\n\n---\n\nTwo"],
    ["a table", "| a | b |\n|---|---|\n| **c** | d |", "| a | b |\n|---|---|\n| c | d |"],
  ])("has no marks for %s", (_, typed, read) => {
    expect(wordsOf(typed)).toBe(read);
  });

  it.each([
    ["Read [this](https://a.b/c).", "Read this (https://a.b/c)."],
    ["Read [this](<https://a.b/c> 'It').", "Read this (https://a.b/c)."],
    ["Read [this][1].\n\n[1]: https://a.b/c", "Read this (https://a.b/c)."],
    ["Read <https://a.b/c>.", "Read https://a.b/c."],
    ["Read https://a.b/c.", "Read https://a.b/c."],
    ["Read [https://a.b/c](https://a.b/c).", "Read https://a.b/c."],
    ["He [sic] wrote.", "He [sic] wrote."],
    ["![Our oven](oven.jpg)", "Our oven"],
  ])("keeps the address in %j", (typed, read) => {
    expect(wordsOf(typed)).toBe(read);
  });

  it("keeps a footnote's number in its brackets", () => {
    const typed = "So.[^1] And so.[^b]\n\n[^1]: He said so.\n[^b]: Yes: he did.\n\n[^c]: Word";
    const read = "So.[1] And so.[b]\n\n[1] He said so.\n[b] Yes: he did.\n\n[c] Word";
    expect(wordsOf(typed)).toBe(read);
  });

  it("leaves every letter and mark of Arabic and transliteration alone", () => {
    const words =
      "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ and al-Ṭabarī’s ʿilm, e\u0301 beside \u00e9, 5 * 3 * 2, snake_case_name";
    expect(wordsOf(words)).toBe(words);
    expect(wordsOf(`> **${words}**`)).toBe(words);
  });

  it("has nothing around it", () => {
    expect(wordsOf("\n\n# Bread\n\n")).toBe("Bread");
    expect(wordsOf("**")).toBe("**");
  });

  it("is no message without words", () => {
    for (const text of ["", "\n \n", "# ", "---\ntitle: Bread\n---\n"])
      expect(wordsOf(text)).toBeNull();
  });

  it("reads a long letter to its end, and leaves a book to the file", () => {
    const chapter = `# A chapter\n\n${"So **it** went. ".repeat(100)}\n\n`;
    const words = wordsOf(chapter.repeat(12));
    expect(words).toHaveLength(12 * ("A chapter\n\n".length + "So it went. ".length * 100 + 2) - 3);
    expect(words).not.toMatch(/[*#]/);
    expect(wordsOf(chapter.repeat(13))).toBeNull();
  });
});
