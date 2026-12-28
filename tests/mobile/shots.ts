/**
 * The phone app's screens and the specimen's first pages in both themes, to look at.
 *
 *   mobile/host.sh shots <out-dir> [pages]   on this computer
 *   pnpm mobile:shot <out-dir> [pages]       the debug app that's on the emulator
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Page, wait } from "./device.ts";
import { BOM_CRLF, print } from "./frames.ts";
import { device, finish, test } from "./suite.ts";

const [, , out, pages = "9"] = process.argv;
if (!out) throw new Error("usage: shots.ts <out-dir> [pages]");
mkdirSync(out, { recursive: true });

const LETTER = [
  "# To my son",
  "I don’t know how to say this, so I’ll say it badly.",
  "You said eight. At nine I rang Yusuf’s mother, and then I rang her again.",
  "فِي أَمَانِ ٱللَّهِ",
  "You were eight when you said الصَّبْرُ مِفْتَاحُ الْفَرَجِ to me, as if you’d made it up.",
  ...Array.from({ length: 12 }, () => "And then I made you something to eat."),
].join("\n\n");
const DAY = 86_400;
/** A text, how many seconds ago it was edited, and the folder it's kept in. */
const TEXTS: [text: string, ago: number, folder?: string][] = [
  [LETTER, 60, "Letters"],
  ["# Bread\n\nShe baked it.", 7200],
  ["What the sea kept from us that winter, and what it gave back", DAY, "Poems"],
  ["# رسالة إلى أمي", 3 * DAY, "Letters"],
  ["Notes for Friday", 9 * DAY, "Khuṭba"],
  ["الحمد لله الذي بنعمته تتم الصالحات والصلاة والسلام على رسول الله", 12 * DAY, "Khuṭba"],
  ["Shopping", 40 * DAY],
  ["Ṭabarī, notes on the third volume", 200 * DAY, "تفسير"],
];

const quoted = (text: string) => `'${text.replaceAll("'", "'\\''")}'`;

/** Puts them where the app keeps its own (writing.rs), as if they'd been there for a while. */
function seed(): void {
  const lines = TEXTS.map(([text, ago, folder], at) => {
    const id = (0x19a000000000 + at).toString(16).padStart(12, "0");
    const edited = new Date(Date.now() - ago * 1000).toISOString();
    const note = folder ? `printf %s ${quoted(JSON.stringify({ folder }))} > ${id}.json;` : "";
    return `printf %s ${quoted(text)} > ${id}.md; touch -d ${edited} ${id}.md; ${note}`;
  });
  device.shell(`cd "$(find . -type d -name writing)" && { ${lines.join("\n")} }`);
}

for (const theme of ["light", "dark"] as const) {
  const shot = async (name: string): Promise<void> => {
    // The emulator's first paints take a moment, and a scrollbar fades.
    await wait(device.emulator ? 1500 : 900);
    writeFileSync(join(out, `${name}-${theme}.png`), await device.picture());
  };
  const scroll = (page: Page, to: string) =>
    page.evaluate(`(() => {
      const box = document.querySelector('.cm-scroller');
      box.scrollTop = ${to};
    })()`);

  await test(theme, async (page) => {
    await device.turn(page, theme === "dark");
    await shot("empty");
    await page.write();
    await page.type("## Bread");
    await shot("writing");
    await page.format("Bold");
    await page.type(" and salt");
    await shot("formats");
    await page.set("transliteration", "On");
    await page.putAway();
    await page.writeOn();
    await shot("letters");
    await page.waitForSaved();
    page.close();

    await device.kill();
    seed();
    page = await device.open();
    await device.turn(page, theme === "dark");
    await page.openText("To my son");
    await shot("page");
    await scroll(page, "500");
    await shot("page-down");
    await page.more();
    await shot("sheet");
    await page.putAway();
    await page.browse();
    await shot("contents");
    await page.shelf("Letters");
    await shot("folder");
    await page.search("s");
    await shot("found");
    await page.search("");
    await page.shelf("All");

    for (const draft of ["first", "second", "third"]) {
      await page.feed(print(Buffer.from(`${draft} draft\n`), 1, "Notes/مسودة.md", "whole"));
      await wait(20);
    }
    const long = "Books/al-Ṭabarī, a long chapter name for this list.md";
    await page.feed(print(BOM_CRLF, 0, long, "whole"));
    const passage = "The word أَمَانَةٌ sits in an English line.\n";
    await page.feed(print(Buffer.from(passage), 1, "نص.md", "selection"));
    await shot("arrived");
    await page.openText("مسودة");
    await page.more();
    await shot("versions");
    await page.putAway();
    await page.pair();
    await shot("pairing");
    await page.putAway();
    await page.openText("Shopping");
    await page.act("Delete");
    await shot("deleted");
    await page.swipeRow("Bread", 90);
    await shot("aside");
    await page.tapRow("Bread");
    await page.hold("row", "Notes for Friday");
    await shot("held");
    await page.putAway();
    await page.hold("folder", "Letters");
    await shot("held-folder");
    await page.act("Rename");
    await shot("renaming");
    await page.putAway();

    const specimen = readFileSync(new URL("../../docs/specimen.md", import.meta.url));
    await page.feed(print(specimen, 3, "specimen.md", "whole"));
    // What it says of the print goes by itself.
    await wait(4000);
    for (let at = 0; at < Number(pages); at++) {
      await scroll(page, `${at} * (box.clientHeight - 32)`);
      await shot(`specimen-${at}`);
    }
    page.close();
  });
}
await finish();
