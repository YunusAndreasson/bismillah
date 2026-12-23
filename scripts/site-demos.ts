#!/usr/bin/env node
/**
 * The website's screens and recordings, from the real app (web/src/assets/screens/,
 * web/public/media/demos/). Runs headless, never on the author's desktop, and works on
 * a scratch copy of the documents.
 *
 *   scripts/headless.sh node scripts/site-demos.ts [writing,zuhd,arabic,essays,suggestions,files,hero]
 *   scripts/headless.sh node scripts/site-demos.ts writing,zuhd,arabic,essays,suggestions,files narrow
 *
 * `narrow` records the same in a window near the app's smallest, into target/site/narrow/:
 * the site shows those on a phone, where a wide window's text would be too small to read.
 *
 * One frame is taken after each key, so none is dropped, and frames.txt gives each its
 * time on screen at an ordinary typing pace (ffmpeg's concat format). Then, in web/:
 * scripts/media.sh demos encodes them, and scripts/screens.sh copies the stills.
 *
 * Needs `pnpm app:build` first. Writes target/site/<demo>/.
 */
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { Key, remote } from "webdriverio";
import { setViewport, settle, waitForApp } from "../tests/app.ts";
import { capabilities, freePort, REPO, startDriver } from "../tests/driver.ts";

const narrow = process.argv[3] === "narrow";
const out = resolve(REPO, narrow ? "target/site/narrow" : "target/site");
const herPage = readFileSync(join(REPO, "web/src/content/her-page.md"), "utf8").trim();
const [title = "", first = "", ...sections] = readFileSync(
  join(REPO, "MANIFESTO.md"),
  "utf8",
).split(/\n(?=## )/);
const documents: Record<string, string> = {
  "How will we think.md": herPage,
  // The heading waits for its mark: the recording types it.
  "Page.md": herPage.replace(/^# /, ""),
  "Manifesto/Attention.md": `${title}\n${first}`,
  ...Object.fromEntries(
    sections.map((text) => [`Manifesto/${text.slice(3, text.indexOf("\n"))}.md`, text]),
  ),
  "al-Fatiha.md": [
    "",
    "",
    "الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ",
    "",
    "*al-ḥamdu li-llāhi rabbi al-ʿālamīn*: praise belongs to God, Lord of the worlds.",
    "",
    "The word كتاب, *kitāb*, means book.",
  ].join("\n"),
  // The manifesto's own last words. The recording types the last cell of the table.
  "Essay.md": [
    // A narrow window has room for the question alone, with the table and picture below.
    ...(narrow
      ? ["An old letter has “shew”.[^1]"]
      : [
          "# Evolve or dissolve",
          "",
          "The word processor won for attention but we still attend. How will we think?[^1]",
          "",
          "An old letter has “shew”.",
        ]),
    "",
    "| Tool | At risk |",
    "|---|---|",
    "| Book | Memory |",
    "| Word processor | Attention |",
    "| Language model |  |",
    "",
    "![A page written by hand](notebook.jpg)",
    "",
    "[^1]: From the manifesto, *How will we think?*",
  ].join("\n"),
  // The letter on her laptop: a name for it, and nothing yet.
  "To my son.md": "# To my son\n\n",
  "Draft.md": "# A draft\n\nThis is the sentence I wrote yesterday, before",
  "ḥadīth.md": "# Ḥadīth\n\nNotes for the essay.",
};

const library = mkdtempSync(join(tmpdir(), "bismillah-site-"));
mkdirSync(join(library, "Manifesto"));
for (const [name, text] of Object.entries(documents))
  writeFileSync(join(library, name), `${text.trimEnd()}\n`);
// A still from the film, cropped to a strip, as a picture kept beside the text.
execFileSync("ffmpeg", [
  ...["-hide_banner", "-loglevel", "error"],
  ...["-i", join(REPO, "web/src/assets/stills/22-bismillah.jpg")],
  ...[
    "-vf",
    `crop=iw:iw*${narrow ? "0.36:0:(ih-oh)*0.55" : "0.16:0:(ih-oh)*0.28"}`,
    "-q:v",
    "2",
    join(library, "notebook.jpg"),
  ],
]);

const port = await freePort();
const driver = await startDriver(port);
const browser = await remote({
  hostname: "127.0.0.1",
  port,
  logLevel: "warn",
  capabilities: capabilities([]),
});

/** One demo's frames, each with the seconds it stays on screen. */
class Reel {
  private readonly frames: string[] = [];
  private readonly dir: string;
  constructor(name: string) {
    this.dir = join(out, name);
    rmSync(this.dir, { recursive: true, force: true });
    mkdirSync(this.dir, { recursive: true });
  }
  async frame(seconds: number): Promise<void> {
    const file = `${String(this.frames.length).padStart(3, "0")}.png`;
    writeFileSync(join(this.dir, file), Buffer.from(await browser.takeScreenshot(), "base64"));
    this.frames.push(`file '${file}'\nduration ${seconds.toFixed(3)}`);
  }
  /** The frame the page shows before anything plays, or another one it needs. */
  still(name = "still"): void {
    const last = String(this.frames.length - 1).padStart(3, "0");
    cpSync(join(this.dir, `${last}.png`), join(this.dir, `${name}.png`));
  }
  /** Nobody is typing: the caret goes out and comes back, as many times as asked. */
  async wait(blinks: number): Promise<void> {
    for (let i = 0; i < blinks; i++) {
      for (const hidden of [false, true]) {
        await browser.execute((off: boolean) => {
          window.__bismillah?.view.dom.toggleAttribute("data-caret-hidden", off);
        }, hidden);
        await browser.pause(60);
        await this.frame(0.53);
      }
    }
    await browser.execute(() => {
      window.__bismillah?.view.dom.toggleAttribute("data-caret-hidden", false);
    });
    await browser.pause(60);
  }
  /** Backspace held down: slow for the first letters, then faster. */
  async erase(count: number): Promise<void> {
    for (let i = 0; i < count; i++) {
      await browser.keys(Key.Backspace);
      await this.frame(i === 0 ? 0.34 : 0.045);
    }
  }
  /** Types at an uneven pace, as hands do, without chance: the same reel every run. */
  async type(text: string, pace = 1): Promise<void> {
    for (const [i, ch] of [...text].entries()) {
      await browser.keys(ch);
      await this.frame(pace * (0.085 + 0.035 * ((i * 7) % 4) + (ch === " " ? 0.05 : 0)));
    }
  }
  async press(seconds: number, ...keys: string[]): Promise<void> {
    await browser.keys(keys);
    await browser.pause(250);
    await this.frame(seconds);
  }
  end(): void {
    // The concat demuxer drops the last duration unless its file is named again.
    const last = `file '${String(this.frames.length - 1).padStart(3, "0")}.png'`;
    writeFileSync(join(this.dir, "frames.txt"), `${this.frames.join("\n")}\n${last}\n`);
    console.log(`${this.dir}: ${this.frames.length} frames`);
  }
}

async function open(name: string, caret: number): Promise<void> {
  await browser.execute(
    async (path: string, at: number) => {
      const hooks = window.__bismillah;
      await hooks?.open(path);
      if (!hooks) return;
      hooks.view.focus();
      hooks.view.dispatch({ selection: { anchor: at }, scrollIntoView: true });
    },
    join(library, name),
    caret,
  );
  await settle(browser);
  await browser.pause(1500); // the overlay scrollbar fades
}

/** Moves the caret within the open document. */
async function caret(at: number): Promise<void> {
  await browser.execute((anchor: number) => {
    window.__bismillah?.view.dispatch({ selection: { anchor }, scrollIntoView: true });
  }, at);
  await browser.pause(400);
  await settle(browser);
}

const demos: Record<string, () => Promise<void>> = {
  /** `#` and a space make the heading; leaving the line hides the mark. */
  async writing() {
    const reel = new Reel("writing");
    await open("Page.md", 0);
    await reel.frame(0.9);
    await browser.keys("#");
    await reel.frame(0.35);
    await browser.keys(" ");
    await browser.pause(250);
    await reel.frame(1.3);
    reel.still();
    await reel.press(0.35, Key.ArrowDown);
    await reel.press(1.2, Key.ArrowDown);
    reel.end();
  },
  /** Zuhd dims all but the paragraph, and follows the caret. */
  async zuhd() {
    const reel = new Reel("zuhd");
    const text = documents["Manifesto/Attention.md"] ?? "";
    const at = text.indexOf(" moved and restructured");
    // Typewriter scrolling, the app's default, keeps the paragraph in the middle.
    await browser.execute(() => window.__bismillah?.setTypewriter(true));
    await open("Manifesto/Attention.md", at);
    await browser.pause(1500);
    await reel.frame(1.1);
    await browser.execute(() => window.__bismillah?.run("editor.toggleFocus"));
    await browser.pause(500);
    await reel.frame(1.6);
    reel.still();
    // Down through the paragraph, however it wraps, and into the next one.
    const next = text.indexOf("This was a technological");
    let there = false;
    while (!there) {
      await browser.keys(Key.ArrowDown);
      await browser.pause(250);
      there = await browser.execute(
        (goal: number) => (window.__bismillah?.view.state.selection.main.head ?? goal) >= goal,
        next,
      );
      await reel.frame(there ? 1.6 : 0.16);
    }
    reel.end();
    await browser.execute(() => {
      window.__bismillah?.run("editor.toggleFocus");
      window.__bismillah?.setTypewriter(false);
    });
  },
  /** The transliteration keys, as the guide teaches them, and a full stop that stays one. */
  async arabic() {
    const reel = new Reel("arabic");
    await open("al-Fatiha.md", 0);
    await browser.execute(() => window.__bismillah?.setTransliteration(true));
    await reel.frame(0.8);
    await reel.type("# al-Fa=ti.ha");
    await reel.frame(1.4);
    reel.still();
    await caret((documents["al-Fatiha.md"] ?? "").trimEnd().length + "# al-Fātiḥa".length);
    await reel.frame(0.6);
    await reel.type(" The book of God is kita=b Alla=h.");
    await reel.frame(1.8);
    reel.end();
    await browser.execute(() => window.__bismillah?.setTransliteration(false));
  },
  /**
   * A table row is typed as Markdown and drawn as a grid once the caret has left it. The
   * brackets of a [sic] stay.
   */
  async essays() {
    const reel = new Reel("essays");
    const row = "| Language model | ";
    await open("Essay.md", (documents["Essay.md"] ?? "").indexOf(row) + row.length);
    await reel.frame(1.1);
    await reel.type("Thinking");
    await reel.frame(0.7);
    await caret((documents["Essay.md"] ?? "").indexOf("“shew”") + "“shew”".length);
    await reel.frame(1.2);
    await reel.type(" [sic]");
    await reel.frame(0.9);
    await browser.keys(Key.Escape);
    await browser.pause(700);
    await settle(browser);
    await reel.frame(2);
    reel.still();
    reel.end();
  },
  /** No underline while the word is typed; then one suggestion, accepted by the writer. */
  async suggestions() {
    const reel = new Reel("suggestions");
    await open("Draft.md", (documents["Draft.md"] ?? "").length);
    await reel.frame(0.8);
    await reel.type(" teh");
    // Long enough for the checker to have answered: the word is still being typed.
    await browser.pause(1200);
    await reel.frame(1.1);
    await reel.type(" light went.");
    await browser.pause(1500);
    await settle(browser);
    await reel.frame(1.3);
    await browser.keys(Key.F7);
    await browser.pause(700);
    await reel.frame(1.7);
    reel.still();
    await browser.keys(Key.Enter);
    await browser.pause(700);
    await settle(browser);
    await reel.frame(1.5);
    reel.end();
  },
  /** A name typed without its marks finds the file; then four letters find another. */
  async files() {
    const reel = new Reel("files");
    const find = async (text: string, rest: number) => {
      for (const [i, ch] of [...text].entries()) {
        await browser.keys(ch);
        await browser.pause(300);
        await reel.frame(i === text.length - 1 ? rest : 0.2);
      }
    };
    await open("How will we think.md", 0);
    await reel.frame(0.8);
    await browser.keys([Key.Ctrl, "p"]);
    await browser.pause(600);
    await reel.frame(0.7);
    await find("hadith", 1.8);
    reel.still();
    await browser.keys([Key.Ctrl, "a"]);
    await browser.keys(Key.Backspace);
    await browser.pause(300);
    await reel.frame(0.5);
    await find("memo", 1.3);
    await browser.keys(Key.Enter);
    await browser.pause(900);
    await settle(browser);
    await reel.frame(1.6);
    reel.end();
  },
  /**
   * The letter on her laptop, in a window the shape of each photograph's display
   * (web/scripts/photographs.py, DISPLAYS). She begins, takes it back, and begins again.
   */
  async hero() {
    // Large, because it is read across a room. No window is smaller than 480×360, so the
    // phone's gets larger letters still, and room for them without the opening.
    const [width, height, scale] = narrow ? [684, 360, 1.6] : [800, 433, 1.2];
    await setViewport(browser, width, height);
    await browser.execute(
      async (s: number, opening: boolean) => {
        window.__bismillah?.setBasmallah(opening);
        await window.__bismillah?.setScale(s);
      },
      scale,
      !narrow,
    );
    const letter = documents["To my son.md"] ?? "";
    writeFileSync(join(library, "To my son.md"), letter);
    await open("To my son.md", letter.length);
    // She has been writing, so the status line and the scrollbar have already left
    // (DESIGN.md §12).
    await browser.keys(["a", Key.Backspace]);
    await browser.pause(3000);
    const reel = new Reel("hero");
    await reel.frame(0.2);
    reel.still("first");
    await reel.wait(1);
    await reel.type("I was wrong about");
    await reel.wait(1);
    await reel.erase("I was wrong about".length);
    await reel.wait(2);
    await reel.type("I have started this letter four times.", 0.8);
    await reel.wait(3);
    await reel.frame(0.5);
    reel.still();
    reel.end();
  },
};

const wanted = (process.argv[2] ?? Object.keys(demos).join(",")).split(",");
try {
  await waitForApp(browser);
  await browser.execute(async (dir: string) => {
    const hooks = window.__bismillah;
    await hooks?.setLibrary(dir);
    hooks?.setTheme("dark");
    hooks?.setTypewriter(false);
  }, library);
  await setViewport(browser, narrow ? 480 : 1200, narrow ? 600 : 750);
  // Xvfb has no window manager to focus the window, and without focus there is no caret.
  const id = execFileSync("xdotool", ["search", "--onlyvisible", "--class", "bismillah"], {
    encoding: "utf8",
  })
    .trim()
    .split("\n")
    .at(-1);
  if (id) execFileSync("xdotool", ["windowfocus", "--sync", id]);
  for (const name of wanted) await demos[name]?.();
} finally {
  await browser.deleteSession().catch(() => undefined);
  driver.kill();
  rmSync(library, { recursive: true, force: true });
}
