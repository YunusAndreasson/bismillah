#!/usr/bin/env node
/**
 * The website's screens and recordings, from the real app (web/src/assets/screens/,
 * web/public/media/demos/). Runs headless, never on the author's desktop, and works on
 * a scratch copy of the documents.
 *
 *   scripts/headless.sh node scripts/site-demos.ts [writing,zuhd,arabic,essays,suggestions,files,readme,letter]
 *   scripts/headless.sh node scripts/site-demos.ts writing,zuhd,arabic,essays,suggestions,files,letter narrow
 *
 * The window is no wider than its text needs, because the site shows it at about its own size and
 * the text has to be as large there as in the app. `narrow` records the same in a window near the
 * app's smallest, into target/site/narrow/, and the site shows those on a phone.
 *
 * One frame is taken after each key, so none is dropped, and frames.txt gives each its
 * time on screen at an ordinary typing pace (ffmpeg's concat format). Then, in web/:
 * scripts/media.sh demos encodes them, and scripts/screens.sh copies the stills, the
 * README's too (`readme` is its first picture, a still in the light theme).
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
/** Her pages, one for each state the site names: tonight's letter to her son, and what she
 * wrote on five other nights. Each recording types what is missing. */
const LETTER = "Letters/To my son.md";
const documents: Record<string, string> = {
  // A letter, begun badly on purpose. The rest is typed. The paragraphs are as long as they are
  // so that the top of either window ends on an empty line, and cuts no line in half.
  [LETTER]: [
    "# To my son",
    "",
    "I don’t know how to say this, so I’ll say it badly.",
    "",
    "You said eight. At nine I rang Yusuf’s mother, and then I rang her again. By half past I had stopped pretending to read, and put the book away.",
    "",
    "I stood at the window and counted the buses. The last one went by without stopping.",
  ].join("\n"),
  // Restless: her father, whose typewriter she has. Paragraphs that were fine, and one that isn't
  // finished. They leave an empty line at the top of either window too, once the last is typed.
  "Eleven radios.md": [
    "# Eleven radios",
    "",
    "My father repaired radios in the kitchen after we had gone to bed. I could tell how late it was by the voices. First the news, and long after that the hiss he seemed to like best.",
    "",
    "When he died we found eleven of them, all working.",
    "",
    "My mother had known about two.",
    "",
    "My brother wanted to sell them, and I agreed. Then I drove home with all eleven.",
    "",
    "I turned one on last night.",
  ].join("\n"),
  // Homesick: what she says instead is the Arabic for “in God's safekeeping”.
  "Sundays.md": "# Sundays\n\nMy mother never says goodbye on the phone. She says فِي",
  // Stubborn: the saying is in Ibn ʿAbd al-Barr, Jāmiʿ bayān al-ʿilm 1:294, and so is the
  // answer (web/GUIDELINES.md, Quotes).
  "Against writing.md": [
    "# Against writing",
    "",
    "“One word in the blood of your heart is better than ten in your books,” said a Bedouin, and some of the first scholars agreed.",
    "",
    "",
    "",
    "[^1]: Ibn ʿAbd al-Barr, *Jāmiʿ bayān al-ʿilm*, on the scholars who disliked writing.",
  ].join("\n"),
  // Tired: her son, years ago.
  "Ten past two.md": "# Ten past two\n\nHe said his first word today. I’m writing it down so I",
  // Missing someone: a list for an ordinary day, and the letter to her brother, which can't be
  // sent. The verse is al-Khansāʾ's, for her own brother, Ṣakhr.
  "Monday.md": ["# Monday", "", "- Bread and lemons", "- Ring the school", "- Shoes"].join("\n"),
  "Letters/To Ibrāhīm.md": [
    "# To Ibrāhīm",
    "",
    "They gave me your coat. I haven’t washed it.",
    "",
    "> يُذَكِّرُنِي طُلُوعُ الشَّمْسِ صَخْرًا",
    "> وَأَذْكُرُهُ لِكُلِّ غُرُوبِ شَمْسِ",
    "",
    "*The rising sun reminds me of Ṣakhr, and I remember him each time it sets.* Al-Khansāʾ made that for her brother, and I can’t improve on it.",
  ].join("\n"),
  // The film's lines, for the README.
  "How will we think.md": readFileSync(resolve(REPO, "web/src/content/her-page.md"), "utf8"),
};
const page = (name: string) => documents[name] ?? "";

const library = mkdtempSync(join(tmpdir(), "bismillah-site-"));
mkdirSync(join(library, "Letters"));
for (const [name, text] of Object.entries(documents))
  writeFileSync(join(library, name), `${text.trimEnd()}\n`);
// Names in the letter and in the essay's footnote, which their writer added long ago.
const config = join(process.env.XDG_CONFIG_HOME ?? library, "bismillah");
mkdirSync(config, { recursive: true });
writeFileSync(join(config, "dictionary.txt"), "Ibn\nYusuf\n");
const port = await freePort();
const driver = await startDriver(port);
const browser = await remote({
  hostname: "127.0.0.1",
  port,
  logLevel: "warn",
  capabilities: capabilities([]),
});

/** One demo's frames, each with the seconds it stays on screen. What a demo is named for has to
 * be there from its first frame, or within three seconds, because few visitors wait longer. */
class Reel {
  private readonly frames: string[] = [];
  private readonly dir: string;
  constructor(name: string) {
    this.dir = join(out, name);
    rmSync(this.dir, { recursive: true, force: true });
    mkdirSync(this.dir, { recursive: true });
  }
  async frame(seconds: number): Promise<void> {
    const png = Buffer.from(await browser.takeScreenshot(), "base64");
    const name = `${String(this.frames.length).padStart(3, "0")}.png`;
    writeFileSync(join(this.dir, name), png);
    this.frames.push(`file '${name}'\nduration ${seconds.toFixed(3)}`);
  }
  /** The frame the page shows before anything plays, or another one it needs. */
  still(name = "still", frame = this.frames.length - 1): void {
    cpSync(join(this.dir, `${String(frame).padStart(3, "0")}.png`), join(this.dir, `${name}.png`));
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
  /** A new paragraph: one Enter, which puts in the blank line. */
  async paragraph(): Promise<void> {
    await browser.keys(Key.Enter);
    await this.frame(0.8);
  }
  /** Types at an uneven pace, as hands do, without chance: the same reel every run. */
  async type(text: string, pace = 1): Promise<void> {
    for (const [i, ch] of [...text].entries()) {
      await browser.keys(ch);
      await this.frame(pace * (0.085 + 0.035 * ((i * 7) % 4) + (ch === " " ? 0.05 : 0)));
    }
  }
  /** Takes letters back, faster than they were typed. */
  async erase(letters: number): Promise<void> {
    for (let i = 0; i < letters; i++) {
      await browser.keys(Key.Backspace);
      await this.frame(0.05);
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
      // It shows while the page scrolls, and in a recording every key scrolls it.
      hooks.view.scrollDOM.style.scrollbarWidth = "none";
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

/** Scrolls the heading to the top, as a writer does who wants to see more of the page. */
async function scroll(): Promise<void> {
  await browser.execute(() => {
    const view = window.__bismillah?.view;
    const heading = view?.contentDOM.querySelector(".cm-line");
    if (!view || !heading) return;
    const top = heading.getBoundingClientRect().top - view.scrollDOM.getBoundingClientRect().top;
    view.scrollDOM.scrollTop += top - 8;
  });
  await browser.pause(1500); // the overlay scrollbar fades
}

const demos: Record<string, () => Promise<void>> = {
  /** Typewriter scrolling: the line being written stays where it is, and the page moves up. There
   * is enough above it for that from the first letter. The last two sentences are the ones she
   * keeps: at the end of the site she types them on paper (web/src/components/Tracks.astro). */
  async writing() {
    const reel = new Reel("writing");
    await browser.execute(() => window.__bismillah?.setTypewriter(true));
    await open(LETTER, page(LETTER).length);
    await reel.wait(1);
    reel.still("first", 0);
    await reel.paragraph();
    await reel.type(
      "For two hours I listened to the stairs. Then it was you, and I shouted.",
      0.55,
    );
    await reel.wait(1);
    await reel.paragraph();
    await reel.type("I said it badly. I was afraid for you, and the fear did the shouting.", 0.55);
    await reel.wait(3);
    await reel.frame(0.5);
    reel.still();
    reel.end();
    await browser.execute(() => window.__bismillah?.setTypewriter(false));
  },
  /** Restless. Zuhd lights only the paragraph she is stuck in, and goes with her to the last one,
   * which gets its ending. */
  async zuhd() {
    const reel = new Reel("zuhd");
    const text = page("Eleven radios.md");
    const word = "agreed";
    // Typewriter scrolling, the app's default, keeps the paragraph in the middle.
    await browser.execute(() => window.__bismillah?.setTypewriter(true));
    await open("Eleven radios.md", text.indexOf(word) + word.length);
    await browser.execute(() => window.__bismillah?.run("editor.toggleFocus"));
    await browser.pause(1500);
    await reel.wait(2);
    await caret(text.length);
    await reel.wait(1);
    await reel.type(" It was still tuned to his station.");
    await reel.wait(3);
    await reel.frame(0.5);
    reel.still();
    reel.end();
    await browser.execute(() => {
      window.__bismillah?.run("editor.toggleFocus");
      window.__bismillah?.setTypewriter(false);
    });
  },
  /** Homesick. Arabic in the middle of an English sentence, with its vowel marks. */
  async arabic() {
    const reel = new Reel("arabic");
    await open("Sundays.md", page("Sundays.md").length);
    await reel.wait(1);
    await reel.type(" أَمَانِ اللَّهِ");
    await reel.wait(1);
    await reel.type(", in God's safekeeping, and waits for me to hang up.", 0.85);
    await reel.wait(3);
    await reel.frame(0.5);
    reel.still();
    reel.end();
  },
  /** Stubborn. The claim gets its footnote, and then the objection to it. The note's mark
   * becomes a number once the caret has left it. */
  async essays() {
    const reel = new Reel("essays");
    const text = page("Against writing.md");
    const claim = text.indexOf("agreed.") + "agreed.".length;
    const note = "[^1]";
    await open("Against writing.md", claim);
    // A small window holds the page and its note once the opening is scrolled away.
    if (narrow) await scroll();
    await reel.wait(1);
    await reel.type(note);
    await reel.frame(0.7);
    await caret(claim + note.length + 2);
    await reel.wait(1);
    await reel.type("But I only know that because somebody wrote it down.");
    await reel.wait(3);
    await reel.frame(0.5);
    reel.still();
    reel.end();
  },
  /** Tired. No underline while the word is typed; then one suggestion, and the writer
   * takes it. */
  async suggestions() {
    const reel = new Reel("suggestions");
    await open("Ten past two.md", page("Ten past two.md").length);
    await reel.frame(0.4);
    await reel.type(" remmeber");
    // Long enough for the checker to have answered: the word is still being typed.
    await browser.pause(1200);
    await reel.frame(0.6);
    await reel.type(".");
    await browser.pause(1500);
    await settle(browser);
    await reel.frame(1.4);
    await browser.keys(Key.F7);
    await browser.pause(700);
    await reel.frame(1.8);
    reel.still();
    await browser.keys(Key.Enter);
    await browser.pause(700);
    await settle(browser);
    await reel.wait(2);
    await reel.frame(0.5);
    reel.end();
  },
  /** Missing someone. Three letters of a name, without its marks, find the letter. */
  async files() {
    const reel = new Reel("files");
    await open("Monday.md", page("Monday.md").length);
    await browser.keys([Key.Ctrl, "p"]);
    await browser.pause(600);
    await reel.frame(1.2);
    for (const [ch, rest] of [
      ["i", 0.32],
      ["b", 0.26],
      ["r", 1.7],
    ] as const) {
      await browser.keys(ch);
      await browser.pause(300);
      await reel.frame(rest);
    }
    reel.still();
    await browser.keys(Key.Enter);
    await browser.pause(900);
    await settle(browser);
    await reel.wait(3);
    await reel.frame(0.5);
    reel.still("last");
    reel.end();
  },
  /** How the page first shows the app (web/src/components/Opening.astro): a white sheet, and the
   * letter before there is anything in it. She begins with what he did, and takes it back. */
  async letter() {
    writeFileSync(join(library, LETTER), "# To my son\n\n");
    await browser.execute(() => window.__bismillah?.setTheme("light"));
    await open(LETTER, "# To my son\n\n".length);
    const reel = new Reel("letter");
    await reel.wait(1);
    reel.still("first", 0);
    const reproach = "You said eight";
    await reel.type(reproach, 0.8);
    await reel.wait(1);
    await reel.erase(reproach.length);
    await reel.wait(1);
    await reel.type("I don't know how to say this, so I'll say it badly.", 0.7);
    await reel.wait(3);
    await reel.frame(0.5);
    reel.still();
    reel.end();
    await browser.execute(() => window.__bismillah?.setTheme("dark"));
  },
  /** The page at rest, with the status line under it. */
  async readme() {
    await browser.execute(() => window.__bismillah?.setTheme("light"));
    await open("How will we think.md", page("How will we think.md").trimEnd().length);
    const reel = new Reel("readme");
    await reel.frame(1);
    reel.still();
    await browser.execute(() => window.__bismillah?.setTheme("dark"));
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
  await setViewport(browser, narrow ? 480 : 960, 600);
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
