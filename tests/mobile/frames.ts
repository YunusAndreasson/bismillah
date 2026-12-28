/** What the stick would show: frames drawn by its real printer and read back from their
 * pictures (crates/bismillah-print/examples/), and texts to print. */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { REPO } from "../driver.ts";

const frames = join(REPO, "target/debug/examples/frames");
const libraryFrames = join(REPO, "target/debug/examples/library_frames");
const scratch = mkdtempSync(join(tmpdir(), "bismillah-mobile-"));
process.once("exit", () => rmSync(scratch, { recursive: true, force: true }));

/** The key the next frames are sealed to: this phone's, `other`, or none. */
let sealedTo = "";
export function sealTo(key: string): void {
  sealedTo = key;
}

function drawn(example: string, args: string[]): string[] {
  return execFileSync(example, args, {
    maxBuffer: 1 << 28,
    env: { ...process.env, BISMILLAH_SEAL_TO: sealedTo },
  })
    .toString()
    .trim()
    .split("\n");
}

/** One text, as `count` frames for each fragment of it. */
export function print(
  bytes: Uint8Array,
  density: number,
  name: string,
  kind: string,
  count = 4,
): string[] {
  const file = join(scratch, "text");
  writeFileSync(file, bytes);
  return drawn(frames, [String(density), name, kind, String(count), file]);
}

/** A library as a folder on this machine, for `printLibrary`. */
export function writeLibrary(texts: Record<string, Uint8Array>): string {
  const folder = mkdtempSync(join(scratch, "library-"));
  for (const [name, bytes] of Object.entries(texts)) {
    mkdirSync(dirname(join(folder, name)), { recursive: true });
    writeFileSync(join(folder, name), bytes);
  }
  return folder;
}

/** A library print's frames, from the real `Playlist`. */
export function printLibrary(
  folder: string,
  density: number,
  from: number,
  count: number,
): string[] {
  return drawn(libraryFrames, [String(density), folder, String(from), String(count)]);
}

/** Text that doesn't compress away, with vocalised Arabic, IJMES and CRLF all through. */
export function chapter(bytes: number, seed: number): Buffer {
  const words = ["أَمَانَةٌ", "al-Ṭabarī", "بِسْمِ", "writer", "ٱللَّهِ", "ʿilm", "page", "زُهْد"];
  const out: Buffer[] = [Buffer.from([0xef, 0xbb, 0xbf])];
  let length = 3;
  while (length < bytes) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    const word = Buffer.from(
      `${words[(seed >>> 0) % words.length]}${String.fromCharCode(97 + ((seed >>> 8) % 26))}${
        (seed >>> 0) % 11 === 0 ? "\r\n" : " "
      }`,
    );
    out.push(word);
    length += word.length;
  }
  return Buffer.concat(out);
}

export const VOCALISED = Buffer.from("بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ\n");
export const BOM_CRLF = Buffer.from("\ufeffline one\r\nline two\r\n");
// A lone CR, trailing spaces, a NUL, and marks a normaliser would reorder.
export const AWKWARD = Buffer.from("a\rb  \n\0ََّّ é é");
