/**
 * Writing on the phone (mobile/PLAN.md, M5): what's typed into the debug app, compared byte
 * for byte with the file it becomes.
 *
 *   pnpm mobile:host    on this computer, without Android's tools
 *   pnpm mobile:test    on the emulator
 */
import { type Page, SCREEN, until, wait } from "./device.ts";
import { BOM_CRLF, print, VOCALISED } from "./frames.ts";
import { check, device, expectStored, files, finish, sha256, stored, test } from "./suite.ts";

const written = () => files("-path '*/writing/*.md' -type f");
const read = (path: string) => device.shell(`cat '${path}'`);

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
  await page.tapEnd("New");
  await page.type(text);
  await page.waitForSaving("Saved");
}

// Marks in the order they were typed, a decomposed letter, IJMES, and Uthmani signs.
const TYPED =
  "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ and أَمَانَةٌ in one line, al-Ṭabarī’s ʿilm, e\u0301 beside \u00e9, ذَٰلِكَ ٱلْكِتَٰبُ لَا رَيْبَ ۛ فِيهِ";

await test("vocalised Arabic is on the disk as it was typed", async (page) => {
  await begin(page, TYPED);
  expectText(TYPED);
  check((await page.shown()) === TYPED, await page.shown());
});

await test("a page nothing is written on leaves nothing behind", async (page) => {
  await page.waitForStatus("Tap the page to write.");
  await page.tapEnd("New");
  await page.tapEnd("Done");
  await wait(600);
  check(written().length === 0, written().join(" "));
  check((await page.saving()) === "", await page.saving());
});

await test("the app comes back to the text and to the place in it", async (page) => {
  const lines = Array.from({ length: 40 }, (_, i) => `Line ${i} of the letter`);
  await begin(page, lines.join("\n"));
  await page.tapEnd("Done");
  const top = () =>
    page.evaluate<string>(`(() => {
      const box = document.querySelector('.cm-scroller').getBoundingClientRect();
      const lines = [...document.querySelectorAll('.cm-line')].filter((l) => l.textContent);
      return lines.find((l) => l.getBoundingClientRect().bottom > box.top + 4)?.textContent ?? '';
    })()`);
  const before = await top();
  check(/Line [1-9]/.test(before), `it isn't scrolled: ${before}`);
  // The place is written once the pen is down.
  await until(
    () => device.shell("cat $(find . -name place.json) /dev/null").toString(),
    (json) => /"top":[1-9]/.test(json),
  );
  const text = await page.shown();
  await device.kill();
  page = await device.open();
  await page.waitForSaving("Saved");
  check((await page.shown()) === text, "it isn't the same text");
  const after = await until(top, (line) => line === before);
  check(after === before, `it was at “${before}” and is at “${after}”`);
});

await test("an app that's killed while writing keeps what it called saved", async (page) => {
  await begin(page, "These words were saved.");
  const saved = onlyText();
  await page.type(" And these were on their way");
  await device.kill();
  const halves = files("-path '*/writing/*' -name '*.part'");
  page = await device.open();
  await page.waitForSaving("Saved");
  const kept = onlyText();
  check(kept.subarray(0, saved.length).equals(saved), String(kept));
  check((await page.shown()) === kept.toString(), await page.shown());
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
  await page.openSheet();
  await page.tapRow("Edit a copy");
  await page.waitForStatus("Your copy of Letters/a.md.");
  await page.tapWords("line one");
  await page.type("Mine: ");
  await page.waitForSaving("Saved");
  const mine = () => String(onlyText());
  check(mine() === "\ufeffMine: line one\r\nline two\r\n", JSON.stringify(mine()));
  expectStored(BOM_CRLF, []);

  // The stick prints a newer version of it. That's another text, and the copy stays.
  const newer = Buffer.from("line one, better\r\n");
  await page.feed(print(newer, 1, "Letters/a.md", "whole"));
  check(mine() === "\ufeffMine: line one\r\nline two\r\n", JSON.stringify(mine()));
  expectStored(newer, stored());
  const { texts } = await page.own();
  check(texts[0]?.copy_of?.digest === sha256(BOM_CRLF), JSON.stringify(texts));
  await page.waitForStatus("Letters/a.md. Exact, ");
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
  await page.openSheet();
  await page.tapRow("Edit a copy");
  await page.waitForStatus("Your copy of bread.md.");
  for (const [words, more] of [
    ["every", "nearly "],
    // Drawn as a table, which holds none of its source.
    ["two", "thirty-"],
    // Its marks come back into sight around it.
    ["long", "very "],
  ] as const) {
    await page.tapWords(words);
    await page.type(more);
    await until(page.shown, (text) => text.includes(more + words));
    check((await page.shown()).includes(more + words), await page.shown());
    await page.tapEnd("Done");
    await wait(700);
  }
  await page.waitForSaving("Saved");
  expectText(await page.shown());
});

await test("the whole text can be copied, and pasted again byte for byte", async (page) => {
  await begin(page, TYPED);
  await page.openSheet();
  await page.tapRow("Copy the whole text");
  await page.waitForStatus("The whole text is copied.");
  await page.tapEnd("New");
  await page.paste();
  await until(page.shown, (text) => text === TYPED);
  await until(written, (all) => all.length === 2);
  const both = written();
  check(both.length === 2, both.join(" "));
  for (const path of both) check(String(read(path)) === TYPED, String(read(path)));
});

await test("a removed text can be put back, byte for byte", async (page) => {
  await begin(page, TYPED);
  await page.openSheet();
  await page.tapRow("Remove this text");
  await page.waitForStatus("Removed.");
  check(written().length === 0, written().join(" "));
  check((await page.shown()) === "", await page.shown());
  await page.openSheet();
  await page.tapRow("Put back");
  await until(page.shown, (text) => text === TYPED);
  expectText(TYPED);
  check((await page.own()).removed.length === 0, "it's still listed as removed");
});

await test("words that can't be saved stay on the page, and it says so until they are", async (page) => {
  await begin(page, "First.");
  const folder = (written()[0] as string).replace(/\/[^/]+$/, "");
  device.shell(`chmod 500 '${folder}'`);
  try {
    await page.type(" Second.");
    await page.waitForStatus("Not saved");
    expectText("First.");
    // Neither a new page nor another text takes these away.
    await page.tapEnd("Done");
    await wait(700);
    await page.tapEnd("New");
    await page.openSheet();
    await page.tapRow("Show the sample");
    check((await page.shown()) === "First. Second.", await page.shown());
    check((await page.status()).startsWith("Not saved"), await page.status());
  } finally {
    device.shell(`chmod 700 '${folder}'`);
  }
  // Opening Search tries again, and so does the next letter.
  await page.openSheet();
  await page.waitForSaving("Saved");
  expectText("First. Second.");
});

await test("undo and redo work from the sheet, and what they leave is saved", async (page) => {
  await begin(page, "one");
  await wait(600);
  await page.type(" two");
  await page.waitForSaving("Saved");
  await page.openSheet();
  await page.tapRow("Undo");
  await until(page.shown, (text) => text === "one");
  await page.waitForSaving("Saved");
  await until(
    () => String(onlyText()),
    (text) => text === "one",
  );
  expectText("one");
  await page.openSheet();
  await page.tapRow("Redo");
  await until(
    () => String(onlyText()),
    (text) => text === "one two",
  );
  expectText("one two");
});

await test("a print that arrives while writing waits for the words to be saved", async (page) => {
  const frames = print(VOCALISED, 1, "نص.md", "whole");
  await page.tapEnd("New");
  await page.type("Half a sent");
  await page.feed(frames);
  await page.waitForStatus("نص.md. Exact, ");
  expectText("Half a sent");
  check((await page.shown()) === VOCALISED.toString(), await page.shown());
});

// Where a window is as large as we say, it can stand for a keyboard and for other phones.
const resize = device.resize?.bind(device);
if (resize) {
  await test("the line being written stays above the keyboard", async (page) => {
    await begin(page, Array.from({ length: 24 }, (_, i) => `Line ${i}`).join("\n"));
    await page.tapEnd("Done");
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
      const foot = document.querySelector('.quiet').getBoundingClientRect().top;
      return { top, bottom, foot };
    })()`);
    check(place.top >= 0 && place.bottom <= place.foot, `${tapped}: ${JSON.stringify(place)}`);
    // Android's back gesture leaves the page the focus and takes the keyboard.
    await resize(width, height);
    const label = "document.querySelector('.quiet .end').textContent.trim()";
    const says = await until(
      () => page.evaluate<string>(label),
      (text) => text === "New",
    );
    check(says === "New", `the button still says ${says}`);
  });

  await test("nothing is wider than the screen, on any phone and at any size", async (page) => {
    /** What can be dragged sideways, all the way down the page. */
    const sideways = () =>
      page.evaluate<string[]>(`(async () => {
        const found = [];
        const boxes = ['.cm-scroller', '.sheet .list', '.sheet'];
        const look = () => {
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
    await page.openSheet();
    await page.tapRow("Show the sample");
    for (const size of ["Medium", "Large", "Small"]) {
      for (const width of [320, 390, 430]) {
        await resize(width, SCREEN.height);
        const found = await sideways();
        check(found.length === 0, `${size} text, ${width} wide: ${found.join(", ")}`);
      }
      await page.openSheet();
      await page.tapRow(`Text size: ${size}`);
      const found = await sideways();
      check(found.length === 0, `the sheet: ${found.join(", ")}`);
      await page.closeSheet();
    }
  });
}

await finish();
