/** What the phone app's suites share: the device, a clean start for each test, the disk
 * looked at from outside the app, and the tally. */
import { createHash } from "node:crypto";
import type { Device, Page } from "./device.ts";
import { sealTo } from "./frames.ts";

/** This computer under scripts/headless.sh (`mobile/host.sh`), and the emulator elsewhere. */
export const device: Device = process.env.BISMILLAH_TEST
  ? new (await import("./host.ts")).Host()
  : new (await import("./emulator.ts")).Emulator();

export function check(ok: boolean, what: string): void {
  if (!ok) throw new Error(what);
}

export const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

/** The files a shell pattern for `find` matches in the app's folder. */
export function files(pattern: string): string[] {
  const out = device.shell(`find . ${pattern} 2>/dev/null; true`).toString().trim();
  return out ? out.split("\n").sort() : [];
}

export const stored = () => files("-path '*/received/*' -type f");

/** That these exact bytes, and only those so far, are on the phone's disk. */
export function expectStored(bytes: Uint8Array, before: string[]): void {
  const now = stored();
  const digest = sha256(bytes);
  const path = now.find((file) => file.endsWith(`/received/${digest}`));
  check(path !== undefined, `nothing stored under ${digest}: ${now.join(" ")}`);
  const kept = device.shell(`cat '${path}'`);
  check(Buffer.compare(kept, Buffer.from(bytes)) === 0, `the stored bytes differ: ${path}`);
  check(
    now.filter((file) => !before.includes(file)).length <= 1,
    `more than one file appeared: ${now.join(" ")}`,
  );
}

/** `1/2` runs every other test from the first, so that the halves can run side by side. */
const [half = 1, of = 1] = (process.env.BISMILLAH_SHARD ?? "1/1").split("/").map(Number);
let count = 0;
let failures = 0;
export async function test(name: string, run: (page: Page) => Promise<void>): Promise<void> {
  if (count++ % of !== half - 1) return;
  await device.clear();
  sealTo("");
  try {
    const page = await device.open();
    try {
      await run(page);
    } finally {
      page.close();
    }
    console.log(`  ok  ${name}`);
  } catch (error) {
    failures++;
    console.log(`FAIL  ${name}\n      ${error instanceof Error ? error.message : String(error)}`);
  }
}

export async function finish(): Promise<never> {
  await device.done();
  console.log(failures > 0 ? `\n${failures} failed` : "\nall passed");
  process.exit(failures > 0 ? 1 : 0);
}
