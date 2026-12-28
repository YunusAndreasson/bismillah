/**
 * The stick's second setup screen for the website (web/scripts/screens.sh), from the real
 * app in appliance mode against a stand-in for the helper, as tests/e2e/appliance.e2e.ts
 * runs it. `pnpm os:shots` photographs the same screen on the stick itself, but needs an
 * image built from the current commit.
 *
 *   scripts/headless.sh node scripts/site-setup.ts   # target/site/setup-passphrase.png
 */
import { mkdirSync, mkdtempSync, readdirSync, readlinkSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { remote } from "webdriverio";
import { setViewport } from "../tests/app.ts";
import { capabilities, freePort, REPO, startDriver } from "../tests/driver.ts";

const scratch = mkdtempSync(join(tmpdir(), "bismillah-setup-"));
const socket = join(scratch, "helper.sock");
for (const dir of ["home", "run", "power"]) mkdirSync(join(scratch, dir), { mode: 0o700 });
// The app sees only the stick's own font, DejaVu Sans, and its font rules, from the files of
// the last image built on this computer.
const image = join(REPO, "os/out/contents/release-modes");
const rules = join(image, "etc/fonts/conf.d");
const fonts = join(scratch, "fonts.conf");
writeFileSync(
  fonts,
  `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig>
<dir>${join(image, "usr/share/fonts")}</dir><cachedir>${join(scratch, "font-cache")}</cachedir>
${readdirSync(rules)
  .filter((name) => name.endsWith(".conf"))
  // Each is a link to where the image keeps it.
  .map((name) => join(image, resolve("/etc/fonts/conf.d", readlinkSync(join(rules, name)))))
  .map((path) => `<include>${path}</include>`)
  .join("\n")}
</fontconfig>`,
);

// A blank stick whose keyboard has just been chosen: the passphrase comes next.
const answer = {
  answer: "status",
  home: { state: "blank" },
  keyboard: { layouts: "us", options: "", source: "pending" },
  resume: false,
};
const helper = createServer((connection) => {
  connection.on("error", () => undefined);
  connection.once("data", (chunk) => {
    // The events connection stays open; every request here is for the status.
    if (!chunk.toString("utf8").includes('"events"')) {
      connection.end(`${JSON.stringify(answer)}\n`);
    }
  });
});
await new Promise<void>((done) => helper.listen(socket, done));

const port = await freePort();
const driver = await startDriver(port, {
  HOME: join(scratch, "home"),
  XDG_RUNTIME_DIR: join(scratch, "run"),
  BISMILLAH_HELPER_SOCKET: socket,
  BISMILLAH_POWER_SUPPLY: join(scratch, "power"),
  FONTCONFIG_FILE: fonts,
});
const browser = await remote({
  hostname: "127.0.0.1",
  port,
  logLevel: "warn",
  capabilities: capabilities(["--appliance"]),
});
try {
  await browser.$("h1=Choose a passphrase").waitForDisplayed({ timeout: 20_000 });
  await setViewport(browser, 1440, 900);
  await browser.execute(() => {
    document.documentElement.dataset.theme = "dark";
    document.querySelector<HTMLInputElement>("#passphrase")?.focus();
  });
  await browser.pause(1500); // the overlay scrollbar fades
  const out = join(REPO, "target/site/setup-passphrase.png");
  mkdirSync(join(REPO, "target/site"), { recursive: true });
  writeFileSync(out, Buffer.from(await browser.takeScreenshot(), "base64"));
  console.log(out);
} finally {
  await browser.deleteSession();
  driver.kill();
  helper.close();
  rmSync(scratch, { recursive: true, force: true });
}
