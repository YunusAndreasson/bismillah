/**
 * Receiving prints (mobile/PLAN.md, M1, M3 and M4): real frames through the debug app, then
 * the stored file compared byte for byte outside it.
 *
 *   pnpm mobile:host    on this computer, without Android's tools
 *   pnpm mobile:test    on the emulator
 */
import { type Doc, type Page, type RunProgress, SCREEN, until, wait } from "./device.ts";
import {
  AWKWARD,
  BOM_CRLF,
  chapter,
  print,
  printLibrary,
  sealTo,
  VOCALISED,
  writeLibrary,
} from "./frames.ts";
import { check, device, expectStored, files, finish, sha256, stored, test } from "./suite.ts";

function shuffled<T>(items: T[]): T[] {
  const out = [...items];
  let seed = 0x9e3779b9;
  for (let i = out.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

await test("short vocalised Arabic, as a selection with an Arabic name", async (page) => {
  const result = await page.feed(print(VOCALISED, 1, "نص.md", "selection"));
  check(result.state === "stored" && result.name === "نص.md", JSON.stringify(result));
  // Said for four seconds, which a busy computer can take to read a file from the emulator.
  await page.waitForStatus("Exact, ");
  expectStored(VOCALISED, []);
  check((await page.name()) === "نص", await page.name());
  await page.browse();
  const [row] = await page.rows();
  check(row?.startsWith("نص Part") === true, String(row));
});

await test("a BOM and CRLF", async (page) => {
  const result = await page.feed(print(BOM_CRLF, 0, "a.md", "whole"));
  check(result.state === "stored", JSON.stringify(result));
  expectStored(BOM_CRLF, []);
});

await test("lone CR, trailing spaces, NUL and unnormalised marks", async (page) => {
  const result = await page.feed(print(AWKWARD, 2, "a.md", "whole"));
  check(result.state === "stored", JSON.stringify(result));
  expectStored(AWKWARD, []);
});

await test("a 50 KB chapter, at every density", async (page) => {
  const text = chapter(50_000, 0x2545f491);
  for (const density of [0, 1, 2, 3]) {
    device.shell("find . -type d -name received -exec rm -rf {} +; true");
    const parts = print(text, density, "Chapter.md", "whole", density === 3 ? 2 : 3);
    const result = await page.feed(parts);
    check(result.state === "stored", `density ${density}: ${JSON.stringify(result)}`);
    expectStored(text, []);
  }
  check((await page.status()).includes("Exact, 50,0"), await page.status());
});

await test("frames out of order", async (page) => {
  const text = chapter(8_000, 0x1234567);
  const result = await page.feed(shuffled(print(text, 2, "a.md", "whole", 4)));
  check(result.state === "stored", JSON.stringify(result));
  expectStored(text, []);
});

await test("three frames in ten lost", async (page) => {
  const text = chapter(8_000, 0x7654321);
  const kept = print(text, 2, "a.md", "whole", 4).filter((_, i) => i % 10 >= 3);
  const result = await page.feed(kept);
  check(result.state === "stored", JSON.stringify(result));
  expectStored(text, []);
});

await test("strays from another document among the frames", async (page) => {
  const text = chapter(8_000, 0x1111111);
  const other = print(chapter(8_000, 0x2222222), 2, "other.md", "whole", 4);
  const mixed = print(text, 2, "a.md", "whole", 4).flatMap((part, i) => [
    part,
    other[i % other.length] as string,
    other[(i + 1) % other.length] as string,
  ]);
  const result = await page.feed(mixed);
  check(result.state === "stored" && result.name === "a.md", JSON.stringify(result));
  expectStored(text, []);
  check(stored().length === 1, `the stray document was stored: ${stored().join(" ")}`);
});

await test("a new print takes over, and the abandoned one leaves nothing", async (page) => {
  const abandoned = print(chapter(8_000, 0x3333333), 2, "old.md", "whole", 1).slice(0, 8);
  const partial = await page.feed(abandoned);
  check(partial.state === "receiving", JSON.stringify(partial));
  check((await page.status()).startsWith("Receiving, "), await page.status());
  check(stored().length === 0, "an unfinished print stored something");
  const wanted = chapter(8_000, 0x4444444);
  const result = await page.feed(print(wanted, 2, "new.md", "whole", 4));
  check(result.name === "new.md", JSON.stringify(result));
  expectStored(wanted, []);
});

await test("other codes and garbage change nothing", async (page) => {
  const result = await page.feed([
    "https://example.com",
    "UR:BYTES/1-2/LPADAOCSKBCYTKFHSAGHHDFD",
    "UR:BISMILLAH-PRINT/1-2/NOTBYTEWORDS",
    "UR:BISMILLAH-PRINT/4294967295-4000000000/LPAD",
    "",
  ]);
  check(result.state === "ignored", JSON.stringify(result));
  check((await page.status()) === "", await page.status());
  check(stored().length === 0, "garbage stored something");
});

await test("a digest that disagrees shows an error and stores nothing", async (page) => {
  const parts = print(chapter(4_000, 0x5555555), 2, "a.md", "wrong-digest", 4);
  const result = await page.feed(parts);
  check(result.state === "refused", JSON.stringify(result));
  check((await page.status()).includes("nothing was stored"), await page.status());
  check(stored().length === 0, `a refused print stored: ${stored().join(" ")}`);
  // And it doesn't block the next one.
  const next = await page.feed(print(VOCALISED, 1, "next.md", "whole"));
  check(next.state === "stored", JSON.stringify(next));
  expectStored(VOCALISED, []);
});

await test("a received text survives the app being stopped", async (page) => {
  const text = chapter(8_000, 0x6666666);
  await page.feed(print(text, 2, "a.md", "whole", 4));
  const before = stored();
  await device.kill();
  check(before.length === 1, before.join(" "));
  expectStored(text, before);
});

await test("texts stay listed, newest first, after the app restarts", async (page) => {
  await page.feed(print(VOCALISED, 1, "نص.md", "selection"));
  await wait(20);
  await page.feed(print(BOM_CRLF, 0, "second.md", "whole"));
  page.close();
  const again = await device.open();
  const list = await again.documents();
  check(list.map((doc) => doc.name).join() === "second.md,نص.md", JSON.stringify(list));
  check(list[1]?.selection === true, JSON.stringify(list));
  // It opens on the newest, without being told, and has nothing to say of it.
  const shown = await until(again.shown, (text) => text.includes("line two"));
  check(shown.includes("line two"), shown);
  check((await again.name()) === "second", await again.name());
  check((await again.status()) === "", await again.status());
  again.close();
});

await test("a name holding a path stays a name", async (page) => {
  const name = "../../../cmdline";
  const result = await page.feed(print(VOCALISED, 1, name, "whole"));
  check(result.state === "stored" && result.name === name, JSON.stringify(result));
  expectStored(VOCALISED, []);
  const everything = files("-name '*cmdline*'");
  check(everything.length === 0, `the name reached the disk: ${everything.join(" ")}`);
});

await test("another app is given every byte of a print, under its own name", async (page) => {
  await page.feed(print(AWKWARD, 2, "Letters/نص.md", "selection"));
  await page.act("Share");
  const { name, bytes } = await device.shared();
  check(name === "Part of نص.md", `it's called ${name}`);
  check(bytes.equals(AWKWARD), `it was given ${JSON.stringify(String(bytes))}`);
  expectStored(AWKWARD, []);
  check(!(await page.status()).includes("couldn't"), await page.status());
});

await test("a copy altered on the disk is not called exact", async () => {
  const first = await device.open();
  await first.feed(print(VOCALISED, 1, "a.md", "whole"));
  first.close();
  const path = stored()[0] as string;
  device.shell(`printf x >> '${path}'`);
  const page = await device.open();
  await page.waitForStatus("has changed");
  check(!(await page.status()).includes("Exact"), await page.status());
  await page.more();
  const said = await page.evaluate<string>("document.querySelector('.sheet .quietly').innerText");
  check(said === "Changed since it arrived", said);
  page.close();
});

await test("a kill during receiving loses nothing that was reported stored", async () => {
  const reported: Buffer[] = [];
  for (let round = 0; round < 6; round++) {
    const page = await device.open();
    const text = chapter(30_000, 0x700000 + round);
    const parts = print(text, 1, `round-${round}.md`, "whole", 3);
    // Odd rounds are killed part-way, at varying moments; even ones run to the end.
    if (round % 2 === 0) {
      const result = await page.feed(parts);
      check(result.state === "stored", JSON.stringify(result));
      reported.push(text);
    } else {
      void page.feed(parts).catch(() => undefined);
      await wait(30 + round * 120);
      await device.kill();
    }
    page.close();
  }
  const page = await device.open();
  const list = await page.documents();
  for (const text of reported) {
    check(
      list.some((doc) => doc.versions.some((version) => version.digest === sha256(text))),
      `a reported text is missing: ${sha256(text)}`,
    );
    expectStored(text, stored());
  }
  const halves = files("-name '.*.part'");
  check(halves.length === 0, `half-written files remain: ${halves.join(" ")}`);
  page.close();
});

await test("settings persist, and a bad setting file costs nothing", async (page) => {
  type Settings = { profile: string; lit: string };
  const settings = (on: Page) => on.evaluate<Settings>("window.bismillahTest.settings()");
  await page.set("profile", "Serif");
  await page.set("lit", "Sentence");
  // Closed before the write, the app would lose the tap.
  await until(
    () => device.shell("cat $(find . -name settings.json) /dev/null").toString(),
    (json) => json.includes("sentence"),
  );
  page.close();
  const again = await device.open();
  const kept = await until(
    () => settings(again),
    ({ lit }) => lit === "sentence",
  );
  check(kept.profile === "serif" && kept.lit === "sentence", JSON.stringify(kept));
  await again.more();
  const { all, chosen } = await again.values("profile");
  check(all.length === 4 && chosen === "Serif", `${all.join()}: ${chosen}`);
  again.close();
  device.shell("find . -name settings.json -exec sh -c 'echo { > \"$1\"' _ {} \\;");
  const third = await device.open();
  const reset = await settings(third);
  check(reset.profile === "duo" && reset.lit === "paragraph", JSON.stringify(reset));
  third.close();
});

await test("the contents list texts and find them, and opening one leads to it", async (page) => {
  await page.feed(print(VOCALISED, 1, "سَلَام.md", "whole"));
  await page.feed(print(BOM_CRLF, 0, "al-Ṭabarī.md", "whole"));
  await page.browse();
  const focus = await page.evaluate<string>("document.activeElement?.tagName ?? ''");
  check(focus !== "INPUT", "the keyboard came up by itself");
  await page.search("سلام");
  const rows = await page.rows();
  check(rows.length === 1 && rows[0]?.includes("سَلَام") === true, JSON.stringify(rows));
  await page.tapRow("سَلَام");
  await page.expectBrowsing(false);
  const shown = await until(page.shown, (text) => text === VOCALISED.toString());
  check(shown === VOCALISED.toString(), shown);
});

await test("a text is found by the words in it, and opens where they are", async (page) => {
  const before = "This paragraph is longer than the page. ".repeat(60);
  const lines = Array.from({ length: 30 }, (_, i) => `Line ${i} of the chapter.`);
  lines[20] = `${before}Here *Ṭabarī’s* أَمَانَةٌ stands, and more. ${before}`;
  await page.feed(print(Buffer.from(lines.join("\r\n")), 0, "books/ch.md", "whole"));
  await page.feed(print(VOCALISED, 1, "سَلَام.md", "whole"));
  await page.browse();
  await page.search("tabaris امانة");
  const rows = await page.rows();
  check(rows.length === 1, JSON.stringify(rows));
  const line = "… the page. Here Ṭabarī’s أَمَانَةٌ stands, and more.";
  check(rows[0]?.includes(line) === true, String(rows[0]));
  await page.tapRow("ch");
  await page.expectBrowsing(false);
  // They're in the middle of the page, however far into their paragraph.
  const place = () =>
    page.evaluate<{ words: string; at: number }>(`(() => {
      const marks = [...document.querySelectorAll('.cm-line .found')];
      const page = document.querySelector('.cm-scroller').getBoundingClientRect();
      const top = marks[0]?.getBoundingClientRect().top ?? 0;
      const words = marks.map((mark) => mark.textContent).join('');
      return { words, at: (top - page.top) / page.height };
    })()`);
  const { words, at } = await until(place, ({ at }) => at > 0.3 && at < 0.7);
  check(at > 0.3 && at < 0.7 && words === "Ṭabarī’s أَمَانَةٌ", `${words} at ${at}`);
  await page.browse();
  await page.search("nothing like it");
  check((await page.rows()).length === 0, JSON.stringify(await page.rows()));
});

await test("a tap on the clock goes to the top of a long text, or of the contents", async (page) => {
  await page.feedRun(printLibrary(writeLibrary(testLibrary()), 2, 0, 400));
  await page.feed(print(chapter(50_000, 0x2545f491), 3, "Chapter.md", "whole", 2));
  const down = (what: string, far: number) =>
    page.evaluate<number>(`(() => {
      const scroller = document.querySelector('${what}');
      scroller.scrollTop = ${far};
      return scroller.scrollTop;
    })()`);
  // A slow phone has no page yet when the app is there.
  const at = (what: string) =>
    page.evaluate<number>(`document.querySelector('${what}')?.scrollTop ?? 0`);
  const first = await page.topRow();
  check((await down(".cm-scroller", 1e6)) > 5000, "the text isn't long");
  await page.evaluate("document.dispatchEvent(new Event('visibilitychange'))");
  await until(
    () => String(device.shell("cat $(find . -name place.json) /dev/null")),
    (json) => /"top":[1-9]/.test(json),
  );
  // Where it opens now, nothing over the page has been measured.
  await device.kill();
  page = await device.open();
  check(
    (await until(
      () => at(".cm-scroller"),
      (top) => top > 5000,
    )) > 5000,
    "it isn't there",
  );
  await page.tapClock();
  const top = await until(
    () => at(".cm-scroller"),
    (top) => top === 0,
  );
  check(top === 0, `the text stopped at ${top}`);
  check((await page.topRow()) === first, await page.topRow());

  // Only a low window has more texts than there's room for.
  if (!device.resize) return;
  const { width, height } = SCREEN;
  await device.resize(width, 300);
  await page.browse();
  await down(".cm-scroller", 50);
  check((await down(".contents .list", 1e6)) > 50, "the contents aren't long");
  await page.tapClock();
  const list = await until(
    () => at(".contents .list"),
    (top) => top === 0,
  );
  check(list === 0, `the contents stopped at ${list}`);
  check((await at(".cm-scroller")) === 50, "the page went along");
  await device.resize(width, height);
});

const opened = device.opened?.bind(device);
if (opened)
  await test("a tap on a link opens it, and puts the caret in it while somebody writes", async (page) => {
    const text = [
      "As [she](https://a.b/c_\\(d\\)) did, so www.example.org/ʿilm says.",
      "| in a [table](mailto:her@example.org) | b |\n|---|---|\n| a [place](#here) | https://c.d/e |",
      "Another line.",
    ].join("\n\n");
    await page.feed(print(Buffer.from(text), 1, "links.md", "whole"));
    const follow = async (words: string, address: string): Promise<void> => {
      await page.tapWords(words);
      const at = await until(opened, Boolean);
      check(at === address, `“${words}” leads to ${String(at)}`);
      await page.expectWriting(false);
    };
    const followAll = async (): Promise<void> => {
      await follow("she", "https://a.b/c_(d)");
      await follow("example", "https://www.example.org/%CA%BFilm");
      await follow("table", "mailto:her@example.org");
      await follow("c.d", "https://c.d/e");
    };
    await followAll();
    await page.tapWords("place");
    await page.edit();
    await page.rest();
    await followAll();
    // It leads nowhere outside, so it's words like any others.
    await page.writeAt("place");
    await page.tapWords("Another");
    await page.tapWords("she");
    await page.type("X");
    const [first] = (await page.shown()).split("\n");
    check(/\[s?Xs?he\]/.test(first ?? ""), `the caret went elsewhere: ${first ?? ""}`);
    check(opened() === null, "it opened while somebody was writing");
  });

/** A small library: folders, an Arabic path, two files with the same bytes, BOM and CRLF. */
function testLibrary(): Record<string, Buffer> {
  return {
    "chapters/one.md": chapter(6_000, 0x1a2b3c4),
    "chapters/نص.md": VOCALISED,
    "copies/same.md": BOM_CRLF,
    "notes/deep/awkward.md": AWKWARD,
    "other/same.md": BOM_CRLF,
    "top.md": chapter(2_500, 0x5d6e7f8),
  };
}

function expectLibrary(texts: Record<string, Buffer>, documents: Doc[]): void {
  check(documents.length === Object.keys(texts).length, JSON.stringify(documents));
  for (const [name, bytes] of Object.entries(texts)) {
    const doc = documents.find((d) => d.name === name);
    check(doc?.versions[0]?.digest === sha256(bytes), `${name}: ${JSON.stringify(doc)}`);
    const kept = device.shell(`cat "$(find . -path '*/received/${sha256(bytes)}')"`);
    check(Buffer.compare(kept, bytes) === 0, `the stored bytes differ: ${name}`);
  }
  const everything = files("-name '*.md'");
  check(everything.length === 0, `a path reached the disk: ${everything.join(" ")}`);
}

await test("a whole library arrives byte for byte, with its folders", async (page) => {
  const texts = testLibrary();
  const run = await page.feedRun(printLibrary(writeLibrary(texts), 2, 0, 400));
  check(run?.have === 6 && run.count === 6, JSON.stringify(run));
  await page.waitForStatus("All 6 texts are here");
  expectLibrary(texts, await page.documents());
});

await test("a run killed part-way picks up, and asks for what it lacks", async (first) => {
  const texts = testLibrary();
  const folder = writeLibrary(texts);
  // Frames until the first text is stored, then the process dies in the middle of the next.
  const frames = printLibrary(folder, 2, 0, 200);
  let early: RunProgress | null = null;
  while (early === null && frames.length > 0) early = await first.feedRun(frames.splice(0, 4));
  if (early === null) throw new Error("nothing arrived before the kill");
  check(early.have >= 1 && early.have < 6, JSON.stringify(early));
  void first.feedRun(printLibrary(folder, 2, early.have, 30)).catch(() => undefined);
  await wait(80);
  await device.kill();
  first.close();

  // After the restart it still knows, and the contents say so.
  const page = await device.open();
  await page.browse();
  const standing = await page.evaluate<string>(
    "document.querySelector('.contents .quietly')?.textContent ?? ''",
  );
  check(/^\d of 6 texts are here\. Still lacks \d/.test(standing), standing);

  // The stick goes straight to each text the phone names, by its number.
  let run: RunProgress | null = null;
  for (let tries = 0; tries < 8; tries++) {
    const lacking = run?.lacks[0] ?? early.lacks[0] ?? 1;
    run = await page.feedRun(printLibrary(folder, 2, lacking - 1, 80));
    if (run?.have === 6) break;
  }
  check(run?.have === 6, JSON.stringify(run));
  expectLibrary(texts, await page.documents());
  page.close();
});

await test("a changed text is a new version, and the old one stays readable", async (page) => {
  const first = Buffer.from("the first words\n");
  const second = Buffer.from("the second words\n");
  await page.feed(print(first, 1, "a/ch.md", "whole"));
  await wait(20);
  await page.feed(print(second, 1, "a/ch.md", "whole"));
  const list = await page.documents();
  check(list.length === 1 && list[0]?.versions.length === 2, JSON.stringify(list));
  check(list[0]?.versions[0]?.digest === sha256(second), JSON.stringify(list));

  await page.more();
  const versions = await page.evaluate<number>(
    `document.querySelectorAll('.sheet [name="version"]').length`,
  );
  check(versions === 2, `it has ${versions} versions`);
  // They arrived in the same minute, so only their order tells them apart.
  await page.evaluate(`[...document.querySelectorAll('.sheet [name="version"]')].at(-1).click()`);
  const shown = await until(page.shown, (text) => text === first.toString());
  check(shown === first.toString(), shown);
  // An earlier one says by its date that it is one.
  check(/^ch .*\d\d:\d\d$/.test(await page.name()), await page.name());
  expectStored(first, stored());
  expectStored(second, stored());
});

await test("a still code left on the screen doesn't rebuild the page", async (page) => {
  const parts = print(VOCALISED, 1, "a.md", "whole", 3);
  await page.feed(parts);
  await page.evaluate("window.bismillahBefore = document.querySelector('.cm-editor')");
  await page.feed(parts);
  const same = await page.evaluate<boolean>(
    "window.bismillahBefore === document.querySelector('.cm-editor')",
  );
  check(same, "the same text rebuilt the page");
});

// Only Android has bars that aren't the page's own.
if (device.emulator) {
  const { adb, clearSystemDialog } = await import("./emulator.ts");
  await test("the page and the bars around it turn light and dark with the phone", async (page) => {
    // What the system was told, since the bars are outside anything the page can see.
    const lightBars = async () => {
      await clearSystemDialog();
      const window = adb("shell", "dumpsys", "window", "displays").toString();
      return /AppearanceRegion\{[^}]*LIGHT_STATUS_BARS/.test(window);
    };
    const paper = () => page.evaluate<string>("getComputedStyle(document.body).backgroundColor");
    for (const [dark, colour] of [
      [false, "rgb(247, 246, 242)"],
      [true, "rgb(18, 21, 28)"],
      [false, "rgb(247, 246, 242)"],
    ] as const) {
      await device.turn(page, dark);
      check((await until(paper, (is) => is === colour)) === colour, await paper());
      const light = await until(lightBars, (is) => is === !dark);
      check(light === !dark, `the phone is ${dark ? "dark" : "light"}, but the bars aren't`);
    }
  });
}

/** This phone's key, as the writer would read it off the screen. */
const phoneKey = (page: Page) =>
  page.evaluate<{ key: string; words: string }>("window.bismillahTest.phoneKey()");

await test("a sealed text arrives byte for byte, and only this phone's key opens it", async (page) => {
  sealTo((await phoneKey(page)).key);
  const parts = print(BOM_CRLF, 0, "sealed.md", "whole");
  const result = await page.feed(parts);
  check(result.state === "stored" && result.name === "sealed.md", JSON.stringify(result));
  expectStored(BOM_CRLF, []);
  const status = await page.status();
  check(status.includes("Exact, ") && !status.includes("Not sealed"), status);

  const everything = parts.join("").toLowerCase();
  check(!everything.includes("sealed.md"), "a sealed frame holds the name in the clear");
});

await test("a print sealed to another key is refused, stores nothing, and the next arrives", async (page) => {
  sealTo("other");
  const refusedResult = await page.feed(print(VOCALISED, 1, "other.md", "whole"));
  check(refusedResult.state === "refused", JSON.stringify(refusedResult));
  check((await page.status()).includes("sealed to another key"), await page.status());
  check(stored().length === 0, `it stored: ${stored().join(" ")}`);

  sealTo((await phoneKey(page)).key);
  const next = await page.feed(print(VOCALISED, 1, "mine.md", "whole"));
  check(next.state === "stored" && next.name === "mine.md", JSON.stringify(next));
  expectStored(VOCALISED, []);
});

await test("a print that isn't sealed says so", async (page) => {
  await page.feed(print(VOCALISED, 1, "open.md", "whole"));
  check((await page.status()).includes("Not sealed"), await page.status());
});

await test("a whole library arrives sealed, byte for byte", async (page) => {
  sealTo((await phoneKey(page)).key);
  const texts = testLibrary();
  const run = await page.feedRun(printLibrary(writeLibrary(texts), 2, 0, 400));
  check(run?.have === 6, JSON.stringify(run));
  expectLibrary(texts, await page.documents());
});

await test("the phone's key stays through a restart, and is there to be typed", async (page) => {
  const before = await phoneKey(page);
  check(/^bk1[a-z0-9 ]+$/.test(before.key), before.key);
  check(before.words.split(" ").length === 4, before.words);
  await page.pair();
  const shown = await until(
    () => page.evaluate<string>("document.querySelector('.pairing')?.textContent ?? ''"),
    (text) => text.includes(before.key),
  );
  check(shown.includes(before.key) && shown.includes(before.words), shown);
  page.close();
  const again = await device.open();
  const after = await phoneKey(again);
  check(after.key === before.key, "the key changed on restart");
  again.close();
});

await test("the byte comparison itself can fail", async (page) => {
  await page.feed(print(VOCALISED, 1, "a.md", "whole"));
  const path = stored()[0] as string;
  device.shell(`printf x >> '${path}'`);
  let caught = false;
  try {
    expectStored(VOCALISED, []);
  } catch {
    caught = true;
  }
  check(caught, "an altered file passed as exact");
});

await finish();
