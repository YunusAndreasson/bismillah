/** The phone app under test, whichever machine it runs on. */

export const PACKAGE = "org.bismillah.reader";
/** An iPhone's screen between its bars, in CSS pixels. */
export const SCREEN = { width: 390, height: 763 };

export type RunProgress = { have: number; count: number; lacks: number[]; lacks_more: number };
export type Result = { state: string; name?: string; bytes?: number; run?: RunProgress | null };
export type Doc = {
  name: string | null;
  selection: boolean;
  versions: { digest: string; bytes: number }[];
};
export type Own = {
  texts: {
    id: string;
    title: string | null;
    copy_of: { digest: string } | null;
    folder: string | null;
  }[];
  removed: { id: string; title: string | null }[];
};

export const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Asks until the answer fits: the app saves and loads in its own time, and a busy machine
 * gives it little. */
export async function until<T>(
  ask: () => T | Promise<T>,
  fits: (answer: T) => boolean,
): Promise<T> {
  let answer = await ask();
  for (let tries = 0; tries < 40 && !fits(answer); tries++) {
    await wait(250);
    answer = await ask();
  }
  return answer;
}

/**
 * Where the app runs. The emulator is Android itself. This computer runs the same Rust and
 * the same page in a window as large as a phone's, in WebKit, which is the iPhone's engine
 * too. It needs no Android tools and takes minutes, but it has no keyboard of its own, no
 * system bars, and nothing that ends the app but us.
 */
export interface Device {
  readonly emulator: boolean;
  /** Starts the app from nothing, ending one that runs. */
  open(): Promise<Page>;
  /** Ends the app without a word, as a phone does when it needs the memory. */
  kill(): Promise<void>;
  /** Ends the app, with nothing of what it has written left. */
  clear(): Promise<void>;
  /** Runs a command in the app's own folder. */
  shell(command: string): Buffer;
  /** What's on the screen, as a PNG. */
  picture(): Promise<Buffer>;
  /** Turns the phone light or dark, and the app with it. */
  turn(page: Page, dark: boolean): Promise<void>;
  /** Sets the size of type for every app on the phone, where there's a phone. */
  enlarge?(times: number): void;
  /** Gives the app a screen of this size, in CSS pixels, where that's ours to say. */
  resize?(width: number, height: number): Promise<void>;
  /** Rests a finger on this word, and picks from the menu that Android shows over it. */
  menu?(page: Page, word: string, ...picks: MenuEntry[]): Promise<void>;
  /** Draws a finger from one place on the page to another, where the page can be touched. */
  swipe?(page: Page, from: Point, to: Point): Promise<void>;
  /** The phone's own way back, where it has one. */
  back?(): Promise<void>;
  /** Whether the bar with the time and the network can be seen, where there is one. */
  clock?(): boolean;
  /** Where on the whole screen this word stands, in its own pixels. */
  place?(page: Page, word: string): Promise<[x: string, y: string]>;
  /** What another app is given when a text is shared. On the emulator it's an app of the suite's
   * own, picked from Android's list. This computer has no such list, so here it's the copy that
   * would have been handed over. */
  shared(): Promise<Shared>;
  /** The address that a tapped link would have opened here, once. A phone opens its browser. */
  opened?(): string | null;
  /** From here on, a keyboard that types as the suite says, where there's Android to have one. */
  keyboard?(): Promise<Keyboard>;
  /** Lets go of what the suite started. */
  done(): Promise<void>;
}

export type MenuEntry = "Copy" | "Paste" | "Select all";
/** `words` are what a message would say. Only the iPhone puts them in one, so Android has none. */
export type Shared = { name: string; bytes: Buffer; words?: string };

export interface Keyboard {
  /** Holds each word open until it's whole, as many keyboards do. */
  words(text: string): Promise<void>;
  /** Leaves this word open. */
  opens(word: string): Promise<void>;
  /** Opens this word again, which the caret is right behind. */
  takesUp(word: string): Promise<void>;
  /** Goes on with the word that's open and ends it, or begins one if it was told that none is. */
  goesOn(letters: string): Promise<void>;
  /** Puts another word there once this one is whole, as a space or Return comes. */
  corrects(word: string, instead: string, at?: " " | "\n"): Promise<void>;
  /** Puts in letter by letter, and makes sure that the keyboard still knows where the caret is. */
  letters(text: string): Promise<void>;
  /** Hands over every key at once, as a phone does that was busy meanwhile. */
  atOnce(text: string): Promise<void>;
}

/** A place on the page, in CSS pixels. */
export type Point = { x: number; y: number };

/** The app's page, and what the suites do on it. */
export abstract class Page {
  /** An expression's value in the page, awaited if it's a promise. */
  abstract evaluate<T>(expression: string): Promise<T>;
  /** Types where the caret is, a letter at a time, through the webview's own input. `\n` is the
   * return key, and `\b` takes back. */
  abstract type(text: string): Promise<void>;
  /** Pastes there what was copied last. */
  abstract paste(): Promise<void>;
  /** Touches the screen at a point, in CSS pixels. */
  protected abstract tap(x: number, y: number): Promise<void>;
  /** Stops listening. The app runs on. */
  abstract close(): void;

  /** Feeds frames until one finishes the text or is refused, and says what happened. */
  feed(parts: string[]): Promise<Result> {
    return this.evaluate<Result>(`(async () => {
      let last = { state: "none" };
      for (const part of ${JSON.stringify(parts)}) {
        last = await window.bismillahTest.receiveFrame(part);
        if (last.state === "stored" || last.state === "refused") break;
      }
      const { text, ...rest } = last;
      return rest;
    })()`);
  }

  /** Feeds every frame, as a run does, and says how the run last stood. */
  feedRun(parts: string[]): Promise<RunProgress | null> {
    return this.evaluate<RunProgress | null>(`(async () => {
      let run = null;
      for (const part of ${JSON.stringify(parts)}) {
        const frame = await window.bismillahTest.receiveFrame(part);
        if (frame.state === "stored") run = frame.run;
      }
      return run;
    })()`);
  }

  documents = () => this.evaluate<Doc[]>("window.bismillahTest.documents()");
  own = () => this.evaluate<Own>("window.bismillahTest.own()");
  shown = () => this.evaluate<string>("window.bismillahTest.shown()");
  status = () => this.evaluate<string>("window.bismillahTest.status()");
  /** Whether every word on the page is on the disk. The app itself says so only if they aren't. */
  saved = () => this.evaluate<boolean>("window.bismillahTest.saved()");

  /** Until the app says this, or has said it since the last `act`. */
  async waitForStatus(part: string): Promise<void> {
    const said = await until(
      () => this.evaluate<string>("[...window.said ?? [], bismillahTest.status()].join('\\n')"),
      (all) => all.includes(part),
    );
    if (!said.includes(part)) throw new Error(`the status never said "${part}": ${said.trim()}`);
  }

  /** Has the page itself keep what's said from here on. Some of it is there for only four seconds,
   * and Android can take longer than that to answer after a copy, while it shows its own sign. */
  readonly #listen = () =>
    this.evaluate(`(() => {
      window.said = [];
      window.listening ??= setInterval(() => window.said.push(bismillahTest.status()), 200);
    })()`);

  /** Until there are words on the page, and all of them are on the disk. */
  async waitForSaved(): Promise<void> {
    const kept = async () => (await this.shown()) !== "" && (await this.saved());
    if (!(await until(kept, Boolean)))
      throw new Error(`it was never saved: ${await this.status()}`);
  }

  /** The point that `place` finds, once it finds one: an expression for a `Point`. */
  async #point(place: string, what: () => string | Promise<string>): Promise<Point> {
    const at = await until(() => this.evaluate<Point | null>(place), Boolean);
    if (!at) throw new Error(await what());
    return at;
  }

  async #tapAt({ x, y }: Point): Promise<void> {
    await this.tap(x, y);
    // What a tap does, the editor's part of it above all, isn't done when the finger lifts.
    // Fingers and keyboards take longer than this too.
    await wait(150);
  }

  /** Taps the first of these buttons that says `label`. */
  async #tapButton(
    buttons: string,
    label: string,
    what: () => string | Promise<string>,
  ): Promise<void> {
    const at = await this.#point(
      `(() => {
        const button = [...document.querySelectorAll(${JSON.stringify(buttons)})]
          .find((b) => b.textContent.includes(${JSON.stringify(label)}));
        if (!button) return null;
        button.scrollIntoView({ block: 'nearest' });
        const { x, y, width, height } = button.getBoundingClientRect();
        return { x: x + width / 2, y: y + height / 2 };
      })()`,
      what,
    );
    await this.#tapAt(at);
  }

  readonly #has = (selector: string) =>
    this.evaluate<boolean>(`!!document.querySelector(${JSON.stringify(selector)})`);

  /** Waits until this is there, or isn't. */
  async #expect(selector: string, there: boolean, what: string): Promise<void> {
    const is = await until(
      () => this.#has(selector),
      (now) => now === there,
    );
    if (is !== there) throw new Error(what);
  }

  /** Whether every text is in view, and whether a sheet is. */
  browsing = () => this.#has(".contents.open");
  sheet = () => this.#has(".sheet");

  async expectBrowsing(on: boolean): Promise<void> {
    await this.#expect(".contents.open", on, `the contents ${on ? "didn't open" : "are open"}`);
    // They come in from the side, and a row is tapped where it ends up.
    await wait(300);
  }
  expectSheet = (on: boolean) =>
    this.#expect(".sheet", on, `the sheet ${on ? "didn't open" : "is still there"}`);

  /** The contents open once their lists are up to date, which takes a slow disk a moment. */
  async browse(): Promise<void> {
    if (await this.browsing()) return;
    await this.rest();
    await this.#tapButton(".top .back", "", () => "there's no way to the contents");
    await this.expectBrowsing(true);
  }

  /** The texts in view, each as it reads. */
  rows = () => this.#read(".contents .row");
  /** What the contents can be narrowed to. */
  shelves = () => this.#read(".contents .values label");
  readonly #read = (selector: string) =>
    this.evaluate<string[]>(
      `[...document.querySelectorAll(${JSON.stringify(selector)})].map((b) => b.innerText.replace(/\\s+/g, ' ').trim())`,
    );

  /** Taps a text in the contents. */
  tapRow(label: string): Promise<void> {
    return this.#tapButton(
      ".contents.open .row",
      label,
      async () => `nothing says "${label}": ${JSON.stringify(await this.rows())}`,
    );
  }

  shelf(label: string): Promise<void> {
    return this.#tapButton(
      ".contents .values label",
      label,
      async () => `there's no "${label}": ${JSON.stringify(await this.shelves())}`,
    );
  }

  /** Opens the contents and then the text that goes by this. */
  async openText(label: string): Promise<void> {
    await this.browse();
    await this.tapRow(label);
    await this.expectBrowsing(false);
  }

  /** Types this into a field of the app's own, whatever is in it. */
  async #fill(field: string, text: string): Promise<void> {
    await this.evaluate(`(() => {
      const input = document.querySelector(${JSON.stringify(field)});
      input.value = ${JSON.stringify(text)};
      input.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await wait(100);
  }

  /** A finger on the first of these that says this, as the page hears of one. It comes down near the
   * right edge, rests for so long, goes so far to the left, and lifts. */
  async #finger(on: string, label: string, { rest = 0, left = 0 }): Promise<void> {
    const touch = `(async () => {
      const on = [...document.querySelectorAll(${JSON.stringify(on)})]
        .find((e) => e.textContent.includes(${JSON.stringify(label)}));
      if (!on) return false;
      on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const { right, top, height } = on.getBoundingClientRect();
      const fire = (type, gone) => {
        const touch = { target: on, clientX: right - 10 - gone, clientY: top + height / 2 };
        on.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
          touches: type === 'touchend' ? [] : [touch],
          changedTouches: [touch],
        }));
      };
      fire('touchstart', 0);
      await new Promise((done) => setTimeout(done, ${rest}));
      for (let gone = 10; gone <= ${left}; gone += 10) fire('touchmove', gone);
      fire('touchend', ${left});
      return true;
    })()`;
    if (!(await until(() => this.evaluate<boolean>(touch), Boolean)))
      throw new Error(`nothing to touch says "${label}"`);
    // What gives way takes a moment, and so does what comes.
    await wait(400);
  }

  /** Swipes a text in the contents this far to the left. */
  swipeRow = (label: string, left: number) => this.#finger(".contents.open .row", label, { left });

  /** The words that a swipe has brought into view beside a text. A phone's width isn't a whole
   * number of CSS pixels. */
  beside = () =>
    this.evaluate<string[]>(`[...document.querySelectorAll('.contents .behind span')]
      .filter((e) => e.getBoundingClientRect().right < innerWidth + 1).map((e) => e.innerText)`);

  /** Taps them. */
  tapBeside = () =>
    this.#tapButton(".contents .behind span", "", () => "nothing is beside any of the texts");

  /** Holds a text in the contents, or the name of a folder there, until it says what can be done. */
  async hold(what: "row" | "folder", label: string): Promise<void> {
    const on = what === "row" ? ".contents.open .row" : ".contents.open .values label";
    await this.#finger(on, label, { rest: 600 });
    await this.expectSheet(true);
  }

  /** Makes a folder in the contents, where nothing moves while it's named. */
  async makeFolder(name: string): Promise<void> {
    const field = ".contents [type=text]";
    const row = () =>
      this.evaluate<number | null>(
        "document.querySelector('.contents .row')?.getBoundingClientRect().top ?? null",
      );
    const before = await row();
    await this.#tapButton(".contents .sideways > button", "New folder", () => "there's no way to");
    await this.#expect(field, true, "it can't be named");
    const now = await row();
    if (now !== before) throw new Error(`the first text went from ${before} to ${now}`);
    await this.#name(field, name);
  }

  /** Gives the folder that's held another name. */
  async rename(name: string): Promise<void> {
    await this.act("Rename");
    await this.#name(".sheet [type=text]", name);
    await this.expectSheet(false);
  }

  async #name(field: string, name: string): Promise<void> {
    await this.#expect(field, true, "it can't be named");
    await this.#fill(field, name);
    await this.evaluate(`document.querySelector(${JSON.stringify(field)}).blur()`);
    await this.#expect(field, false, "it's still being named");
  }

  /** The first line of the page that isn't more than halfway under its edge, without its marks. */
  topRow = () =>
    this.evaluate<string>(`(() => {
      const edge = document.querySelector('.cm-scroller').getBoundingClientRect().top;
      const middle = (l) => (({ top, bottom }) => (top + bottom) / 2)(l.getBoundingClientRect());
      const lines = [...document.querySelectorAll('.cm-line')].filter((l) => l.textContent);
      return lines.find((l) => middle(l) > edge)?.textContent ?? '';
    })()`);

  /** Says what Rust says when somebody taps the clock, which only an iPhone tells it. */
  async tapClock(): Promise<void> {
    await this.evaluate(
      `window.__TAURI_INTERNALS__.invoke("plugin:event|emit", { event: "clock", payload: null })`,
    );
  }

  /** Looks for these words, in the texts as well, and waits for the answer. */
  async search(query: string): Promise<void> {
    await this.#fill(".contents [type=search]", query);
    await this.#expect(".contents [aria-busy=true]", false, "it's still looking");
  }

  async pair(): Promise<void> {
    await this.browse();
    await this.#tapButton(".contents .pair", "Pair", () => "it can't be paired");
    await this.#expect(".sheet .key", true, "there's no key");
  }

  /** Opens what can be done with the text. */
  async more(): Promise<void> {
    if (await this.sheet()) return;
    await this.rest();
    // A tap here right after *Done* still means that.
    await wait(600);
    await this.#tapButton(".top .more", "", () => "there's nothing more");
    await this.expectSheet(true);
  }

  /** What it offers to do. */
  acts = () => this.#read(".sheet .acts button");

  /** Does one of those things. */
  async act(label: string): Promise<void> {
    await this.more();
    await this.#listen();
    await this.#tapButton(
      ".sheet .acts button",
      label,
      async () => `it doesn't offer "${label}": ${JSON.stringify(await this.acts())}`,
    );
  }

  /** Taps a value in the sheet. */
  async set(choice: string, value: string): Promise<void> {
    await this.more();
    await this.#tapButton(
      `.sheet [aria-labelledby="choice-${choice}"] label`,
      value,
      () => `there's no ${value} for ${choice}`,
    );
  }

  /** The values it has there, and the one that's chosen. */
  values = (choice: string) =>
    this.evaluate<{ all: string[]; chosen: string | null }>(`(() => {
      const labels = [...document.querySelectorAll('.sheet [aria-labelledby="choice-${choice}"] label')];
      return {
        all: labels.map((label) => label.innerText.trim()),
        chosen: labels.find((label) => label.querySelector(':checked'))?.innerText.trim() ?? null,
      };
    })()`);

  async nameFolder(): Promise<void> {
    await this.more();
    await this.#tapButton(".sheet .choice > button", "New", () => "there can't be a new folder");
    await this.#expect(".sheet [type=text]", true, "it can't be named");
  }

  /** Keeps the text in a folder that isn't there yet. */
  async fileInNew(folder: string): Promise<void> {
    await this.nameFolder();
    await this.#name(".sheet [type=text]", folder);
    // The first folder makes the sheet a line higher.
    const { chosen } = await until(
      () => this.values("folder"),
      (folders) => folders.chosen === folder,
    );
    if (chosen !== folder) throw new Error(`it's in ${chosen}`);
  }

  /** Puts the sheet away. */
  async putAway(): Promise<void> {
    await this.#tapButton(".sheet .grip", "", () => "there's no sheet to put away");
    await this.expectSheet(false);
  }

  /** What the line over the page calls the text, while it says so. */
  name = () =>
    this.evaluate<string>(
      "document.querySelector('.top h1.shown')?.innerText.replace(/\\s+/g, ' ').trim() ?? ''",
    );

  /** *Done* stands there while the page has the keyboard. What's typed before that goes nowhere. */
  expectWriting = (on: boolean) =>
    this.#expect(
      on ? ".top .done" : ".top .more",
      true,
      `the pen never went ${on ? "up" : "down"}`,
    );

  /** What stands beside the search, for a new text. */
  takePen = () => this.#tapButton(".contents .pen", "", () => "there's no pen");

  /** Takes up the pen on a new page, in the folder that's in view. */
  async write(): Promise<void> {
    await this.browse();
    await this.takePen();
    await this.expectWriting(true);
    await wait(300);
  }

  /** Takes up the pen where these words begin. */
  async writeAt(words: string): Promise<void> {
    await this.tapWords(words);
    await this.expectWriting(true);
  }

  /** Takes it up at the end, with a tap on the empty page below the text. */
  async writeOn(): Promise<void> {
    const at = await this.#point(
      `(() => {
        const last = [...document.querySelectorAll('.cm-line')].at(-1)?.getBoundingClientRect();
        return last && { x: last.left + last.width / 2, y: last.bottom + 60 };
      })()`,
      () => "there's no text on the page",
    );
    await this.#tapAt(at);
    await this.expectWriting(true);
  }

  /** The received text's own copy. */
  edit = () => this.#tapButton(".top button", "Edit", () => "it can't be edited");

  /** Puts the pen down, if it's up. */
  async rest(): Promise<void> {
    if (!(await this.#has(".top .done"))) return;
    await this.#tapButton(".top .done", "Done", () => "the pen isn't up");
    await this.expectWriting(false);
  }

  /** One of the letters over the keyboard, which lifts them when it comes. */
  async letter(letter: string): Promise<void> {
    await this.evaluate(`(async () => {
      const top = () => document.querySelector('.letters')?.getBoundingClientRect().top;
      for (let last = top(), still = 0; still < 5; still++) {
        await new Promise((done) => setTimeout(done, 100));
        const now = top();
        if (now !== last) still = 0;
        last = now;
      }
    })()`);
    await this.#tapButton(
      ".letters button",
      letter,
      () => `there's no ${letter} over the keyboard`,
    );
  }

  /** Presses the line over the page between its buttons, while somebody writes. */
  async pressBeside(): Promise<void> {
    const at = await this.#point(
      `(() => {
        const [format, done] = [...document.querySelectorAll('.top :is(.format, .done)')]
          .map((button) => button.getBoundingClientRect());
        return done && { x: (format.right + done.left) / 2, y: (done.top + done.bottom) / 2 };
      })()`,
      () => "the pen isn't up",
    );
    await this.#tapAt(at);
  }

  /** One of the formats over the keyboard, which *Aa* brings. */
  async format(name: string): Promise<void> {
    if (!(await this.#has(".formats"))) {
      await this.#tapButton(".top .format", "Aa", () => "the pen isn't up");
      await this.#expect(".formats", true, "the formats don't come");
    }
    await this.#tapButton(`.formats [aria-label="${name}"]`, "", () => `there's no ${name}`);
  }

  /** The ones that are lit. */
  formats = () =>
    this.evaluate<string[]>(`[...document.querySelectorAll('.formats [aria-pressed="true"]')]
      .map((button) => button.getAttribute('aria-label'))`);

  /** What stands beside the words of the app's own line. */
  answer = (label: string) =>
    this.#tapButton(".notice button", label, () => `it doesn't offer "${label}"`);

  /** Taps the page where these words begin. */
  async tapWords(text: string): Promise<void> {
    await this.#tapAt(await this.whereIs(text));
  }

  /** Where these words begin on the page. */
  whereIs(text: string): Promise<Point> {
    return this.#point(
      `(() => {
        const texts = document.createTreeWalker(
          document.querySelector('.cm-content'), NodeFilter.SHOW_TEXT);
        while (texts.nextNode()) {
          const node = texts.currentNode;
          const at = node.data.indexOf(${JSON.stringify(text)});
          if (at < 0) continue;
          const letter = document.createRange();
          letter.setStart(node, at);
          letter.setEnd(node, at + 1);
          const { left, top, height } = letter.getBoundingClientRect();
          return { x: left + 2, y: top + height / 2 };
        }
        return null;
      })()`,
      () => `the page doesn't show "${text}"`,
    );
  }
}
