import { execFileSync } from "node:child_process";
import { basename } from "node:path";
import {
  PACKAGE,
  Page,
  until,
  wait,
  type Device,
  type Keyboard,
  type MenuEntry,
  type Point,
  type Shared,
} from "./device.ts";
import { TestKeyboard } from "./keyboard.ts";

/** The suite's own app (keyboard/), which `mobile/run.sh test` installs beside the phone app. */
const HELPER = "org.bismillah.keys";

export function adb(...args: string[]): Buffer {
  return execFileSync("adb", args, { maxBuffer: 1 << 28 });
}

/** Between two letters, in milliseconds. Nobody types faster, and DevTools answers before the page
 * has drawn what it was sent. */
export const STROKE = 40;

/** pidof fails while there's no such process, which only says so. */
function running(): string {
  try {
    return adb("shell", "pidof", PACKAGE).toString().trim();
  } catch {
    return "";
  }
}

/** The first thing in any of the screen's windows that has one of these attributes, and its edges
 * in the screen's own pixels. A busy phone may have no answer, so it's asked until it has one. */
function onScreen(...attributes: string[]): Promise<number[] | null> {
  const look = (): number[] | null => {
    try {
      adb("shell", "rm -f /sdcard/screen.xml; uiautomator dump --windows /sdcard/screen.xml");
      const nodes = adb("exec-out", "cat", "/sdcard/screen.xml").toString().split("<node ");
      const node = nodes.find((each) => attributes.some((attribute) => each.includes(attribute)));
      const edges = node && /bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(node);
      return edges ? edges.slice(1).map(Number) : null;
    } catch {
      return null;
    }
  };
  return until(look, Boolean);
}

/** Touches the middle of what has these edges. */
function tapMiddle([left = 0, top = 0, right = 0, bottom = 0]: number[]): void {
  adb("shell", "input", "tap", String((left + right) / 2), String((top + bottom) / 2));
}

/** Chrome DevTools on the app's WebView, the only line into a phone's page we have. */
export class DevTools extends Page {
  #socket: WebSocket;
  #next = 0;
  #waiting = new Map<number, (reply: { result?: unknown; error?: unknown }) => void>();

  private constructor(socket: WebSocket) {
    super();
    this.#socket = socket;
    socket.addEventListener("message", (event) => {
      const reply = JSON.parse(String(event.data)) as {
        id?: number;
        result?: unknown;
        error?: unknown;
      };
      if (reply.id !== undefined) this.#waiting.get(reply.id)?.(reply);
    });
    // A socket that closes answers nothing, and node would exit on the unsettled wait.
    socket.addEventListener("close", () => {
      for (const answer of this.#waiting.values()) answer({ error: "the page went away" });
    });
  }

  static async connect(url: string): Promise<DevTools> {
    const socket = new WebSocket(url);
    await new Promise((done, fail) => {
      socket.addEventListener("open", done);
      socket.addEventListener("error", fail);
    });
    return new DevTools(socket);
  }

  async #ask<T>(method: string, params: object): Promise<T> {
    const id = ++this.#next;
    const reply = await new Promise<{ result?: unknown; error?: unknown }>((done) => {
      this.#waiting.set(id, done);
      this.#socket.send(JSON.stringify({ id, method, params }));
    });
    this.#waiting.delete(id);
    if (!reply.result) throw new Error(JSON.stringify(reply.error));
    return reply.result as T;
  }

  async evaluate<T>(expression: string): Promise<T> {
    const { result, exceptionDetails } = await this.#ask<{
      result: { value: T };
      exceptionDetails?: unknown;
    }>("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(JSON.stringify(exceptionDetails));
    return result.value;
  }

  /** As Gboard does on this page: each letter and each mark goes in by itself. */
  async type(text: string): Promise<void> {
    const press = async (key: string, code: number, text = ""): Promise<void> => {
      const it = { key, code: key, windowsVirtualKeyCode: code };
      await this.#ask("Input.dispatchKeyEvent", { type: "keyDown", ...(text && { text }), ...it });
      await this.#ask("Input.dispatchKeyEvent", { type: "keyUp", ...it });
    };
    for (const letter of text) {
      if (letter === "\n") await press("Enter", 13, "\r");
      else if (letter === "\b") await press("Backspace", 8);
      else await this.#ask("Input.insertText", { text: letter });
      await wait(STROKE);
    }
  }

  async paste(): Promise<void> {
    const key = { key: "v", code: "KeyV", windowsVirtualKeyCode: 86, modifiers: 2 };
    await this.#ask("Input.dispatchKeyEvent", { type: "keyDown", ...key, commands: ["paste"] });
    await this.#ask("Input.dispatchKeyEvent", { type: "keyUp", ...key });
  }

  protected async tap(x: number, y: number): Promise<void> {
    // Together, because on a busy machine the first answer can take as long as a finger that
    // rests, and that's no tap.
    await Promise.all([
      this.#ask("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }),
      this.#ask("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }),
    ]);
  }

  close = () => this.#socket.close();
}

/** Android's own emulator, which `mobile/run.sh test` starts and installs the app on. */
export class Emulator implements Device {
  readonly emulator = true;
  #keyboard: TestKeyboard | null = null;

  async open(): Promise<Page> {
    await clearSystemDialog();
    adb("shell", "am", "force-stop", PACKAGE);
    adb("shell", "am", "start", "-n", `${PACKAGE}/.MainActivity`);
    let lastError: unknown;
    for (let tries = 0; tries < 60; tries++) {
      await wait(500);
      try {
        const pid = running();
        if (!pid) continue;
        const port = adb("forward", "tcp:0", `localabstract:webview_devtools_remote_${pid}`)
          .toString()
          .trim();
        const list = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()) as {
          webSocketDebuggerUrl: string;
        }[];
        const target = list[0];
        if (!target) continue;
        const page = await DevTools.connect(target.webSocketDebuggerUrl);
        for (let tried = 0; tried < 60; tried++) {
          // Before the page has loaded, DevTools has no context to evaluate in.
          const ready = await page
            .evaluate<boolean>("typeof window.bismillahTest === 'object'")
            .catch(() => false);
          if (ready) return page;
          await wait(500);
        }
        throw new Error("the page never installed its test hook");
      } catch (error) {
        lastError = error;
      }
    }
    throw new Error(`could not reach the WebView: ${String(lastError)}`);
  }

  kill(): Promise<void> {
    const pid = running();
    if (pid) adb("shell", "run-as", PACKAGE, "kill", "-9", pid);
    return Promise.resolve();
  }

  async clear(): Promise<void> {
    await this.kill();
    // A test may have made its folders read-only.
    this.shell(
      "chmod -R u+w . 2>/dev/null; find . -type d \\( -name received -o -name about -o -name runs -o -name writing -o -name removed -o -name shared \\) -exec rm -rf {} +; rm -f $(find . -name settings.json -o -name place.json -o -name folders.json); true",
    );
    this.#helper("rm -f files/*");
  }

  shell(command: string): Buffer {
    return adb("exec-out", "run-as", PACKAGE, "sh", "-c", command);
  }

  /** A command in the folder of the suite's own app, where it keeps what it's given. */
  #helper(command: string): Buffer {
    return adb("exec-out", "run-as", HELPER, "sh", "-c", command);
  }

  async shared(): Promise<Shared> {
    const place = await onScreen('text="Test taker"');
    if (!place) throw new Error("Android's list doesn't offer the suite's own app");
    tapMiddle(place);
    // Not `ls`, which puts a backslash before every space.
    const kept = () => this.#helper("find files -type f 2>/dev/null").toString().trim();
    return { name: basename(await until(kept, Boolean)), bytes: this.#helper("cat files/*") };
  }

  async picture(): Promise<Buffer> {
    await clearSystemDialog();
    return adb("exec-out", "screencap", "-p");
  }

  async turn(page: Page, dark: boolean): Promise<void> {
    adb("shell", "cmd", "uimode", "night", dark ? "yes" : "no");
    const query = "matchMedia('(prefers-color-scheme: dark)').matches";
    if (
      (await until(
        () => page.evaluate<boolean>(query),
        (is) => is === dark,
      )) !== dark
    )
      throw new Error(`the page never turned ${dark ? "dark" : "light"}`);
  }

  enlarge(times: number): void {
    adb("shell", "settings", "put", "system", "font_scale", String(times));
  }

  clock(): boolean {
    const bar = /type=statusBars[^\n]*visible=(true|false)/.exec(
      adb("shell", "dumpsys", "window", "displays").toString(),
    );
    if (!bar) throw new Error("Android doesn't say whether its bar can be seen");
    return bar[1] === "true";
  }

  place = async (page: Page, word: string) => this.#screen(page, await page.whereIs(word));

  /** A place on the page, in the screen's own pixels. */
  async #screen(page: Page, { x, y }: Point): Promise<[x: string, y: string]> {
    const scale = await page.evaluate<number>("devicePixelRatio");
    const [left = 0, top = 0] = (await onScreen('class="android.webkit.WebView"')) ?? [];
    const pixels = (from: number, css: number) => String(Math.round(from + css * scale));
    return [pixels(left, x), pixels(top, y)];
  }

  async swipe(page: Page, from: Point, to: Point): Promise<void> {
    const places = [await this.#screen(page, from), await this.#screen(page, to)].flat();
    adb("shell", "input", "swipe", ...places, "400");
    await wait(500);
  }

  async back(): Promise<void> {
    adb("shell", "input", "keyevent", "BACK");
    await wait(300);
  }

  /** Through Android itself, because the menu isn't the page's. */
  async menu(page: Page, word: string, ...picks: MenuEntry[]): Promise<void> {
    const at = await this.#screen(page, await page.whereIs(word));
    // Android asks for half a second, and a busy emulator is late with the beginning.
    adb("shell", "input", "swipe", ...at, ...at, "1200");
    for (const pick of picks) {
      const place = await onScreen(`text="${pick}"`, `content-desc="${pick}"`);
      if (!place) throw new Error(`no menu over “${word}” offers “${pick}”`);
      tapMiddle(place);
      await wait(500);
    }
  }

  async keyboard(): Promise<Keyboard> {
    this.#keyboard ??= await TestKeyboard.take();
    return this.#keyboard;
  }

  done(): Promise<void> {
    if (this.#keyboard) TestKeyboard.putBack();
    this.#keyboard?.close();
    return Promise.resolve();
  }
}

/** On software rendering and under load, the emulator's own System UI can stop responding.
 * Its dialog takes focus, which hides the app's bars and covers screenshots. "Wait" is at
 * this place on the bismillah AVD's Pixel 7 screen. */
export async function clearSystemDialog(): Promise<void> {
  for (let tries = 0; tries < 5; tries++) {
    const focus = adb("shell", "dumpsys", "window").toString();
    if (!/mCurrentFocus=.*Not Responding/.test(focus)) return;
    adb("shell", "input", "tap", "322", "1368");
    await wait(1500);
  }
}
