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
  texts: { id: string; title: string | null; copy_of: { digest: string } | null }[];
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
  /** Gives the app a screen of this size, in CSS pixels, where that's ours to say. */
  resize?(width: number, height: number): Promise<void>;
  /** Rests a finger on this word, and picks from the menu that Android shows over it. */
  menu?(page: Page, word: string, ...picks: MenuEntry[]): Promise<void>;
  /** Draws a finger from one place on the page to another, where the page can be touched. */
  swipe?(page: Page, from: Point, to: Point): Promise<void>;
  /** The phone's own way back, where it has one. */
  back?(): Promise<void>;
  /** What another app is given when a text is shared. On the emulator it's an app of the suite's
   * own, picked from Android's list. This computer has no such list, so here it's the copy that
   * would have been handed over. */
  shared(): Promise<Shared>;
  /** From here on, a keyboard that types as the suite says, where there's Android to have one. */
  keyboard?(): Promise<Keyboard>;
  /** Lets go of what the suite started. */
  done(): Promise<void>;
}

export type MenuEntry = "Copy" | "Paste" | "Select all";
export type Shared = { name: string; bytes: Buffer };

export interface Keyboard {
  /** Holds each word open until it's whole, as many keyboards do. */
  words(text: string): Promise<void>;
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
  /** Types where the caret is, a letter at a time, through the webview's own input. */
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
  /** *Saving…* or *Saved*, which stand beside the status. */
  saving = () => this.evaluate<string>("document.querySelector('.saving').textContent");

  async waitForStatus(part: string): Promise<void> {
    const said = await until(this.status, (status) => status.includes(part));
    if (!said.includes(part)) throw new Error(`the status never said "${part}": ${said}`);
  }

  async waitForSaving(word: string): Promise<void> {
    const said = await until(this.saving, (saving) => saving === word);
    if (said !== word) throw new Error(`it never said "${word}": ${said}, ${await this.status()}`);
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

  /** The menu opens once its list is up to date, which takes a slow disk a moment. */
  async openMenu(): Promise<void> {
    await this.#tapButton(".quiet button", "Menu", () => "there's no Menu");
    const open = () => this.evaluate<boolean>("!!document.querySelector('.sheet .list')");
    if (!(await until(open, Boolean))) throw new Error("the menu didn't open");
  }

  /** The title of the sheet that's open, whether it's in sight or only read aloud. */
  sheet = () =>
    this.evaluate<string>(
      "document.querySelector('.sheet [role=heading]')?.textContent.trim() ?? 'none'",
    );

  /** The word at the foot of a sheet: *Back* inside the menu, and otherwise *Close*. */
  leave = (says: "Back" | "Close") =>
    this.#tapButton(".sheet .bar button", says, () => `it doesn't say ${says}`);

  /** Opens the menu and taps these in turn. */
  async choose(...labels: string[]): Promise<void> {
    await this.openMenu();
    for (const label of labels) await this.tapRow(label);
  }

  /** What can be tapped in the menu, as it reads, without the settings. */
  rows = () =>
    this.evaluate<string[]>(
      "[...document.querySelectorAll('.sheet .list button')].map((b) => b.innerText.replace(/\\s+/g, ' ').trim())",
    );

  async search(query: string): Promise<void> {
    await this.evaluate(`(() => {
      const input = document.querySelector('.sheet input[type=search]');
      input.value = ${JSON.stringify(query)};
      input.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await wait(100);
  }

  tapRow(label: string): Promise<void> {
    return this.#tapButton(
      ".sheet .list button",
      label,
      async () => `nothing says "${label}": ${JSON.stringify(await this.rows())}`,
    );
  }

  /** Taps a setting's value, where the menu shows the settings. */
  set(setting: string, value: string): Promise<void> {
    return this.#tapButton(
      `.sheet [aria-labelledby="setting-${setting}"] label`,
      value,
      () => `there's no ${value} for ${setting}`,
    );
  }

  /** The button at the end of the quiet line: *New*, or *Done* while writing. */
  tapEnd(says: "New" | "Done"): Promise<void> {
    return this.#tapButton(".quiet .end", says, () => `the button doesn't say ${says}`);
  }

  /** It says *Done* once the page has the keyboard. What's typed before that goes nowhere. */
  async waitForEnd(says: "New" | "Done"): Promise<void> {
    const label = () =>
      this.evaluate<string>("document.querySelector('.quiet .end').textContent.trim()");
    const said = await until(label, (text) => text === says);
    if (said !== says) throw new Error(`the button never said ${says}: ${said}`);
  }

  /** Takes up the pen on a new page. */
  async write(): Promise<void> {
    await this.tapEnd("New");
    await this.waitForEnd("Done");
  }

  /** Takes up the pen where these words begin. */
  async writeAt(words: string): Promise<void> {
    await this.tapWords(words);
    await this.waitForEnd("Done");
  }

  /** Puts the pen down. */
  async rest(): Promise<void> {
    await this.tapEnd("Done");
    await this.waitForEnd("New");
  }

  /** Taps the page where these words begin. */
  async tapWords(text: string): Promise<void> {
    await this.#tapAt(await this.whereIs(text));
  }

  /** Taps the empty page below the text. */
  async tapBelow(): Promise<void> {
    const at = await this.#point(
      `(() => {
        const last = [...document.querySelectorAll('.cm-line')].at(-1)?.getBoundingClientRect();
        return last && { x: last.left + last.width / 2, y: last.bottom + 60 };
      })()`,
      () => "there's no text on the page",
    );
    await this.#tapAt(at);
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
