/**
 * Writing on the phone (mobile/PLAN.md, M5): what's typed into the debug app, compared byte
 * for byte with the file it becomes.
 *
 *   pnpm mobile:host    on this computer, without Android's tools
 *   pnpm mobile:test    on the emulator
 */
import { type Page, type Point, SCREEN, until, wait } from "./device.ts";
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
  await page.write();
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
  await page.write();
  await page.rest();
  await wait(600);
  check(written().length === 0, written().join(" "));
  check((await page.saving()) === "", await page.saving());
});

await test("the app comes back to the text and to the place in it", async (page) => {
  const lines = Array.from({ length: 30 }, (_, i) => `Line ${i}`);
  await begin(page, lines.join("\n"));
  await page.rest();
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
  await page.choose("Edit a copy");
  await page.waitForStatus("Your copy of Letters/a.md.");
  await page.writeAt("line one");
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
  await page.choose("Edit a copy");
  await page.waitForStatus("Your copy of bread.md.");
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
  await page.waitForSaving("Saved");
  expectText(await page.shown());
});

await test("a tap below the text writes on at its end, with the pen down or up", async (page) => {
  await begin(page, "She baked it.");
  await page.rest();
  await wait(700);
  for (const more of [" We ate", " it."]) {
    await page.tapBelow();
    await page.waitForEnd("Done");
    await page.type(more);
  }
  const all = "She baked it. We ate it.";
  await until(page.shown, (text) => text === all);
  await page.waitForSaving("Saved");
  expectText(all);
});

await test("the whole text can be copied, and pasted again byte for byte", async (page) => {
  await begin(page, TYPED);
  await page.choose("Copy");
  await page.waitForStatus("The whole text is copied.");
  await page.write();
  await page.paste();
  await until(page.shown, (text) => text === TYPED);
  await until(written, (all) => all.length === 2);
  const both = written();
  check(both.length === 2, both.join(" "));
  for (const path of both) check(String(read(path)) === TYPED, String(read(path)));
});

await test("another app is given a shared text byte for byte, under its first line", async (page) => {
  await begin(page, "Dear Ibrāhīm: أَمَانَةٌ?\nبِسْمِ ٱللَّهِ, e\u0301 beside \u00e9.");
  // Words that are on their way to the disk go with it.
  await page.type(" The last ones.");
  await page.choose("Share");
  const { name, bytes } = await device.shared();
  check(name === "Dear Ibrāhīm أَمَانَةٌ.md", `it's called ${name}`);
  check(String(bytes).endsWith("The last ones."), `it was given ${String(bytes)}`);
  check(bytes.equals(onlyText()), "it isn't the text on the disk");
  check((await page.shown()) === String(bytes), "the page isn't as it was");
  check((await page.status()) === "", await page.status());
});

await test("a removed text can be put back, byte for byte", async (page) => {
  await begin(page, TYPED);
  await page.choose("Remove");
  await page.waitForStatus("Removed.");
  check(written().length === 0, written().join(" "));
  check((await page.shown()) === "", await page.shown());
  await page.choose("Your texts", "Put back");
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
    await page.rest();
    await wait(700);
    await page.tapEnd("New");
    await page.choose("Settings", "Show the sample");
    check((await page.shown()) === "First. Second.", await page.shown());
    check((await page.status()).startsWith("Not saved"), await page.status());
  } finally {
    device.shell(`chmod 700 '${folder}'`);
  }
  // Opening the menu tries again, and so does the next letter.
  await page.openMenu();
  await page.waitForSaving("Saved");
  expectText("First. Second.");
});

await test("undo and redo work from the menu, and what they leave is saved", async (page) => {
  await begin(page, "one");
  await wait(600);
  await page.type(" two");
  await page.waitForSaving("Saved");
  await page.choose("Undo");
  await until(page.shown, (text) => text === "one");
  await page.waitForSaving("Saved");
  await until(
    () => String(onlyText()),
    (text) => text === "one",
  );
  expectText("one");
  // It stays open for these two, so one sees what they do, and does it again.
  await page.tapRow("Redo");
  await until(
    () => String(onlyText()),
    (text) => text === "one two",
  );
  expectText("one two");
  await page.leave("Close");
});

await test("a print that arrives while writing waits for the words to be saved", async (page) => {
  const frames = print(VOCALISED, 1, "نص.md", "whole");
  await page.write();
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
    // Its own row of words is the longest one, while there's something to undo.
    await begin(page, "A title with noplaceinitwhereitcouldbebrokenintolines, and no end");
    await page.choose("Settings", "Show the sample");
    for (const size of ["Small", "Medium", "Large"]) {
      await page.choose("Settings");
      await page.set("size", size);
      for (const width of [320, 390, 430]) {
        await resize(width, SCREEN.height);
        const found = await sideways();
        check(found.length === 0, `${size} text, ${width} wide: ${found.join(", ")}`);
      }
      await page.leave("Back");
      await resize(320, SCREEN.height);
      const found = await sideways();
      check(found.length === 0, `the menu, with ${size} text: ${found.join(", ")}`);
      await page.leave("Close");
    }
  });
}

const [swipe, back] = [device.swipe?.bind(device), device.back?.bind(device)];
if (swipe && back) {
  /** Whether that sheet is open, once it had the time. */
  const expectSheet = async (page: Page, title: string) => {
    const is = await until(page.sheet, (now) => now === title);
    check(is === title, `the sheet is “${is}” and not “${title}”`);
  };

  await test("the way back goes through the menu one step at a time", async (page) => {
    await begin(page, "She baked it.");
    await page.rest();
    await page.choose("Settings");
    await expectSheet(page, "Settings");
    await back();
    await expectSheet(page, "Menu");
    await back();
    await expectSheet(page, "none");
    await page.choose("Settings", "Pair with a stick");
    await expectSheet(page, "Pair with a stick");
    await back();
    await expectSheet(page, "none");
    // With nothing open it's Android's again, and leaves the app.
    const hidden = () => page.evaluate<boolean>("document.hidden");
    check(!(await hidden()), "it left the app too early");
    await back();
    check(await until(hidden, Boolean), "it can't leave the app");
  });

  await test("a finger pulls the menu down, and still scrolls what's in it", async (page) => {
    await begin(page, "She baked it.");
    await page.rest();
    /** From the middle of the sheet, or from near its top on the way down. */
    const by = async (down: number) => {
      const from = await page.evaluate<Point>(`(() => {
        const { x, y, width, height } = document.querySelector('.sheet').getBoundingClientRect();
        return { x: x + width / 2, y: y + ${down > 0 ? "24" : "height / 2"} };
      })()`);
      await swipe(page, from, { x: from.x, y: from.y + down });
    };
    await page.openMenu();
    // Not far enough, and it isn't a tap either.
    await by(40);
    await expectSheet(page, "Menu");
    await by(160);
    await expectSheet(page, "none");

    // More than there's room for.
    await page.openMenu();
    await page.search("e");
    const top = () => page.evaluate<number>("document.querySelector('.sheet .list').scrollTop");
    await by(-160);
    const scrolled = await top();
    check(scrolled > 0, "the list doesn't scroll");
    await by(300);
    check((await top()) < scrolled, "the list doesn't scroll back");
    await expectSheet(page, "Menu");
    await page.evaluate("document.querySelector('.sheet .list').scrollTo(0, 0)");
    await by(160);
    await expectSheet(page, "none");
    check((await page.shown()) === "She baked it.", await page.shown());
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
    await until(page.shown, (text) => text === both);
    await page.waitForSaving("Saved");
    expectText(both);
    await menu(page, "baked", "Select all");
    await page.type("x");
    await until(page.shown, (text) => text === "x");
    await page.waitForSaving("Saved");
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
      if ((await page.shown()) !== text) await page.choose("bread.md");
      await menu(page, "baked", ...picks);
      await page.write();
      await page.paste();
      await until(page.shown, (shown) => shown === copied);
      check((await page.shown()) === copied, await page.shown());
    }
  });
}

// Last, because they leave the emulator with the suite's keyboard until the end.
const keyboard = device.keyboard?.bind(device);
if (keyboard) {
  await test("words that a keyboard holds open are on the disk as they were typed", async (page) => {
    const keys = await keyboard();
    await page.write();
    await keys.words(TYPED);
    await page.waitForSaving("Saved");
    expectText(TYPED);
    check((await page.shown()) === TYPED, await page.shown());
  });

  await test("a keyboard still knows its place after a dash", async (page) => {
    const keys = await keyboard();
    await page.write();
    await keys.letters("so -- sure---and");
    await page.waitForSaving("Saved");
    expectText("so – sure—and");
  });

  await test("no key is lost when a busy phone hands over many at once", async (page) => {
    const keys = await keyboard();
    await page.write();
    await keys.atOnce("كَتَبَ\nthree\n- four\nfive");
    await page.waitForSaving("Saved");
    if (await page.evaluate<boolean>("!!document.querySelector('.cm-content').editContext")) {
      expectText("كَتَبَ\n\nthree\n\n- four\n- five");
      return;
    }
    // Below WebView 126 an Enter that comes with letters is only a line break (ARCHITECTURE.md
    // §12.5), so there it's the words that count.
    const words = String(onlyText()).split(/\n+(?:- )?/);
    check(words.join(" ") === "كَتَبَ three four five", words.join(" "));
  });
}

await finish();
