/**
 * The phone app's screens and the specimen's first pages in both themes, to look at.
 *
 *   mobile/host.sh shots <out-dir> [pages]   on this computer
 *   pnpm mobile:shot <out-dir> [pages]       the debug app that's on the emulator
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { wait } from "./device.ts";
import { BOM_CRLF, print } from "./frames.ts";
import { device, finish, test } from "./suite.ts";

const [, , out, pages = "9"] = process.argv;
if (!out) throw new Error("usage: shots.ts <out-dir> [pages]");
mkdirSync(out, { recursive: true });

async function shot(name: string): Promise<void> {
  // The emulator's first paints take a moment, and a scrollbar fades.
  await wait(device.emulator ? 1500 : 900);
  writeFileSync(join(out as string, `${name}.png`), await device.picture());
}

const TEXT = "# نص\n\nThe word أَمَانَةٌ sits in an English line.\n\nبِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ\n";
const LETTER =
  "# To my son\nI don't know how to say this, so I'll say it badly.\nYou said eight. At nine I rang Yusuf's mother, and then I rang her again.\nفِي أَمَانِ ٱللَّهِ";

for (const theme of ["light", "dark"] as const) {
  await test(theme, async (page) => {
    await page.choose("Settings");
    await page.set("theme", theme === "dark" ? "Dark" : "Light");
    await page.leave("Back");
    await shot(`menu-first-${theme}`);
    await page.leave("Close");
    await shot(`empty-${theme}`);

    await page.write();
    await page.type("## Bread");
    await shot(`heading-${theme}`);
    await page.rest();
    await wait(700);
    await page.write();
    await page.type(LETTER);
    await page.waitForSaving("Saved");
    await shot(`writing-${theme}`);
    await page.rest();
    await shot(`written-${theme}`);

    for (const draft of ["first", "second", "third"]) {
      await page.feed(print(Buffer.from(`${draft} draft\n`), 1, "Notes/مسودة.md", "whole"));
      await wait(20);
    }
    const long = "Books/al-Ṭabarī, a long chapter name for this list.md";
    await page.feed(print(BOM_CRLF, 0, long, "whole"));
    await page.feed(print(Buffer.from(TEXT), 1, "نص.md", "selection"));
    await shot(`received-${theme}`);
    await page.openMenu();
    await shot(`menu-${theme}`);
    await page.tapRow("From the stick");
    await shot(`stick-${theme}`);
    await page.leave("Back");
    await page.search("s");
    await shot(`found-${theme}`);
    await page.leave("Back");
    await page.tapRow("Edit a copy");
    await shot(`copy-${theme}`);
    await page.choose("Remove");
    await page.choose("Your texts");
    await shot(`texts-${theme}`);
    await page.leave("Back");
    await page.tapRow("From the stick");
    await page.tapRow("مسودة");
    await page.choose("3 versions");
    await shot(`versions-${theme}`);
    await page.leave("Back");
    await page.tapRow("Settings");
    await shot(`settings-${theme}`);
    await page.tapRow("Pair with a stick");
    await shot(`pairing-${theme}`);
    await page.leave("Close");

    await page.choose("Settings", "Show the sample");
    for (let at = 0; at < Number(pages); at++) {
      await page.evaluate(`(() => {
        const box = document.querySelector('.cm-scroller');
        box.scrollTop = ${at} * (box.clientHeight - 32);
      })()`);
      await shot(`specimen-${theme}-${at}`);
    }
  });
}
await finish();
