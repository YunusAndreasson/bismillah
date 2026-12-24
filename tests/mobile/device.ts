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
  /** Lets go of what the suite started. */
  done(): Promise<void>;
}

/** The app's page, and what the suites do on it. */
export abstract class Page {
  /** An expression's value in the page, awaited if it's a promise. */
  abstract evaluate<T>(expression: string): Promise<T>;
  /** Types where the caret is, through the webview's own input. */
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

  /** Taps the point that `place` finds, once it finds one: an expression for `{ x, y }`. */
  async #tapAt(place: string, what: () => string | Promise<string>): Promise<void> {
    type Point = { x: number; y: number } | null;
    const at = await until(() => this.evaluate<Point>(place), Boolean);
    if (!at) throw new Error(await what());
    await this.tap(at.x, at.y);
    // What a tap does, the editor's part of it above all, isn't done when the finger lifts.
    // Fingers and keyboards take longer than this too.
    await wait(150);
  }

  /** Taps the first of these buttons that says `label`. */
  #tapButton(buttons: string, label: string, what: () => string | Promise<string>) {
    return this.#tapAt(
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
  }

  openSheet = () => this.#tapButton(".quiet button", "Search", () => "there's no Search");
  closeSheet = () => this.#tapButton(".sheet .close", "Close", () => "no sheet is open");

  /** The sheet's rows, as they read. */
  rows(): Promise<string[]> {
    return this.evaluate<string[]>(
      "[...document.querySelectorAll('.sheet li button')].map((b) => b.textContent.trim())",
    );
  }

  async search(query: string): Promise<void> {
    await this.evaluate(`(() => {
      const input = document.querySelector('.sheet input');
      input.value = ${JSON.stringify(query)};
      input.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await wait(100);
  }

  tapRow(label: string): Promise<void> {
    return this.#tapButton(
      ".sheet li button",
      label,
      async () => `no row says "${label}": ${JSON.stringify(await this.rows())}`,
    );
  }

  /** The button at the end of the quiet line: *New*, or *Done* while writing. */
  tapEnd(says: "New" | "Done"): Promise<void> {
    return this.#tapButton(".quiet .end", says, () => `the button doesn't say ${says}`);
  }

  /** Taps the page where these words begin. */
  tapWords(text: string): Promise<void> {
    return this.#tapAt(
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
