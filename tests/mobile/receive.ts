/**
 * Receiving prints (mobile/PLAN.md, M1, M3 and M4): real frames through the debug app, then
 * the stored file compared byte for byte outside it.
 *
 *   pnpm mobile:host    on this computer, without Android's tools
 *   pnpm mobile:test    on the emulator
 */
import { type Doc, type Page, type RunProgress, until, wait } from "./device.ts";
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
  expectStored(VOCALISED, []);
  check((await page.status()).startsWith("Part of نص.md. Exact,"), await page.status());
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
  await page.waitForStatus("Tap the page to write.");
  const before = await page.status();
  const result = await page.feed([
    "https://example.com",
    "UR:BYTES/1-2/LPADAOCSKBCYTKFHSAGHHDFD",
    "UR:BISMILLAH-PRINT/1-2/NOTBYTEWORDS",
    "UR:BISMILLAH-PRINT/4294967295-4000000000/LPAD",
    "",
  ]);
  check(result.state === "ignored", JSON.stringify(result));
  check((await page.status()) === before, await page.status());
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
  // It opens on the newest, exact, without being told.
  await again.waitForStatus("second.md. Exact, ");
  const shown = await again.shown();
  check(shown.includes("line two"), shown);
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
  const said = await page.status();
  await page.openSheet();
  await page.tapRow("Share this text");
  const { name, bytes } = await device.shared();
  check(name === "Part of نص.md", `it's called ${name}`);
  check(bytes.equals(AWKWARD), `it was given ${JSON.stringify(String(bytes))}`);
  expectStored(AWKWARD, []);
  check((await page.status()) === said, await page.status());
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
  await page.openSheet();
  await page.tapRow("Theme: System");
  await page.tapRow("Theme: Light");
  await page.tapRow("Text size: Medium");
  // Closed before the write, the app would lose the tap.
  await until(
    () => device.shell("cat $(find . -name settings.json) /dev/null").toString(),
    (json) => json.includes("large"),
  );
  page.close();
  const again = await device.open();
  const settings = await until(
    () => again.evaluate<{ theme: string; size: string }>("window.bismillahTest.settings()"),
    ({ size }) => size === "large",
  );
  check(settings.theme === "dark" && settings.size === "large", JSON.stringify(settings));
  again.close();
  device.shell("find . -name settings.json -exec sh -c 'echo { > \"$1\"' _ {} \\;");
  const third = await device.open();
  const reset = await third.evaluate<{ theme: string }>("window.bismillahTest.settings()");
  check(reset.theme === "system", JSON.stringify(reset));
  third.close();
});

await test("the sheet lists texts and finds them, and opening one closes it", async (page) => {
  await page.feed(print(VOCALISED, 1, "سَلَام.md", "whole"));
  await page.feed(print(BOM_CRLF, 0, "al-Ṭabarī.md", "whole"));
  await page.openSheet();
  const focus = await page.evaluate<string>("document.activeElement?.tagName ?? ''");
  check(focus !== "INPUT", "the keyboard came up by itself");
  await page.search("سلام");
  const rows = await page.rows();
  check(rows.length === 1 && rows[0]?.includes("سَلَام") === true, JSON.stringify(rows));
  await page.tapRow("سَلَام");
  await page.waitForStatus("Exact, ");
  const open = await page.evaluate<boolean>("!!document.querySelector('.sheet')");
  check(!open, "the sheet stayed open");
  const shown = await page.shown();
  check(shown === VOCALISED.toString(), shown);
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

  // After the restart it still knows, and the sheet says so.
  const page = await device.open();
  await page.openSheet();
  // The list loads just after the page does, so the row can take a moment to appear.
  const rows = await until(page.rows.bind(page), (all) =>
    all.some((row) => row.startsWith("Library print: ")),
  );
  check(
    rows.some((row) => row.startsWith("Library print: ") && row.endsWith("of 6 texts")),
    JSON.stringify(rows),
  );
  await page.tapRow("Library print: ");
  await page.waitForStatus("Still lacks");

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

  await page.openSheet();
  const earlier = await page.evaluate<boolean>(`(() => {
    const rows = [...document.querySelectorAll('.sheet li button')]
      .filter((b) => /\\d{4},? \\d{2}:\\d{2}/.test(b.textContent));
    rows.at(-1)?.click();
    return rows.length === 2;
  })()`);
  check(earlier, JSON.stringify(await page.rows()));
  await page.waitForStatus("An earlier version");
  check((await page.status()).includes("Exact, 16 bytes"), await page.status());
  const shown = await page.shown();
  check(shown === first.toString(), shown);
  expectStored(first, stored());
  expectStored(second, stored());

  // Its row says how many there are, once it's not what the page shows.
  await page.openSheet();
  await page.tapRow("Show the sample");
  await page.openSheet();
  const rows = await page.rows();
  check(
    rows.some((row) => row.includes("ch.md") && row.includes("2 versions")),
    JSON.stringify(rows),
  );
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

// Only Android has bars that the page can reach.
if (device.emulator) {
  const { adb, clearSystemDialog } = await import("./emulator.ts");
  await test("the bars follow the app's theme, not only the system's", async (page) => {
    const bars = await page.evaluate<boolean>("typeof window.bismillahBars?.set === 'function'");
    check(bars, "the page can't reach the bars");
    // What the system was told, since the bars are outside anything the page can see.
    const lightBars = async () => {
      await clearSystemDialog();
      const window = adb("shell", "dumpsys", "window", "displays").toString();
      return /AppearanceRegion\{[^}]*LIGHT_STATUS_BARS/.test(window);
    };
    adb("shell", "cmd", "uimode", "night", "no");
    await page.openSheet();
    await page.tapRow("Theme: System");
    await wait(500);
    check(await lightBars(), "light theme, but the bars aren't");
    await page.tapRow("Theme: Light");
    await wait(500);
    check(!(await lightBars()), "dark theme, but the bars are light");
    await page.tapRow("Theme: Dark");
    await wait(500);
    check(await lightBars(), "back to the system's light, but the bars aren't");
    adb("shell", "cmd", "uimode", "night", "yes");
    await wait(1000);
    check(!(await lightBars()), "the system went dark, but the bars didn't follow");
    adb("shell", "cmd", "uimode", "night", "no");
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

await test("the phone's key stays through a restart, and the sheet shows it to type", async (page) => {
  const before = await phoneKey(page);
  check(/^bk1[a-z0-9 ]+$/.test(before.key), before.key);
  check(before.words.split(" ").length === 4, before.words);
  await page.openSheet();
  await page.tapRow("Pair with a stick");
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
