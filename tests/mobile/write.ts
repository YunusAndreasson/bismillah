/**
 * Writing on the phone (mobile/PLAN.md, M5): what's typed into the debug app, compared byte
 * for byte with the file it becomes.
 *
 *   pnpm mobile:host    on this computer, without Android's tools
 *   pnpm mobile:test    on the emulator
 */
import { readFileSync } from "node:fs";
import { type Page, type Point, SCREEN, until, wait } from "./device.ts";
import { BOM_CRLF, print, VOCALISED } from "./frames.ts";
import { check, device, expectStored, files, finish, sha256, stored, test } from "./suite.ts";

const written = () => files("-path '*/writing/*.md' -type f");
const read = (path: string) => device.shell(`cat '${path}'`);
/** Every text as it is on the disk, in the order they were begun. */
const texts = () => written().map((path) => String(read(path)));

/** The one text there is, as it is on the disk. */
function onlyText(): Buffer {
  const all = written();
  check(all.length === 1, `there should be one text: ${all.join(" ")}`);
  return read(all[0] as string);
}

function expectText(text: string): void {
  const kept = onlyText();
  check(Buffer.compare(kept, Buffer.from(text)) === 0, `it kept ${JSON.stringify(String(kept))}`);
}

async function begin(page: Page, text: string): Promise<void> {
  await page.write();
  await page.type(text);
  await page.waitForSaved();
}

async function expectShown(page: Page, text: string): Promise<void> {
  const shown = await until(page.shown, (now) => now === text);
  check(shown === text, `it shows ${JSON.stringify(shown)}`);
}

// Marks in the order they were typed, a decomposed letter, IJMES, and Uthmani signs.
const TYPED =
  "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ and أَمَانَةٌ in one line, al-Ṭabarī’s ʿilm, e\u0301 beside \u00e9, ذَٰلِكَ ٱلْكِتَٰبُ لَا رَيْبَ ۛ فِيهِ";

await test("vocalised Arabic is on the disk as it was typed", async (page) => {
  await begin(page, TYPED);
  expectText(TYPED);
  check((await page.shown()) === TYPED, await page.shown());
});

await test("a page nothing is written on leaves nothing behind, and nothing to say", async (page) => {
  check(!(await page.browsing()), "it doesn't begin on a page");
  await page.writeOn();
  await page.rest();
  await wait(600);
  check(written().length === 0, written().join(" "));
  check((await page.status()) === "", await page.status());
});

await test("the Basmallah stands over a page only if its writer asks for it", async (page) => {
  const opening = () => page.evaluate<boolean>("!!document.querySelector('.cm-basmallah')");
  await begin(page, "She baked it.");
  check(!(await opening()), "it stands there unasked");
  await page.set("opening", "On");
  check(await until(opening, Boolean), "it isn't there");
  // It's never in the text (ADR-0008).
  expectText("She baked it.");
  await until(
    () => String(device.shell("cat $(find . -name settings.json) /dev/null")),
    (json) => json.includes("basmallah"),
  );
  page.close();
  page = await device.open();
  check(await until(opening, Boolean), "it's gone after a restart");
  check((await page.shown()) === "She baked it.", await page.shown());
});

await test("the app comes back to the text and to the place in it", async (page) => {
  const lines = Array.from({ length: 30 }, (_, i) => `Line ${i}`);
  await begin(page, lines.join("\n"));
  await page.rest();
  const before = await page.topRow();
  check(/Line [1-9]/.test(before), `it isn't scrolled: ${before}`);
  // The place is written once the pen is down.
  await until(
    () => device.shell("cat $(find . -name place.json) /dev/null").toString(),
    (json) => /"top":[1-9]/.test(json),
  );
  const text = await page.shown();
  await device.kill();
  page = await device.open();
  await expectShown(page, text);
  const after = await until(page.topRow, (line) => line === before);
  check(after === before, `it was at “${before}” and is at “${after}”`);
});

await test("an app that's killed while writing keeps what it called saved", async (page) => {
  await begin(page, "These words were saved.");
  const saved = onlyText();
  await page.type(" And these were on their way");
  await device.kill();
  const halves = files("-path '*/writing/*' -name '*.part'");
  page = await device.open();
  const kept = onlyText();
  check(kept.subarray(0, saved.length).equals(saved), String(kept));
  await expectShown(page, String(kept));
  await page.own();
  const left = files("-path '*/writing/*' -name '*.part'");
  check(left.length === 0, `half-written files remain: ${halves.join(" ")}, ${left.join(" ")}`);
});

await test("a copy keeps the BOM and CRLF, and the received text stays exact", async (page) => {
  await page.feed(print(BOM_CRLF, 0, "Letters/a.md", "whole"));
  const editable = await page.evaluate<boolean>(
    "document.querySelector('.cm-content').isContentEditable",
  );
  check(!editable, "a received text can be written in");
  // A second tap in a hurry doesn't make a second copy.
  await page.evaluate(`(() => {
    const edit = [...document.querySelectorAll('.top button')]
      .find((button) => button.textContent.includes('Edit'));
    edit.click();
    edit.click();
  })()`);
  await page.waitForStatus("Your copy of a");
  await page.writeAt("line one");
  await page.type("Mine: ");
  await page.waitForSaved();
  const mine = () => String(onlyText());
  check(mine() === "\ufeffMine: line one\r\nline two\r\n", JSON.stringify(mine()));
  expectStored(BOM_CRLF, []);

  // The stick prints a newer version of it. That's another text, and the copy stays.
  const newer = Buffer.from("line one, better\r\n");
  await page.feed(print(newer, 1, "Letters/a.md", "whole"));
  check(mine() === "\ufeffMine: line one\r\nline two\r\n", JSON.stringify(mine()));
  expectStored(newer, stored());
  const [copy] = (await page.own()).texts;
  check(copy?.copy_of?.digest === sha256(BOM_CRLF), JSON.stringify(copy));
  await page.waitForStatus("Exact, 18 bytes");
  check((await page.name()) === "a", await page.name());
});

await test("a tap puts the caret where the finger is, on a page just opened too", async (page) => {
  const lines = [
    "# Bread",
    "",
    "She baked it every morning, *long* before we were up.",
    "",
    "| Day | Loaves |",
    "| --- | --- |",
    "| Monday | two |",
  ];
  await page.feed(print(Buffer.from(lines.join("\n")), 1, "bread.md", "whole"));
  await page.edit();
  await page.waitForStatus("Your copy of bread");
  for (const [words, more] of [
    ["every", "nearly "],
    // Drawn as a table, which holds none of its source.
    ["two", "thirty-"],
    // Its marks come back into sight around it.
    ["long", "very "],
  ] as const) {
    await page.writeAt(words);
    await page.type(more);
    await until(page.shown, (text) => text.includes(more + words));
    check((await page.shown()).includes(more + words), await page.shown());
    await page.rest();
    await wait(700);
  }
  await page.waitForSaved();
  expectText(await page.shown());
});

await test("a tap below the text writes on at its end, with the pen down or up", async (page) => {
  await begin(page, "She baked it.");
  await page.rest();
  await wait(700);
  for (const more of [" We ate", " it."]) {
    await page.writeOn();
    await page.type(more);
  }
  await expectShown(page, "She baked it. We ate it.");
  await page.waitForSaved();
  expectText("She baked it. We ate it.");
});

await test("an address goes line under line, with a Backspace after the first Return", async (page) => {
  await begin(page, "Come soon.\nLove,\n\bMum\n12 High Street\nLeeds\n\nBring bread.");
  const text = "Come soon.\n\nLove,\nMum\n12 High Street\nLeeds\n\nBring bread.";
  await expectShown(page, text);
  expectText(text);
});

await test("the line over the page says which text it is, once its first line is gone", async (page) => {
  await begin(page, `# To my son\n${"She baked it.\n".repeat(30)}`);
  await page.rest();
  const scroll = (to: number) =>
    page.evaluate(`document.querySelector('.cm-scroller').scrollTo(0, ${to})`);
  await scroll(0);
  check((await until(page.name, (name) => name === "")) === "", "it says it twice");
  await scroll(400);
  const name = await until(page.name, Boolean);
  check(name === "To my son", `it says “${name}”`);
});

await test("a text is kept in a folder, and so is one that's begun there", async (page) => {
  await begin(page, "Dear Ibrāhīm");
  check((await page.shelves()).length === 0, "there are folders already");
  await page.fileInNew("رسائل");
  await page.putAway();
  await begin(page, "Bread");
  await page.browse();
  await page.shelf("رسائل");
  const rows = await page.rows();
  check(rows.length === 1 && rows[0]?.startsWith("Dear") === true, JSON.stringify(rows));
  // The pen writes where one is.
  await begin(page, "Dear Yusuf");
  page.close();
  page = await device.open();
  const kept = (await page.own()).texts.map(({ title, folder }) => `${title}: ${folder}`);
  const expected = "Dear Yusuf: رسائل, Bread: null, Dear Ibrāhīm: رسائل";
  check(kept.join(", ") === expected, kept.join(", "));
  await page.browse();
  check((await page.shelves()).join() === "All,رسائل", (await page.shelves()).join());
  check(texts().join() === "Dear Ibrāhīm,Bread,Dear Yusuf", texts().join());
});

await test("the whole text can be copied, and pasted again byte for byte", async (page) => {
  await begin(page, TYPED);
  await page.act("Copy");
  await page.waitForStatus("Copied");
  await page.write();
  await page.paste();
  await expectShown(page, TYPED);
  await until(written, (all) => all.length === 2);
  const both = texts();
  check(both.length === 2 && both.every((text) => text === TYPED), both.join("\n"));
});

await test("another app is given a shared text byte for byte, under its first line", async (page) => {
  await begin(page, "Dear Ibrāhīm: أَمَانَةٌ?\nبِسْمِ ٱللَّهِ, e\u0301 beside \u00e9.");
  // Words that are on their way to the disk go with it.
  await page.type(" The last ones.");
  await page.act("Share");
  const { name, bytes } = await device.shared();
  check(name === "Dear Ibrāhīm أَمَانَةٌ.md", `it's called ${name}`);
  check(String(bytes).endsWith("The last ones."), `it was given ${String(bytes)}`);
  check(bytes.equals(onlyText()), "it isn't the text on the disk");
  check((await page.shown()) === String(bytes), "the page isn't as it was");
  check((await page.status()) === "", await page.status());
});

await test("a message is given the words of a text, and a link's address", async (page) => {
  const lines = [
    "# To my son",
    "I made **two loaves _of rye_**, as [she](https://a.b/c) did.",
    "- أَمَانَةٌ",
  ];
  await begin(page, lines.join("\n"));
  await page.act("Share");
  const { bytes, words } = await device.shared();
  check(String(bytes) === lines.join("\n\n"), `the file has ${String(bytes)}`);
  const plain = "To my son\n\nI made two loaves of rye, as she (https://a.b/c) did.\n\n• أَمَانَةٌ";
  check(words === undefined || words === plain, `it says ${words ?? ""}`);
});

await test("a deleted text can be recovered, at once and later, byte for byte", async (page) => {
  await begin(page, TYPED);
  for (const back of [
    () => page.answer("Recover"),
    async () => {
      await page.shelf("Recently Deleted");
      await page.tapRow("Recover");
    },
  ]) {
    await page.act("Delete");
    await page.waitForStatus("Deleted");
    check(written().length === 0, written().join(" "));
    check((await page.shown()) === "", await page.shown());
    await page.expectBrowsing(true);
    await back();
    await page.expectBrowsing(false);
    await expectShown(page, TYPED);
    expectText(TYPED);
    check((await page.own()).removed.length === 0, "it's still listed as deleted");
  }
});

/** The names of the texts in the contents, without what else is said of them. */
const listed = async (page: Page) =>
  (await page.rows()).map((row) => row.replace(/ (\S+|\d+ \w+)$/u, "")).join();

await test("a swipe shows Delete beside a text, and a longer one deletes it", async (page) => {
  await begin(page, "Bread");
  await begin(page, "Shopping");
  await page.browse();
  await page.swipeRow("Bread", 90);
  check((await page.beside()).join() === "Delete", (await page.beside()).join());
  // Until it's tapped nothing is deleted, and a tap anywhere else is only a way out.
  await page.tapRow("Shopping");
  await until(page.beside, (words) => words.length === 0);
  check((await page.beside()).length === 0, "it's still in view");
  await page.expectBrowsing(true);
  check(written().length === 2, written().join(" "));

  await page.swipeRow("Bread", 90);
  await page.tapBeside();
  await page.waitForStatus("Deleted");
  check((await listed(page)) === "Shopping", await listed(page));
  check(texts().join() === "Shopping", texts().join());
  await page.answer("Recover");
  await until(page.rows, (rows) => rows.length === 2);
  check((await listed(page)) === "Shopping,Bread", await listed(page));

  // The one on the page goes from there too.
  await page.swipeRow("Shopping", 300);
  await page.waitForStatus("Deleted");
  check((await listed(page)) === "Bread", await listed(page));
  check((await page.shown()) === "", await page.shown());
  check(texts().join() === "Bread", texts().join());
});

await test("a text that's held can be shared, copied and filed from the contents", async (page) => {
  await begin(page, "Dear Ibrāhīm");
  await begin(page, "Bread");
  await page.browse();
  await page.hold("row", "Dear");
  check((await page.acts()).join() === "Share,Copy,Delete", (await page.acts()).join());
  await page.fileInNew("رسائل");
  await page.act("Copy");
  await page.waitForStatus("Copied");
  await page.expectBrowsing(true);
  check((await page.shelves()).join() === "All,رسائل", (await page.shelves()).join());
  await page.hold("row", "Dear");
  await page.act("Share");
  const { name, bytes } = await device.shared();
  check(name === "Dear Ibrāhīm.md", `it's called ${name}`);
  check(String(bytes) === "Dear Ibrāhīm", String(bytes));
  // The page has kept its own.
  check((await page.shown()) === "Bread", await page.shown());
  await page.write();
  await page.paste();
  await expectShown(page, "Dear Ibrāhīm");
});

await test("a folder is made, renamed and deleted in the contents, and its texts stay", async (page) => {
  /** What the disk says, after the app has been ended. */
  const folders = async () => {
    page.close();
    page = await device.open();
    await page.browse();
    const { texts } = await page.own();
    const kept = texts.map(({ title, folder }) => `${title}: ${folder}`);
    return [...(await page.shelves()), ...kept].join();
  };
  await begin(page, "Bread");
  await page.browse();
  await page.makeFolder("Letters");
  await until(page.rows, (rows) => rows.length === 0);
  check((await page.rows()).length === 0, "it doesn't show what's in the new folder");
  let now = await folders();
  check(now === "All,Letters,Bread: null", now);

  await page.shelf("Letters");
  await begin(page, "Dear Yusuf");
  await page.browse();
  await page.hold("folder", "Letters");
  await page.rename("رسائل");
  await until(page.shelves, (names) => names.includes("رسائل"));
  now = await folders();
  check(now === "All,رسائل,Dear Yusuf: رسائل,Bread: null", now);

  const deleted = async () => {
    await page.hold("folder", "رسائل");
    await page.act("Delete");
    await page.waitForStatus("Folder deleted");
  };
  await deleted();
  await page.answer("Undo");
  await until(page.shelves, (names) => names.length === 2);
  now = await folders();
  check(now === "All,رسائل,Dear Yusuf: رسائل,Bread: null", now);
  await deleted();
  now = await folders();
  check(now === "Dear Yusuf: null,Bread: null", now);
});

await test("a search is still there on the way back from a text that it found", async (page) => {
  await begin(page, "Dear Yusuf,\nthe oven is mended.");
  await begin(page, "Bread");
  await page.browse();
  await page.search("oven");
  await page.tapRow("Dear Yusuf");
  await page.expectBrowsing(false);
  await page.writeOn();
  await page.type(" Come soon.");
  await page.waitForSaved();
  await page.browse();
  const rows = await until(page.rows, (now) => now[0]?.includes("Come soon") === true);
  check(rows.length === 1 && rows[0]?.includes("mended. Come soon.") === true, rows.join());
  // Whoever begins a new text is done with it.
  await page.write();
  await page.browse();
  check((await page.rows()).length === 2, (await page.rows()).join());
});

await test("words that can't be saved stay on the page, and it says so until they are", async (page) => {
  await begin(page, "Another text.");
  await begin(page, "First.");
  const folder = (written()[0] as string).replace(/\/[^/]+$/, "");
  device.shell(`chmod 500 '${folder}'`);
  try {
    await page.type(" Second.");
    await page.waitForStatus("Not saved");
    check(texts()[1] === "First.", texts().join());
    // Neither a new page nor another text takes them away. Both lead back to them.
    for (const elsewhere of [page.takePen, () => page.tapRow("Another text.")]) {
      await page.browse();
      await elsewhere();
      await page.expectBrowsing(false);
      check((await page.shown()) === "First. Second.", await page.shown());
    }
    check((await page.status()).startsWith("Not saved"), await page.status());
  } finally {
    device.shell(`chmod 700 '${folder}'`);
  }
  await page.answer("Try again");
  await page.waitForSaved();
  check(texts()[1] === "First. Second.", texts().join());
  check((await page.status()) === "", await page.status());
});

await test("undo and redo work from the sheet, and what they leave is saved", async (page) => {
  await begin(page, "one");
  await wait(600);
  await page.type(" two");
  await page.waitForSaved();
  // It stays open for these, so that one sees what they do, and does it again.
  for (const [step, left] of [
    ["Undo", "one"],
    ["Redo", "one two"],
  ] as const) {
    await page.act(step);
    await expectShown(page, left);
    await until(texts, ([text]) => text === left);
    expectText(left);
  }
  await page.putAway();
});

await test("only the paragraph being written is lit, until the pen is down", async (page) => {
  /** What is set back on the page. */
  const dim = () =>
    page.evaluate<string[]>(`[...document.querySelectorAll('.cm-line:has(.cm-zuhd-dim)')]
      .map((line) => line.textContent).filter(Boolean)`);
  await begin(page, "She baked it.\nAnd we ate");
  check((await dim()).join() === "She baked it.", (await dim()).join());
  const whole = async () => {
    const still = await until(dim, (lines) => lines.length === 0);
    check(still.length === 0, still.join());
  };
  await page.rest();
  await whole();
  // And while it's being chosen, so that one sees what it does.
  for (const [value, there] of [
    ["Sentence", true],
    ["Off", false],
    ["Paragraph", true],
  ] as const) {
    await page.set("lit", value);
    const now = await until(dim, (lines) => lines.length > 0 === there);
    check(now.length > 0 === there, `${value}: ${now.join()}`);
  }
  await page.putAway();
  await whole();
});

await test("the page and the caret keep their place while Arabic is typed", async (page) => {
  /** Where the caret stands on the screen, how tall it is, and how far down the page has gone. */
  const place = () =>
    page.evaluate<[top: number, height: number, gone: number]>(`(async () => {
      for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
      const { top, height } = document.querySelector('.cm-cursor-primary').getBoundingClientRect();
      return [top, height, document.querySelector('.cm-scroller').scrollTop];
    })()`);
  await begin(page, Array.from({ length: 14 }, (_, i) => `Line ${i}`).join("\n"));
  check((await place())[2] > 0, "the page isn't long enough");
  for (const paragraph of ["الصبر ضِيَاءٌ من", "She said ضِيَاءٌ too"]) {
    const [first = "", ...letters] = paragraph;
    await page.type(`\n${first}`);
    const before = await place();
    for (const letter of letters) {
      await page.type(letter);
      const now = await place();
      const moved = now.map((at, i) => Math.abs(at - (before[i] ?? 0)));
      check(
        // It's held to within a pixel, so it can be one too high and then nearly one too low
        // (caret.ts). A first vowel makes room for itself among Latin letters.
        moved.every((by, i) => by <= (i === 1 ? 0 : 2)),
        `with ${letter} of ${paragraph} it went from ${before.join(", ")} to ${now.join(", ")}`,
      );
    }
  }
});

await test("the letters of transliteration lie over the keyboard, if one asks for them", async (page) => {
  const row = () => page.evaluate<boolean>("!!document.querySelector('.letters')");
  await begin(page, "al-");
  check(!(await row()), "they're there unasked");
  await page.set("transliteration", "On");
  await page.putAway();
  check(!(await row()), "they're there without the keyboard");
  await page.writeOn();
  await page.type("T");
  await page.letter("ṭ");
  await page.type("abari");
  await page.letter("ī");
  await page.type("’s ");
  await page.letter("ʿ");
  await page.type("ilm");
  const text = "al-Ṭabarī’s ʿilm";
  await expectShown(page, text);
  await page.expectWriting(true);
  await page.waitForSaved();
  expectText(text);
  // The smallest phone, and the largest type.
  await page.evaluate("window.bismillahTest.size(2.6)");
  await device.resize?.(320, SCREEN.height);
  const fits = await page.evaluate<boolean>(
    `[...document.querySelectorAll('.letters, .letters button')]
      .every(({ scrollWidth, clientWidth }) => scrollWidth <= clientWidth)`,
  );
  check(fits, "they're wider than the screen");
});

await test("a title, bold words and a list need no Markdown from their writer", async (page) => {
  const lit = async (...formats: string[]) => {
    const now = await page.formats();
    check(now.join() === formats.join(), `lit is ${now.join(", ") || "nothing"}`);
  };
  await page.write();
  await page.format("Title");
  await page.type("Bread");
  await lit("Title");
  await page.type("\nShe made ");
  await lit();
  await page.format("Bold");
  await page.type("two loaves ");
  await page.format("Italic");
  await page.type("of rye");
  await lit("Bold", "Italic");
  // It's only on the page so far, and an app that's killed now would lose no word.
  await expectShown(page, "# Bread\n\nShe made two loaves of rye");
  await page.format("Italic");
  await page.format("Bold");
  await lit();
  await page.type(" in the morning.\n");
  await page.format("List");
  await page.type("Flour\nSalt");
  await lit("List");
  await page.waitForSaved();
  const text = "# Bread\n\nShe made **two loaves _of rye_** in the morning.\n\n- Flour\n- Salt";
  expectText(text);
  // An empty item ends the list, and what comes after it is no part of the last one.
  await page.type("\n\nTea");
  await lit();
  await expectShown(page, `${text}\n\nTea`);
  await page.format("List");
  await page.format("Heading");
  await page.waitForSaved();
  await expectShown(page, `${text}\n\n## Tea`);
  await page.rest();
  check((await page.formats()).length === 0, "the formats are there with the pen down");
});

await test("bold words are bold in the file, whatever ends them", async (page) => {
  await begin(page, "One.\nTwo ");
  await page.format("Bold");
  await page.type("more");
  await page.writeAt("One.");
  await expectShown(page, "One.\n\nTwo **more**");
  await page.writeOn();
  await page.type(" and ");
  await page.format("Italic");
  await page.type("أَمَانَةٌ");
  await page.rest();
  await expectShown(page, "One.\n\nTwo **more** and _أَمَانَةٌ_");
  await page.writeOn();
  await page.type("\n");
  await page.format("Bold");
  await page.type("Three");
  // The app goes out of sight, and may be killed there.
  await page.evaluate(`(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  })()`);
  await page.waitForSaved();
  expectText("One.\n\nTwo **more** and _أَمَانَةٌ_\n\n**Three**");
});

await test("bold words stay bold as they're changed, and leave none of their marks", async (page) => {
  await begin(page, "I made ");
  await page.format("Bold");
  await page.type("two loavess");
  await page.format("Bold");
  // The marks are written by now, and Backspace is for the letter before them.
  await page.type("\b");
  await expectShown(page, "I made **two loaves**");
  await page.type("\b\b\b\b\b\b");
  await page.type("buns\nBread");
  await expectShown(page, "I made **two buns**\n\nBread");
  // Markdown can't read these with the space in them, so they're mended once the pen is down.
  await page.format("Bold");
  await page.type(" and tea");
  await page.format("Bold");
  await page.type("\b\b\b");
  await expectShown(page, "I made **two buns**\n\nBread **and **");
  await page.rest();
  await page.waitForSaved();
  expectText("I made **two buns**\n\nBread **and** ");
});

await test("a press that misses a button, or meets one that's off, leaves the keyboard", async (page) => {
  const text = "It says `amana` here.";
  await begin(page, text);
  await page.writeAt("amana");
  await page.pressBeside();
  await page.expectWriting(true);
  // Words in code can't be bold.
  await page.format("Bold");
  await page.expectWriting(true);
  check((await page.formats()).length === 0, `lit is ${(await page.formats()).join(", ")}`);
  await page.type("a");
  await expectShown(page, text.replace("amana", "aamana"));
});

await test("a print that arrives while writing waits for the words to be saved", async (page) => {
  const frames = print(VOCALISED, 1, "نص.md", "whole");
  await page.write();
  await page.type("Half a sent");
  await page.feed(frames);
  await page.waitForStatus("Exact, ");
  check((await page.name()) === "نص", await page.name());
  expectText("Half a sent");
  check((await page.shown()) === VOCALISED.toString(), await page.shown());
});

// Where a window is as large as we say, it can stand for a keyboard and for other phones.
const resize = device.resize?.bind(device);
if (resize) {
  await test("the line being written stays above the keyboard", async (page) => {
    await begin(page, Array.from({ length: 24 }, (_, i) => `Line ${i}`).join("\n"));
    await page.rest();
    // A tap on the lowest line in view, and then the keyboard.
    const tapped = await page.evaluate<string>(`(() => {
      const foot = document.querySelector('.cm-scroller').getBoundingClientRect().bottom;
      const line = [...document.querySelectorAll('.cm-line')]
        .filter((l) => l.textContent && l.getBoundingClientRect().bottom < foot).at(-1);
      document.querySelector('.cm-content').focus();
      getSelection().collapse(line.firstChild, 2);
      return line.textContent;
    })()`);
    await wait(150);
    const { width, height } = SCREEN;
    await resize(width, height - 336);
    const place = await page.evaluate<{ top: number; bottom: number; foot: number }>(`(() => {
      const line = [...document.querySelectorAll('.cm-line')]
        .find((l) => l.textContent === ${JSON.stringify(tapped)});
      const { top, bottom } = line.getBoundingClientRect();
      return { top, bottom, foot: innerHeight };
    })()`);
    check(place.top >= 0 && place.bottom <= place.foot, `${tapped}: ${JSON.stringify(place)}`);
    // Android's back gesture leaves the page the focus and takes the keyboard.
    await resize(width, height);
    await page.expectWriting(false);
  });

  await test("a line that's tapped stays there as one writes in it, until the text needs the room", async (page) => {
    await begin(page, Array.from({ length: 24 }, (_, i) => `Line ${i}.`).join("\n"));
    const { width, height } = SCREEN;
    const caret = () =>
      page.evaluate<{ top: number; page: number }>(`(async () => {
        for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
        const { top, height } = document.querySelector('.cm-scroller').getBoundingClientRect();
        const caret = document.querySelector('.cm-cursor-primary').getBoundingClientRect();
        return { top: caret.top - top, page: height };
      })()`);
    // The first line that's wholly in view, and the last.
    for (const at of [0, -1]) {
      await page.rest();
      await resize(width, height - 336);
      const seen = await page.evaluate<string[]>(`(() => {
        const page = document.querySelector('.cm-scroller').getBoundingClientRect();
        return [...document.querySelectorAll('.cm-line')].filter((l) => {
          const { top, bottom } = l.getBoundingClientRect();
          return l.textContent && top > page.top + 14 && bottom < page.bottom;
        }).map((l) => l.textContent);
      })()`);
      const line = seen.at(at) ?? "";
      await page.writeAt(line);
      const before = await caret();
      await page.type("So ");
      const after = await caret();
      check(
        Math.abs(after.top - before.top) <= 1,
        `${line} went from ${before.top} to ${after.top}`,
      );
      // New lines go down as far as typewriter scrolling lets them, or stay where this one was.
      await page.type("on.\nAnd\non\nand\non\n");
      const { top, page: tall } = await caret();
      const usual = Math.max(0.42 * tall, before.top);
      check(Math.abs(top - usual) <= 2, `from ${before.top} it's at ${top}, not ${usual}`);
      await resize(width, height);
    }
  });

  await test("the formats fit over the keyboard, and the line being written stays", async (page) => {
    const { width, height } = SCREEN;
    await begin(page, Array.from({ length: 24 }, (_, i) => `Line ${i}.`).join("\n"));
    await resize(width, height - 336);
    const line = () =>
      page.evaluate<number>(`(async () => {
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
        return document.querySelector('.cm-cursor-primary').getBoundingClientRect().top;
      })()`);
    await page.type(" More");
    const before = await line();
    await page.format("Bold");
    const after = await line();
    check(Math.abs(after - before) <= 1, `the line went from ${before} to ${after}`);
    // The smallest phone, and the largest type.
    await page.evaluate("window.bismillahTest.size(2.6)");
    await resize(320, height - 336);
    const over = await page.evaluate<string[]>(`(() => {
      const row = [...document.querySelectorAll('.formats button')];
      const places = row.map((button) => button.firstElementChild.getBoundingClientRect());
      return row
        .filter((_, at) => places[at].right + 8 > (places[at + 1]?.left ?? innerWidth - 8))
        .map((button) => button.getAttribute('aria-label'));
    })()`);
    check(over.length === 0, `these are too wide: ${over.join(", ")}`);
    // A phone on its side has no room for a row of their own.
    for (const size of [1, 1.5]) {
      await resize(width, height);
      await page.evaluate(`window.bismillahTest.size(${size})`);
      await line();
      await resize(640, 122);
      await line();
      const side = await page.evaluate<[string, number][]>(`(() => {
        const box = (part) => document.querySelector(part).getBoundingClientRect();
        const [first, last] = ['first', 'last'].map((which) =>
          box('.formats button:' + which + '-child span'));
        const caret = box('.cm-cursor-primary');
        return [
          ['the line over the page', box('.top').bottom], ['the caret', caret.top],
          ['its end', caret.bottom], ['the keyboard', innerHeight],
          ['Aa', box('.top .format').right], ['the first', first.left],
          ['the last', last.right], ['Done', box('.top .done').left],
        ];
      })()`);
      const over = side.filter(([, at], i) => i % 2 === 0 && at > (side[i + 1]?.[1] ?? 0));
      check(over.length === 0, `at ${size}: ${JSON.stringify(side)}`);
    }
    await resize(width, height);
  });

  await test("nothing is wider than the screen, on any phone and at any size", async (page) => {
    /** What can be dragged sideways, all the way down the page, and whether all of it can, down. */
    const sideways = () =>
      page.evaluate<string[]>(`(async () => {
        const found = [];
        const boxes = ['.top', '.cm-scroller', '.contents', '.contents .list', '.sheet', '.sheet .list'];
        const look = () => {
          const { scrollHeight, clientHeight } = document.documentElement;
          if (scrollHeight > clientHeight) found.push('page, down');
          for (const box of [document.documentElement, ...boxes.map((b) => document.querySelector(b))])
            if (box && box.scrollWidth > box.clientWidth) found.push(box.className || 'page');
        };
        const page = document.querySelector('.cm-scroller');
        for (page.scrollTop = 0; ; page.scrollTop += page.clientHeight) {
          await new Promise((done) => requestAnimationFrame(() => setTimeout(done, 30)));
          look();
          if (page.scrollTop + page.clientHeight >= page.scrollHeight - 1) break;
        }
        return [...new Set(found)];
      })()`);
    const long = "A title with noplaceinitwhereitcouldbebrokenintolines, and no end";
    await begin(page, long);
    await page.fileInNew("Letterswhichtheynevergotfromanybodyatall");
    await page.putAway();
    const specimen = readFileSync(new URL("../../docs/specimen.md", import.meta.url));
    await page.feed(print(specimen, 3, `${long}/specimen.md`, "whole"));
    const stay = () => Promise.resolve();
    // The smallest and the largest that a phone's owner can choose, and two between.
    for (const size of [0.82, 1, 1.5, 2.6]) {
      await page.evaluate(`window.bismillahTest.size(${size})`);
      for (const width of [320, 430]) {
        await resize(width, SCREEN.height);
        const found = await sideways();
        check(found.length === 0, `type of ${size}, ${width} wide: ${found.join(", ")}`);
      }
      await resize(320, SCREEN.height);
      for (const [what, open, close] of [
        ["the contents", () => page.browse(), stay],
        ["a text aside", () => page.swipeRow("A title", 90), () => page.tapRow("A title")],
        ["a held text", () => page.hold("row", "A title"), () => page.putAway()],
        ["a held folder", () => page.hold("folder", "Letters"), () => page.putAway()],
        ["the contents again", stay, () => page.openText("specimen")],
        ["the sheet", () => page.more(), () => page.putAway()],
      ] as const) {
        await open();
        const found = await sideways();
        check(found.length === 0, `${what}, with type of ${size}: ${found.join(", ")}`);
        await close();
      }
    }
  });
}

const [swipe, back, clock, place] = [
  device.swipe?.bind(device),
  device.back?.bind(device),
  device.clock?.bind(device),
  device.place?.bind(device),
];
if (swipe && back && clock && place) {
  await test("the way back goes one step at a time", async (page) => {
    await begin(page, "She baked it.");
    await page.rest();
    await page.more();
    await back();
    await page.expectSheet(false);
    await back();
    await page.expectBrowsing(true);
    await page.search("nothing like it");
    await back();
    check((await until(page.rows, (rows) => rows.length === 1)).length === 1, "it still searches");
    await page.pair();
    await back();
    await page.expectSheet(false);
    await page.expectBrowsing(true);
    // From there it's Android's again, and leaves the app.
    const hidden = () => page.evaluate<boolean>("document.hidden");
    check(!(await hidden()), "it left the app too early");
    await back();
    check(await until(hidden, Boolean), "it can't leave the app");
  });

  await test("a finger pulls the sheet down, and still scrolls what's in it", async (page) => {
    await begin(page, "She baked it.");
    await page.rest();
    const by = async (down: number, on: ".list" | ".grip" = ".list") => {
      const from = await page.evaluate<Point>(`(() => {
        const it = document.querySelector('.sheet ${on}').getBoundingClientRect();
        return { x: it.x + it.width / 2, y: it.y + it.height / 2 };
      })()`);
      await swipe(page, from, { x: from.x, y: from.y + down });
    };
    await page.more();
    // Not far enough, and it isn't a tap either.
    await by(40);
    await page.expectSheet(true);
    await by(160);
    await page.expectSheet(false);

    // On a smaller phone it holds more than there's room for.
    await page.more();
    await page.evaluate("void (document.querySelector('.sheet').style.maxBlockSize = '260px')");
    /** Where the list is once it has come to rest: how far a push takes it depends on how busy the
     * phone is. */
    const top = () =>
      page.evaluate<number>(`(async () => {
        const list = document.querySelector('.sheet .list');
        for (let at = -1; at !== list.scrollTop;) {
          at = list.scrollTop;
          await new Promise((done) => setTimeout(done, 200));
        }
        return list.scrollTop;
      })()`);
    await by(-100);
    const gone = await top();
    check(gone > 0, "the list doesn't scroll");
    await by(100);
    check((await top()) < gone, "the list doesn't scroll back");
    await page.expectSheet(true);
    await page.evaluate("void (document.querySelector('.sheet .list').scrollTop = 0)");
    await by(-100);
    check((await top()) > 0, "the list doesn't scroll again");
    await by(160, ".grip");
    await page.expectSheet(false);
    check((await page.shown()) === "She baked it.", await page.shown());
  });

  await test("a finger brings the contents in from the side, and a text there gives way", async (page) => {
    await begin(page, `She baked it.\n${"And we ate it.\n".repeat(30)}`);
    await page.rest();
    const { width } = await page.evaluate<{ width: number }>("({ width: innerWidth })");
    // Not from the edge, it's the page's own.
    await swipe(page, { x: width / 3, y: 300 }, { x: width - 20, y: 320 });
    await page.expectBrowsing(false);
    await swipe(page, { x: 2, y: 300 }, { x: width - 40, y: 320 });
    await page.expectBrowsing(true);
    const { y } = await page.evaluate<Point>(`(() => {
      const { x, y, height } = document.querySelector('.contents .row').getBoundingClientRect();
      return { x, y: y + height / 2 };
    })()`);
    await swipe(page, { x: width - 60, y }, { x: width - 160, y: y + 5 });
    check((await page.beside()).join() === "Delete", (await page.beside()).join());
    await page.expectBrowsing(true);
    await swipe(page, { x: width - 120, y }, { x: 20, y: y + 5 });
    await page.waitForStatus("Deleted");
    check(written().length === 0, written().join(" "));
  });

  await test("the phone's clock goes while one writes, and no line moves for it", async (page) => {
    await begin(page, "She baked it.");
    await page.rest();
    check(await until(clock, Boolean), "it isn't there");
    const [, before] = await place(page, "She");
    await page.writeAt("baked");
    check(!(await until(clock, (seen) => !seen)), "it's still there");
    await wait(500);
    const [, now] = await place(page, "She");
    check(now === before, `the line was at ${before} and is at ${now}`);
    await page.rest();
    check(await until(clock, Boolean), "it doesn't come back");
    const [, after] = await place(page, "She");
    check(after === before, `the line was at ${before} and ended up at ${after}`);
  });
}

const enlarge = device.enlarge?.bind(device);
if (enlarge) {
  await test("the page grows with the phone's type while it's open, and the rest by half", async (page) => {
    await begin(page, "She baked it.");
    await page.format("Bold");
    const sizes = () =>
      page.evaluate<[text: number, formats: number]>(`['.cm-line', '.formats'].map((part) =>
        parseFloat(getComputedStyle(document.querySelector(part)).fontSize))`);
    const [text, formats] = await sizes();
    try {
      enlarge(2);
      const [grown, around] = await until(sizes, ([now]) => now > text);
      check(grown === 2 * text, `the text went from ${text} to ${grown}`);
      check(
        around > formats && around <= 1.5 * formats,
        `the row went from ${formats} to ${around}`,
      );
      // It's the same page, and the pen is still on it.
      await page.type(" And we ate it.");
      await page.format("Bold");
      await expectShown(page, "She baked it. **And we ate it.**");
    } finally {
      enlarge(1);
    }
    const [back] = await until(sizes, ([now]) => now === text);
    check(back === text, `the text went back to ${back}`);
  });
}

/** Chooses the second word of a line and drags the choice on over the third, as a finger does with
 * Android's handles. The next thing can follow at once: through the menu itself (below) it's too
 * late here to come while CodeMirror still waits for more of the drag. */
async function drag(page: Page, line: number): Promise<void> {
  for (const words of [1, 2]) {
    await page.evaluate(`(() => {
      const lines = [...document.querySelectorAll('.cm-line')].filter((each) => each.textContent.trim());
      const spaces = [...lines[${line}].textContent.matchAll(/ /g)].map((space) => space.index);
      const at = (place) => {
        const texts = document.createTreeWalker(lines[${line}], NodeFilter.SHOW_TEXT);
        while (texts.nextNode()) {
          if (place <= texts.currentNode.length) return [texts.currentNode, place];
          place -= texts.currentNode.length;
        }
      };
      getSelection().setBaseAndExtent(...at(spaces[0] + 1), ...at(spaces[${words}]));
    })()`);
    await wait(100);
  }
}

/** What the menu's entry tells the page. */
const pick = (page: Page, entry: "cut" | "paste") =>
  page.evaluate(`(() => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', '7');
    document.querySelector('.cm-content').dispatchEvent(
      new ClipboardEvent('${entry}', { clipboardData, bubbles: true, cancelable: true }));
  })()`);

for (const [script, words, typed] of [
  ["Latin", "one two three four.", "XY"],
  ["Arabic", "بسم الله الرحمن الرحيم.", "سص"],
] as const) {
  await test(`what follows a choice made with the handles goes in its place, in ${script}`, async (page) => {
    await begin(page, `${words}\n${words}\n${words}\n${words}`);
    const acts = [
      () => pick(page, "cut"),
      () => pick(page, "paste"),
      () => page.format("Bold"),
      () => Promise.resolve(),
    ];
    for (const [line, act] of acts.entries()) {
      await drag(page, line);
      await act();
      await page.type(typed);
      // Longer than CodeMirror waits, so that every line begins afresh.
      await wait(1200);
    }
    const [first, , , last] = words.split(" ");
    const text = [typed, `7${typed}`, `**${typed}**`, typed]
      .map((put) => `${first} ${put} ${last}`)
      .join("\n\n");
    await expectShown(page, text);
    await page.waitForSaved();
    expectText(text);
  });
}

const menu = device.menu?.bind(device);
if (menu) {
  await test("Android's own menu copies, pastes and chooses all, each in its place", async (page) => {
    await begin(page, "She baked **warm** loaves.\nAnd we ate them.");
    await menu(page, "loaves", "Copy");
    await page.type(" again");
    await menu(page, "them", "Paste");
    await page.type("!");
    const both = "She baked **warm** loaves again.\n\nAnd we ate loaves!.";
    await expectShown(page, both);
    await page.waitForSaved();
    expectText(both);
    await menu(page, "baked", "Select all");
    await page.type("x");
    await expectShown(page, "x");
    await page.waitForSaved();
    expectText("x");
  });

  await test("a word and the whole of a received text can be copied from it", async (page) => {
    const text = "She baked it.\n\n| Day | Loaves |\n| --- | --- |\n| Monday | two |";
    await page.feed(print(Buffer.from(text), 1, "bread.md", "whole"));
    for (const [picks, copied] of [
      [["Copy"], "baked"],
      [["Select all", "Copy"], text],
    ] as const) {
      // It's on the page to begin with, and then one of the others.
      if ((await page.shown()) !== text) await page.openText("bread");
      await menu(page, "baked", ...picks);
      await page.write();
      await page.paste();
      await expectShown(page, copied);
    }
  });
}

// Last, because they leave the emulator with the suite's keyboard until the end.
const keyboard = device.keyboard?.bind(device);
if (keyboard) {
  /** What a keyboard hands over is on a busy phone's page a moment later. */
  const expectWritten = async (page: Page, text: string): Promise<void> => {
    await expectShown(page, text);
    await page.waitForSaved();
    expectText(text);
  };
  /** Whether the letters come through Chrome's EditContext, as in WebViews from 126 on. Below that
   * an Enter that comes with letters is only a line break (ARCHITECTURE.md §12.5). */
  const isNew = (page: Page) =>
    page.evaluate<boolean>("!!document.querySelector('.cm-content').editContext");

  await test("words that a keyboard holds open are on the disk as they were typed", async (page) => {
    const keys = await keyboard();
    await page.write();
    await keys.words(TYPED);
    await expectWritten(page, TYPED);
  });

  await test("a keyboard corrects a word, unless its writer put marks in it", async (page) => {
    const keys = await keyboard();
    await page.write();
    for (const [word, instead] of [
      ["teh", "the"],
      ["الصَّبْرُ", "الصبر"],
      ["Ṭabarī", "Tabari"],
      ["dont", "don't"],
    ] as const) {
      await keys.corrects(word, instead);
      // Others hear from the page what became of their word before they go on. This one doesn't.
      await until(page.shown, (text) => text.endsWith(" "));
    }
    await expectWritten(page, "the الصَّبْرُ Ṭabarī don’t ");
  });

  await test("Return does what it always does when it corrects a word as well", async (page) => {
    const keys = await keyboard();
    await page.write();
    await page.format("List");
    await keys.corrects("salt", "Salt", "\n");
    await until(page.shown, (text) => text.includes("Salt\n"));
    await keys.words("Tea ");
    await page.format("Bold");
    await keys.corrects("teh", "the", "\n");
    await until(page.shown, (text) => /the(?:\*\*)?\n/.test(text));
    await keys.words("end");
    await page.waitForSaved();
    if (await isNew(page)) expectText("- Salt\n- Tea **the**\n- end");
    else check(/Salt\n+(?:- )?Tea \*\*the/.test(String(onlyText())), String(onlyText()));
  });

  await test("a letter of the row goes into a word that a keyboard holds open", async (page) => {
    const keys = await keyboard();
    await begin(page, "al-");
    await page.set("transliteration", "On");
    await page.putAway();
    await page.writeOn();
    await keys.opens("Ah");
    await page.letter("ḥ");
    await keys.goesOn("mad");
    await keys.words(", Muh");
    await keys.takesUp("Muh");
    await page.letter("ḥ");
    await keys.goesOn("ammad");
    await expectWritten(page, "al-Aḥmad, Muḥammad");
  });

  await test("a format leaves the word that a keyboard holds open as it is, and so does Done", async (page) => {
    const keys = await keyboard();
    await page.write();
    await keys.opens("Bre");
    await page.format("Title");
    await keys.goesOn("ad");
    await keys.words("\nFl");
    await keys.takesUp("Fl");
    await page.format("List");
    await keys.goesOn("our");
    await keys.words(" ");
    await page.format("Bold");
    await keys.opens("and");
    await page.format("Bold");
    await keys.goesOn("s");
    await keys.opens("alt");
    await page.rest();
    await expectWritten(page, "# Bread\n\n- Flour **and**salt");
  });

  await test("a keyboard still knows its place after a dash", async (page) => {
    const keys = await keyboard();
    await page.write();
    await keys.letters("so -- sure---and");
    await expectWritten(page, "so – sure—and");
  });

  await test("no key is lost when a busy phone hands over many at once", async (page) => {
    const keys = await keyboard();
    await page.write();
    await keys.atOnce("كَتَبَ\nthree\n- four\nfive");
    await until(page.shown, (text) => text.endsWith("five"));
    await page.waitForSaved();
    if (await isNew(page)) {
      expectText("كَتَبَ\n\nthree\n\n- four\n- five");
      return;
    }
    // Otherwise it's the words that count.
    const words = String(onlyText()).split(/\n+(?:- )?/);
    check(words.join(" ") === "كَتَبَ three four five", words.join(" "));
  });
}

await finish();
