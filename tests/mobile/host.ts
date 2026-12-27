import { execFileSync, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { existsSync, globSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { basename, join } from "node:path";
import { Key, remote } from "webdriverio";
import { setViewport } from "../app.ts";
import { freePort, REPO, startDriver, started } from "../driver.ts";
import { PACKAGE, Page, SCREEN, until, type Device, type Shared } from "./device.ts";

const BINARY = join(REPO, "mobile/src-tauri/target/debug/bismillah-mobile");

class HostPage extends Page {
  readonly browser: WebdriverIO.Browser;
  constructor(browser: WebdriverIO.Browser) {
    super();
    this.browser = browser;
  }
  async evaluate<T>(expression: string): Promise<T> {
    return (await this.browser.execute(`return (${expression});`)) as T;
  }
  /** One key at a time: WebKitWebDriver drops the second of two that are alike. */
  async type(text: string): Promise<void> {
    const keys: Record<string, string> = { "\n": Key.Enter, "\b": Key.Backspace };
    for (const key of text) await this.browser.keys(keys[key] ?? key);
  }
  async paste(): Promise<void> {
    await this.browser.keys([Key.Ctrl, "v"]);
  }
  /** With a mouse: WebKitGTK's driver has no finger. */
  protected async tap(x: number, y: number): Promise<void> {
    await this.browser
      .action("pointer", { parameters: { pointerType: "mouse" } })
      .move({ x: Math.round(x), y: Math.round(y) })
      .down()
      .up()
      .perform();
  }
  close = () => undefined;
}

/** The phone app on this computer, only through scripts/headless.sh (`mobile/host.sh`). */
export class Host implements Device {
  readonly emulator = false;
  readonly #root: string;
  /** Where the app keeps its folder: another place for each test. */
  #home = "";
  get #cache(): string {
    return join(this.#home, "cache");
  }
  #driver: ChildProcess | null = null;
  #page: HostPage | null = null;

  constructor() {
    const { BISMILLAH_TEST, XDG_DATA_HOME } = process.env;
    // These name a private folder there. Anywhere else this one would be somebody's own.
    if (!BISMILLAH_TEST || !XDG_DATA_HOME) throw new Error("Run this through scripts/headless.sh.");
    if (!existsSync(BINARY)) throw new Error(`No app at ${BINARY}: run mobile/host.sh.`);
    mkdirSync(XDG_DATA_HOME, { recursive: true });
    this.#root = XDG_DATA_HOME;
    process.once("exit", () => this.#end());
  }

  async open(): Promise<HostPage> {
    await this.kill();
    const port = await freePort();
    this.#driver = await startDriver(port, {
      XDG_DATA_HOME: this.#home,
      XDG_CACHE_HOME: this.#cache,
    });
    const browser = await remote({
      hostname: "127.0.0.1",
      port,
      // It would print every frame that the app was given when a test ended it.
      logLevel: "silent",
      capabilities: {
        "tauri:options": { application: BINARY, args: [] },
      } as WebdriverIO.Capabilities,
    });
    // A whole library's frames go through in one script.
    await browser.setTimeout({ script: 180_000 });
    const page = new HostPage(browser);
    this.#page = page;
    const ready = () =>
      page.evaluate<boolean>("typeof window.bismillahTest === 'object'").catch(() => false);
    if (!(await until(ready, Boolean))) throw new Error("the page never installed its test hook");
    await setViewport(browser, SCREEN.width, SCREEN.height);
    // No window manager gives it the keyboard here, and without that nothing in it has focus.
    const window = execFileSync("xdotool", ["search", "--onlyvisible", "--name", "^emotional$"], {
      encoding: "utf8",
    });
    execFileSync("xdotool", ["windowfocus", "--sync", window.trim().split("\n").at(-1) ?? ""]);
    if (!(await until(() => page.evaluate<boolean>("document.hasFocus()"), Boolean)))
      throw new Error("the window never got the keyboard");
    return page;
  }

  /** Ends the driver, and the app with all its processes. */
  #end(): ChildProcess | null {
    const driver = this.#driver;
    this.#driver = null;
    this.#page = null;
    if (!driver?.pid) return null;
    for (const pid of [...started(driver.pid), driver.pid]) {
      try {
        process.kill(pid, "SIGKILL");
      } catch {
        // It ended with one of the others.
      }
    }
    return driver;
  }

  async kill(): Promise<void> {
    const driver = this.#end();
    if (driver?.exitCode === null && driver.signalCode === null) await once(driver, "exit");
  }

  async clear(): Promise<void> {
    await this.kill();
    this.#home = mkdtempSync(join(this.#root, "phone-"));
    mkdirSync(join(this.#home, PACKAGE));
  }

  shell(command: string): Buffer {
    const cwd = join(this.#home, PACKAGE);
    return execFileSync("sh", ["-c", command], { cwd, maxBuffer: 1 << 28 });
  }

  async picture(): Promise<Buffer> {
    if (!this.#page) throw new Error("the app isn't running");
    return Buffer.from(await this.#page.browser.takeScreenshot(), "base64");
  }

  async shared(): Promise<Shared> {
    const [copy, ...more] = await until(
      () => globSync(join(this.#cache, PACKAGE, "shared/*/*")),
      (copies) => copies.length > 0,
    );
    if (!copy || more.length > 0)
      throw new Error(`the copies to share: ${[copy, ...more].join(" ")}`);
    const words = await until(
      () => globSync(join(this.#cache, PACKAGE, "shared/*.words")),
      (files) => files.length > 0,
    );
    return {
      name: basename(copy),
      bytes: readFileSync(copy),
      words: readFileSync(words[0] ?? "", "utf8"),
    };
  }

  opened = (): string | null => {
    const file = join(this.#cache, PACKAGE, "opened");
    if (!existsSync(file)) return null;
    const address = readFileSync(file, "utf8");
    rmSync(file);
    return address;
  };

  /** There's no phone to follow here, so the page is told. */
  async turn(page: Page, dark: boolean): Promise<void> {
    await page.evaluate(`window.bismillahTest.theme("${dark ? "dark" : "light"}")`);
  }

  async resize(width: number, height: number): Promise<void> {
    if (this.#page) await setViewport(this.#page.browser, width, height);
  }

  done = () => this.kill();
}
