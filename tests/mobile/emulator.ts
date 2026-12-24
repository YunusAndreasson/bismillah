import { execFileSync } from "node:child_process";
import { PACKAGE, Page, wait, type Device } from "./device.ts";

export function adb(...args: string[]): Buffer {
  return execFileSync("adb", args, { maxBuffer: 1 << 28 });
}

/** pidof fails while there's no such process, which only says so. */
function running(): string {
  try {
    return adb("shell", "pidof", PACKAGE).toString().trim();
  } catch {
    return "";
  }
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

  /** As Android's keyboards do: a word stays open until it's whole, with an apostrophe in it as
   * part of it, and what stands between words goes in by itself. */
  async type(text: string): Promise<void> {
    const parts = text.matchAll(/\n|[\p{L}\p{M}\p{N}]+(?:'[\p{L}\p{M}\p{N}]+)*|[^]/gu);
    for (const [part] of parts) {
      if (part === "\n") {
        const key = { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 };
        await this.#ask("Input.dispatchKeyEvent", { type: "keyDown", text: "\r", ...key });
        await this.#ask("Input.dispatchKeyEvent", { type: "keyUp", ...key });
        continue;
      }
      let word = "";
      for (const letter of /^[\p{L}\p{M}\p{N}]/u.test(part) ? part : "") {
        word += letter;
        const caret = { selectionStart: word.length, selectionEnd: word.length };
        await this.#ask("Input.imeSetComposition", { text: word, ...caret });
      }
      await this.#ask("Input.insertText", { text: part });
    }
  }

  async paste(): Promise<void> {
    const key = { key: "v", code: "KeyV", windowsVirtualKeyCode: 86, modifiers: 2 };
    await this.#ask("Input.dispatchKeyEvent", { type: "keyDown", ...key, commands: ["paste"] });
    await this.#ask("Input.dispatchKeyEvent", { type: "keyUp", ...key });
  }

  protected async tap(x: number, y: number): Promise<void> {
    await this.#ask("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    await this.#ask("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  }

  close = () => this.#socket.close();
}

/** Android's own emulator, which `mobile/run.sh test` starts and installs the app on. */
export class Emulator implements Device {
  readonly emulator = true;

  async open(): Promise<Page> {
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
      "chmod -R u+w . 2>/dev/null; find . -type d \\( -name received -o -name about -o -name runs -o -name writing -o -name removed \\) -exec rm -rf {} +; rm -f $(find . -name settings.json -o -name place.json); true",
    );
  }

  shell(command: string): Buffer {
    return adb("exec-out", "run-as", PACKAGE, "sh", "-c", command);
  }

  async picture(): Promise<Buffer> {
    await clearSystemDialog();
    return adb("exec-out", "screencap", "-p");
  }

  done(): Promise<void> {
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
