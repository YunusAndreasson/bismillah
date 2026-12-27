import { once } from "node:events";
import { connect, type Socket } from "node:net";
import { createInterface } from "node:readline";
import { until, wait, type Keyboard } from "./device.ts";
import { adb, STROKE } from "./emulator.ts";

const SERVICE = "org.bismillah.keys/keys.Keys";
const SOCKET = "bismillah-keys";

/** What a keyboard holds open until it's whole: a word, with an apostrophe in it as part of it. */
const PARTS = /[\p{L}\p{M}\p{N}]+(?:'[\p{L}\p{M}\p{N}]+)*|[^]/gu;

type Call = "compose" | "more" | "take" | "end" | "commit" | "place" | "enter" | "ready";

/**
 * The suite's own keyboard (keyboard/Keys.java), which `mobile/run.sh test` installs. Gboard on
 * the emulator puts in every letter by itself. Others hold a word open and put it in again with
 * each letter, and DevTools can't do that beside a real keyboard, because the keyboard ends a
 * word that isn't its own.
 */
export class TestKeyboard implements Keyboard {
  readonly #socket: Socket;
  readonly #waiting: ((answer: string) => void)[] = [];

  private constructor(socket: Socket) {
    this.#socket = socket;
    createInterface({ input: socket }).on("line", (answer) => this.#waiting.shift()?.(answer));
  }

  /** Makes it the phone's keyboard, until `putBack`. */
  static async take(): Promise<TestKeyboard> {
    adb("shell", "ime", "enable", SERVICE);
    adb("shell", "ime", "set", SERVICE);
    await until(
      () => adb("shell", "cat", "/proc/net/unix").toString(),
      (sockets) => sockets.includes(`@${SOCKET}`),
    );
    const port = Number(adb("forward", "tcp:0", `localabstract:${SOCKET}`).toString());
    const socket = connect(port, "127.0.0.1");
    await once(socket, "connect");
    return new TestKeyboard(socket);
  }

  /** Gives the phone the keyboard it came with. */
  static putBack(): void {
    adb("shell", "ime", "reset");
  }

  #ask(call: Call, text = ""): Promise<string> {
    return new Promise((done) => {
      this.#waiting.push(done);
      this.#socket.write(`${call} ${Buffer.from(text).toString("base64")}\n`);
    });
  }

  async #do(call: Call, text?: string): Promise<void> {
    const answer = await this.#ask(call, text);
    if (answer !== "ok") throw new Error(`the keyboard's ${call}: ${answer}`);
  }

  /** Android gives it the page a moment after the page has the focus. */
  async #ready(): Promise<void> {
    const answer = await until(
      () => this.#ask("ready"),
      (said) => said === "ok",
    );
    if (answer !== "ok") throw new Error(`the keyboard has no page: ${answer}`);
  }

  async opens(word: string): Promise<void> {
    await this.#ready();
    let open = "";
    for (const letter of word) {
      open += letter;
      await this.#do("compose", open);
      await wait(STROKE);
    }
  }

  async takesUp(word: string): Promise<void> {
    await this.#ready();
    await this.#do("take", word);
    await wait(STROKE);
  }

  async goesOn(letters: string): Promise<void> {
    await this.#ready();
    for (const letter of letters) {
      await this.#do("more", letter);
      await wait(STROKE);
    }
    await this.#do("end");
  }

  async words(text: string): Promise<void> {
    await this.#ready();
    for (const [part] of text.matchAll(PARTS)) {
      if (part === "\n") {
        await this.#do("enter");
      } else {
        if (/^[\p{L}\p{M}\p{N}]/u.test(part)) await this.opens(part);
        await this.#do("commit", part);
      }
      await wait(STROKE);
    }
  }

  async corrects(word: string, instead: string, at: " " | "\n" = " "): Promise<void> {
    await this.opens(word);
    await this.#do("commit", instead);
    await (at === " " ? this.#do("commit", at) : this.#do("enter"));
    await wait(STROKE);
  }

  async letters(text: string): Promise<void> {
    await this.#ready();
    for (const letter of text) {
      await this.#do("commit", letter);
      await wait(STROKE);
    }
    // What Android says of the last letters can take a busy emulator a while.
    const place = await until(
      () => this.#ask("place"),
      (said) => said === "ok",
    );
    if (place !== "ok") throw new Error(`the keyboard lost the caret: ${place}`);
  }

  async atOnce(text: string): Promise<void> {
    await this.#ready();
    await Promise.all(
      Array.from(text, (letter) =>
        letter === "\n" ? this.#do("enter") : this.#do("commit", letter),
      ),
    );
  }

  close(): void {
    this.#socket.destroy();
  }
}
