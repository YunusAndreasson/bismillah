import specimen from "../../docs/specimen.md?raw";
import { copy, saveReason } from "../core/copy.ts";
import { isError, type SaveError } from "../core/ipc.ts";
import { DocumentSession } from "../core/session.svelte.ts";
import type {
  Bridge,
  OpenedOwn,
  Origin,
  OwnText,
  Place,
  ReceivedText,
  RemovedText,
} from "./bridge.ts";
import { dated } from "./menu.ts";
import type { Page } from "./page.ts";
import {
  alreadyShowing,
  arrivedAs,
  exact,
  nameParts,
  receiving,
  refused,
  runStanding,
  type Frame,
  type Reading,
  type RunProgress,
} from "./receiving.ts";

export const UNNAMED = "Unnamed text";
const TAP = "Tap the page to write.";

export type Tone = "info" | "warning" | "error";

/** The quiet line's words. A name in any script stands isolated between them. */
export interface Line {
  before: string;
  stem: string;
  after: string;
  tone: Tone;
}

const words = (text: string, tone: Tone = "info"): Line => ({
  before: text,
  stem: "",
  after: "",
  tone,
});

function named(before: string, name: string | null, after: string, tone: Tone = "info"): Line {
  const { stem, ending } = nameParts(name ?? UNNAMED);
  return { before, stem, after: `${ending}. ${after}`.trimEnd(), tone };
}

const why = (error: unknown) =>
  saveReason(isError<SaveError>(error) ? error : { kind: "other", detail: "" });

const unreadable = () => "This text can't be read just now. Nothing has been changed.";

/** A text of the writer's own, while it's on the page. */
export class Own {
  readonly kind = "own";
  /** None until its first words are saved. */
  id = $state<string | null>(null);
  /** What's on the disk under its ID has no words in it. */
  empty: boolean;
  readonly copyOf: Origin | null;
  readonly session: DocumentSession;

  constructor(
    { id, text, copy_of }: Pick<OpenedOwn, "text" | "copy_of"> & { id: string | null },
    now: () => string,
    save: (own: Own, text: string) => Promise<void>,
  ) {
    this.id = id;
    this.empty = text === "";
    this.copyOf = copy_of;
    this.session = new DocumentSession({ id: 0, name: "", sample: false, read_only: false }, now, {
      save: (_, text, revision) => save(this, text).then(() => revision),
    });
  }
}

/** What's on the page. */
export type Open = Own | ({ readonly kind: "received" } & Reading) | { readonly kind: "sample" };

const ownId = (open: Open | null) => (open?.kind === "own" ? open.id : null);

/** A page that's ready to be shown. */
interface Next {
  open: Open;
  text: string;
  top: number;
  line: Line;
}

/**
 * The phone app's state (ADR-0027): what's on the page, what else can be opened, and what
 * the quiet line says. Rust and the editor stand behind `Bridge` and `Page`.
 *
 * Every change of page goes through one gate. The next text is at hand first, the words on
 * this page are on the disk, and then the page changes in one step, so there's no moment at
 * which something typed belongs to neither. If they can't be saved, the page stays.
 */
export class Phone {
  /** The writer's own texts, last edited first. */
  texts = $state.raw<OwnText[]>([]);
  removed = $state.raw<RemovedText[]>([]);
  received = $state.raw<ReceivedText[]>([]);
  /** How the last library print stands. It outlives a restart. */
  run = $state.raw<RunProgress | null>(null);
  open = $state.raw<Open | null>(null);
  /** The page has the keyboard. */
  writing = $state(false);
  #message = $state.raw<Line>(words(""));

  /** The quiet line. A text that isn't saved comes before anything else, and stays. */
  readonly line = $derived.by<Line>(() => {
    const open = this.open;
    if (open?.kind !== "own" || open.session.state.kind !== "failed") return this.#message;
    return words(
      `${copy.status.notSaved(open.session.state.error)}. Your words are only on this page, so it stays open.`,
      "error",
    );
  });

  /** What's shown when the line has nothing to say, and never announced. */
  readonly saving = $derived.by<string>(() => {
    const open = this.open;
    if (open?.kind !== "own" || this.line.before || this.line.stem) return "";
    if (open.session.state.kind === "saving") return copy.status.saving;
    return open.id === null ? "" : copy.status.saved;
  });

  readonly #io: Bridge;
  readonly #page: Page;
  /** Which change of page is under way, so that a slower one can't undo a newer. */
  #turning = 0;
  /** Counts what the line has said, so that a slow opening can't say its older words over
   * something newer: a print's arrival above all. */
  #said = 0;
  #ownListing = 0;
  #receivedListing = 0;
  #receivedCurrent = false;
  /** The library print coming in right now. */
  #liveRun: RunProgress | null = null;

  constructor(io: Bridge, page: Page) {
    this.#io = io;
    this.#page = page;
  }

  say(text: string, tone: Tone = "info"): void {
    this.#tell(words(text, tone));
  }

  #tell(line: Line): void {
    this.#said++;
    this.#message = line;
  }

  /** Opens the app on the page it was left on, or on the newest text, or on an empty page. */
  async start(): Promise<void> {
    const place = this.#io.place().catch(() => null);
    const run = this.#io.latestRun().catch(() => null);
    await Promise.all([this.refreshOwn(), this.refreshReceived()]);
    this.run ??= await run;
    const last = await place;
    // A print may have arrived meanwhile, or the writer begun: then the page is taken.
    if (this.#turning > 0) return;
    const pages = [
      () => (last ? this.#comeBack(last) : false),
      () => (this.texts[0] ? this.openOwn(this.texts[0].id) : false),
      () => (this.received[0] ? this.openReceived(this.received[0]) : false),
    ];
    for (const page of pages) {
      const turn = this.#turning;
      if (await page()) return;
      if (this.#turning > turn + 1) return;
    }
    this.#show(this.#blank());
    if (this.#said === 0) this.say(TAP);
  }

  async #comeBack({ page, top }: Place): Promise<boolean> {
    if (page.kind === "own")
      return this.texts.some((text) => text.id === page.id) && this.openOwn(page.id, top);
    for (const text of this.received) {
      const version = text.versions.find((v) => v.digest === page.digest);
      if (version) return this.openReceived(text, version, top);
    }
    return false;
  }

  async refreshOwn(): Promise<void> {
    const mine = ++this.#ownListing;
    try {
      const { texts, removed } = await this.#io.own();
      if (mine !== this.#ownListing) return;
      this.texts = texts;
      this.removed = removed;
    } catch {
      if (mine === this.#ownListing) this.#unlisted();
    }
  }

  async refreshReceived(): Promise<boolean> {
    const mine = ++this.#receivedListing;
    this.#receivedCurrent = false;
    try {
      const received = await this.#io.received();
      if (mine !== this.#receivedListing) return false;
      this.received = received;
      this.#receivedCurrent = true;
      return true;
    } catch {
      if (mine === this.#receivedListing) this.#unlisted();
      return false;
    }
  }

  #unlisted(): void {
    this.say("The texts on this phone can't be read just now.", "error");
  }

  // -------------------------------------------------------------------------------------
  // Changing the page.

  /** Shows what `load` brings, once this page's words are safe. A newer change wins. */
  async #turn(
    load: () => Promise<Next>,
    failed: (error: unknown) => string = unreadable,
  ): Promise<boolean> {
    const turn = ++this.#turning;
    const before = this.#said;
    let next: Next;
    try {
      next = await load();
    } catch (error) {
      if (turn === this.#turning && before === this.#said) this.say(failed(error), "error");
      return false;
    }
    if (!(await this.#settled(turn))) return false;
    // It's this very page, under the ID that its first save has given it since, and what was
    // loaded is older than what the writer sees.
    const id = ownId(next.open);
    if (id !== null && id === ownId(this.open)) return true;
    this.#show(next);
    if (before === this.#said) this.#tell(next.line);
    return true;
  }

  /** Whether the page can be left: everything on it is on the disk, words typed while that
   * was being done included. */
  async #settled(turn: number): Promise<boolean> {
    for (;;) {
      if (turn !== this.#turning) return false;
      const open = this.open;
      if (open?.kind !== "own" || !open.session.dirty) return true;
      if (!(await open.session.flush()) && open.session.state.kind === "failed") return false;
    }
  }

  #show({ open, text, top }: Next): void {
    const left = this.open;
    if (left?.kind === "own") {
      left.session.dispose();
      // Everything in it was deleted, so there's nothing to list.
      if (left.id !== null && left.empty) void this.#io.remove(left.id).catch(() => undefined);
    }
    this.open = open;
    this.#page.show(text, {
      label:
        open.kind === "own"
          ? "Your text"
          : open.kind === "sample"
            ? "A sample"
            : (open.name ?? UNNAMED),
      readOnly: open.kind !== "own",
      top,
    });
    void this.#remember(top);
  }

  #own(opened: ConstructorParameters<typeof Own>[0]): Own {
    return new Own(
      opened,
      () => this.#page.text(),
      async (own, text) => {
        const begins = own.id === null;
        // Begun, and emptied again before it was ever saved.
        if (begins && text === "") return;
        own.id = await this.#io.save(own.id, text);
        own.empty = text === "";
        if (begins) void this.#remember(0);
      },
    );
  }

  #blank(): Next {
    const open = this.#own({ id: null, text: "", copy_of: null });
    return { open, text: "", top: 0, line: words("") };
  }

  #opened(opened: OpenedOwn, top: number): Next {
    const { text, copy_of, mixed_line_endings } = opened;
    const mixed = mixed_line_endings
      ? "It mixes line endings, and your edits will be saved with one kind throughout."
      : "";
    const line = copy_of ? named("Your copy of ", copy_of.name, mixed) : words(mixed);
    return { open: this.#own(opened), text, top, line };
  }

  /** An empty page with the pen on it. Nothing is awaited unless words have yet to be saved,
   * because iOS brings its keyboard up only within the tap that asked for it. */
  async begin(): Promise<void> {
    const turn = ++this.#turning;
    if (this.open?.kind === "own" && this.open.session.dirty && !(await this.#settled(turn)))
      return;
    this.#show(this.#blank());
    this.#tell(words(""));
    this.#page.write();
  }

  async openOwn(id: string, top = 0): Promise<boolean> {
    // Its page holds more than its file does: what can be undone, and the place in it.
    if (ownId(this.open) === id) {
      this.#turning++;
      return true;
    }
    return this.#turn(async () => this.#opened(await this.#io.openOwn(id), top));
  }

  async openReceived(text: ReceivedText, version = text.versions[0], top = 0): Promise<boolean> {
    if (!version) return false;
    const { name, selection } = text;
    const part = selection ? "Part of " : "";
    return this.#turn(async () => {
      const opened = await this.#io.openReceived(version.digest);
      const open = {
        kind: "received",
        name,
        selection,
        digest: version.digest,
        exact: opened.exact,
      } as const;
      if (!opened.exact) {
        const changed = "This copy has changed since it arrived. Print it again for an exact one.";
        return { open, text: opened.text, top, line: named(part, name, changed, "warning") };
      }
      const date = dated(version.received_ms);
      const earlier =
        version.digest === text.versions[0]?.digest
          ? ""
          : `An earlier version${date ? `, from ${date}` : ""}. `;
      const line = named(part, name, `${earlier}${exact(opened.bytes)}`);
      return { open, text: opened.text, top, line };
    });
  }

  async showSample(): Promise<void> {
    await this.#turn(() =>
      Promise.resolve({
        open: { kind: "sample" } as const,
        text: specimen,
        top: 0,
        line: words("A sample."),
      }),
    );
  }

  /** The writer's own copy of the received text on the page, which stays as it came. */
  async editCopy(): Promise<void> {
    const open = this.open;
    if (open?.kind !== "received") return;
    const top = this.#page.top();
    await this.#turn(
      async () => this.#opened(await this.#io.copy(open.digest, open.name), top),
      (error) => `The copy couldn't be made — ${why(error)}. Nothing has been changed.`,
    );
  }

  /** The writer's copy of the received text on the page, if there is one. */
  get copyOfOpen(): OwnText | undefined {
    const open = this.open;
    if (open?.kind !== "received") return undefined;
    return this.texts.find((text) => text.copy_of?.digest === open.digest);
  }

  async remove(): Promise<void> {
    const open = this.open;
    if (open?.kind !== "own" || !(await this.#settled(++this.#turning)) || open.id === null) return;
    try {
      await this.#io.remove(open.id);
    } catch (error) {
      this.say(`This text couldn't be removed — ${why(error)}. It wasn't changed.`, "error");
      return;
    }
    // Written in meanwhile, it stays on the page, and its next save puts it back.
    if (this.open === open && !open.session.dirty) {
      this.#show(this.#blank());
      this.say(open.empty ? "Removed." : "Removed. It's under Your texts for 30 days.");
    }
    await this.refreshOwn();
  }

  async putBack({ id, removed_ms }: RemovedText): Promise<void> {
    let back: string;
    try {
      back = await this.#io.restore(id, removed_ms);
    } catch (error) {
      this.say(`This text couldn't be put back — ${why(error)}.`, "error");
      return;
    }
    await this.openOwn(back);
    await this.refreshOwn();
  }

  /** Shows the phone's own list of apps for the text on the page (ADR-0028), with every word on
   * it. Nothing is said of what comes of that, because only the app that's picked knows. */
  async share(): Promise<void> {
    const open = this.open;
    if (!(await this.#settled(this.#turning))) return;
    // Android stops drawing the page once its list is over it, and the menu would stay behind that.
    await this.#page.drawn();
    try {
      if (open?.kind === "own" && open.id !== null) await this.#io.shareOwn(open.id);
      else if (open?.kind === "received")
        await this.#io.shareReceived(open.digest, open.name ?? UNNAMED, open.selection);
      // An earlier try that failed isn't true any more.
      if (this.#message.tone === "error") this.say("");
    } catch (error) {
      this.say(`This text couldn't be shared — ${why(error)}. It wasn't changed.`, "error");
    }
  }

  async copyText(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.#page.text());
      this.say("The whole text is copied.");
    } catch {
      this.say("The text couldn't be copied. Nothing has been changed.", "error");
    }
  }

  // -------------------------------------------------------------------------------------
  // Writing.

  /** The words on the page changed. */
  edited(): void {
    if (this.open?.kind !== "own") return;
    this.#message = words("");
    this.open.session.edited();
  }

  /** The keyboard came or went. */
  wrote(on: boolean): void {
    this.writing = on;
    if (on && this.#message.tone === "info") this.#message = words("");
    if (!on) void this.keep();
  }

  /** Puts the page's words and the place in them on the disk now: a phone can end an app at
   * any time once it's out of sight. */
  async keep(): Promise<void> {
    const open = this.open;
    if (open?.kind === "own" && open.session.dirty) await open.session.flush();
    if (this.open === open) await this.#remember(this.#page.top());
  }

  async #remember(top: number): Promise<void> {
    const open = this.open;
    const page =
      open?.kind === "own" && open.id !== null
        ? ({ kind: "own", id: open.id } as const)
        : open?.kind === "received"
          ? ({ kind: "received", digest: open.digest } as const)
          : null;
    // Losing the place costs a scroll, so that isn't worth a word.
    if (page) await this.#io.setPlace({ page, top }).catch(() => undefined);
  }

  // -------------------------------------------------------------------------------------
  // Receiving prints.

  /** One QR code's text. What it did is on the quiet line, and a stray changes nothing. */
  async receive(text: string): Promise<Frame | { state: "refused" }> {
    let frame: Frame;
    try {
      frame = await this.#io.receive(text);
    } catch (error) {
      // A refused frame can follow a partial write, so the next one lists again.
      this.#receivedCurrent = false;
      this.say(refused(error), "error");
      return { state: "refused" };
    }
    if (frame.state === "receiving") {
      const progress = receiving(frame.resolved, frame.total);
      this.say(this.#liveRun ? `${runStanding(this.#liveRun)} ${progress}.` : progress);
    } else if (frame.state === "stored") {
      if (frame.run) await this.#runArrived(frame.run);
      else await this.#textArrived(frame);
    }
    return frame;
  }

  async #textArrived(frame: Extract<Frame, { state: "stored" }>): Promise<void> {
    this.#liveRun = null;
    const { name, selection, digest } = frame;
    const open = { kind: "received", name, selection, digest, exact: true } as const;
    const line = named(selection ? "Part of " : "", name, arrivedAs(frame.bytes, frame.sealed));
    // A still code completes on every frame, and the page mustn't rebuild each time.
    const repeat = this.open?.kind === "received" && alreadyShowing(this.open, frame);
    if (repeat) {
      this.#turning++;
      this.#tell(line);
    } else {
      const text = frame.text ?? "";
      await this.#turn(() => Promise.resolve({ open, text, top: 0, line }));
    }
    if (!repeat || frame.library_changed || !this.#receivedCurrent) await this.refreshReceived();
  }

  /** One text of a library print came in. The page stays as it is, so nothing moves under a
   * writer, unless there's nothing on it. */
  async #runArrived(run: RunProgress): Promise<void> {
    this.#liveRun = run;
    this.run = run;
    const turn = this.#turning;
    const before = this.#said;
    if (!(await this.refreshReceived()) || this.#turning !== turn || this.#said !== before) return;
    const first = this.received[0];
    if (this.#bare && first) {
      if (!(await this.openReceived(first)) || this.line.tone !== "info" || this.#liveRun !== run)
        return;
    }
    this.say(runStanding(run));
  }

  /** Nothing of the writer's is on the page, and the pen isn't either. */
  get #bare(): boolean {
    const open = this.open;
    if (open?.kind !== "own") return open?.kind !== "received";
    return open.id === null && !this.writing && this.#page.text() === "";
  }
}
