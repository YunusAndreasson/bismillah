import { copy, saveReason } from "../core/copy.ts";
import { isError, type SaveError } from "../core/ipc.ts";
import { DocumentSession } from "../core/session.svelte.ts";
import type {
  Bridge,
  Found,
  OpenedOwn,
  Origin,
  OwnText,
  Place,
  ReceivedText,
  RemovedText,
} from "./bridge.ts";
import { ALL, called, shelfOf } from "./contents.ts";
import type { Page, Spot } from "./page.ts";
import {
  alreadyShowing,
  arrivedAs,
  receiving,
  refused,
  runStanding,
  type Frame,
  type Reading,
  type RunProgress,
} from "./receiving.ts";
import { wordsOf } from "./words.ts";

/** Nothing is said of a save, because it's taken for granted. After this long it can't be. */
export const SLOW = 3000;
/** How long the line stays that only confirms something, and the one that can undo it. */
export const CONFIRMED = 4000;
export const OFFERED = 8000;

export type Tone = "info" | "warning" | "error";

/** What the app has to say, if anything. */
export interface Line {
  text: string;
  /** A text's name that ends it, in any script. */
  name?: string;
  tone: Tone;
  /** What can be done about it at once. */
  act?: { label: string; run: () => void };
}

const words = (text: string, tone: Tone = "info"): Line => ({ text, tone });
const SILENCE = words("");

const why = (error: unknown) =>
  saveReason(isError<SaveError>(error) ? error : { kind: "other", detail: "" });

const unreadable = () => "This text can't be read just now. Nothing has been changed.";
const CHANGED = "This copy has changed since it arrived. Print it again for an exact one.";

/** A text of the writer's own, while it's on the page. */
export class Own {
  readonly kind = "own";
  /** None until its first words are saved. */
  id: string | null = $state(null);
  /** What it goes by, as of its last save. */
  title: string | null = $state(null);
  folder: string | null = $state(null);
  /** Its save has been under way for so long that the writer has to know. */
  late = $state(false);
  /** What's on the disk under its ID has no words in it. */
  empty: boolean;
  readonly copyOf: Origin | null;
  readonly session: DocumentSession;

  constructor(
    { id, text, title, copy_of, folder }: Omit<OpenedOwn, "id"> & { id: string | null },
    now: () => string,
    save: (own: Own, text: string) => Promise<void>,
  ) {
    this.id = id;
    this.title = title;
    this.folder = folder;
    this.empty = text === "";
    this.copyOf = copy_of;
    this.session = new DocumentSession({ id: 0, name: "", sample: false, read_only: false }, now, {
      save: (_, text, revision) => save(this, text).then(() => revision),
    });
  }
}

/** What's on the page. */
export type Open = Own | ({ readonly kind: "received" } & Reading);

/** A text that something is done with: the one on the page, or another in the contents. */
export type Which =
  | Pick<Own, "kind" | "id">
  | ({ readonly kind: "received" } & Pick<Reading, "name" | "selection" | "digest">);

const ownId = (which: Which | null) => (which?.kind === "own" ? which.id : null);

/** Does each thing when the one before it is done. Rust answers calls side by side, and of two
 * the first can be the last to end. */
function inTurn(): (work: () => Promise<unknown>) => Promise<unknown> {
  let before: Promise<unknown> = Promise.resolve();
  return (work) => (before = before.then(work, work));
}

/** A page that's ready to be shown. */
interface Next {
  open: Open;
  text: string;
  at: Spot;
  line?: Line;
}

/**
 * The phone app's state (ADR-0027, ADR-0030): what's on the page, what else can be opened, and
 * what the app has to say, which is mostly nothing. Rust and the editor stand behind `Bridge`
 * and `Page`.
 *
 * Every change of page goes through one gate. The next text is at hand first, the words on
 * this page are on the disk, and then the page changes in one step, so there's no moment at
 * which something typed belongs to neither. If they can't be saved, the page stays.
 */
export class Phone {
  /** The writer's own texts, last edited first. */
  texts = $state.raw<OwnText[]>([]);
  removed = $state.raw<RemovedText[]>([]);
  /** The names of the writer's folders. */
  folders = $state.raw<string[]>([]);
  received = $state.raw<ReceivedText[]>([]);
  /** How the last library print stands. It outlives a restart. */
  run = $state.raw<RunProgress | null>(null);
  open = $state.raw<Open | null>(null);
  /** The page has the keyboard. */
  writing = $state(false);
  /** Every text is in view, and the page lies under them. */
  browsing = $state(false);
  /** What they're narrowed to, by its ID (contents.ts). */
  shelf = $state(ALL.id);
  #message = $state.raw<Line>(SILENCE);
  #fades: ReturnType<typeof setTimeout> | undefined;

  /** A text that isn't saved comes before anything else, and stays until it is. */
  readonly line = $derived.by<Line>(() => {
    const open = this.open;
    if (open?.kind === "own" && open.session.state.kind === "failed")
      return {
        ...words(
          `${copy.status.notSaved(open.session.state.error)}. Your words are only on this page, so it stays open.`,
          "error",
        ),
        act: { label: "Try again", run: () => void this.keep() },
      };
    if (open?.kind === "own" && open.late) return words("Not saved yet.", "warning");
    return this.#message;
  });

  /** Whether every word on the page is on the disk. */
  get saved(): boolean {
    return this.open?.kind !== "own" || !this.open.session.dirty;
  }

  readonly #io: Bridge;
  readonly #page: Page;
  /** Which change of page is under way, so that a slower one can't undo a newer. */
  #turning = 0;
  /** Counts what was said, so that a slow opening can't say its older words over something
   * newer: a print's arrival above all. */
  #said = 0;
  #ownListing = 0;
  #receivedListing = 0;
  #receivedCurrent = false;
  /** The library print coming in right now. */
  #liveRun: RunProgress | null = null;
  readonly #filing = inTurn();
  readonly #clock = inTurn();
  #begin: () => void = () => undefined;
  /** The app has the page that it begins with. */
  readonly #begun = new Promise<void>((done) => (this.#begin = done));

  constructor(io: Bridge, page: Page) {
    this.#io = io;
    this.#page = page;
  }

  say(text: string, tone: Tone = "info"): void {
    this.#tell(words(text, tone));
  }

  /** Says it. What only confirms goes away by itself, and a failure when the writer has seen it. */
  #tell(line: Line): void {
    this.#said++;
    clearTimeout(this.#fades);
    if (line.tone !== "info") {
      this.#message = { ...line, act: { label: "OK", run: () => this.hush() } };
      return;
    }
    this.#message = line;
    if (line !== SILENCE)
      this.#fades = setTimeout(() => this.hush(), line.act ? OFFERED : CONFIRMED);
  }

  /** There's nothing more to say. */
  hush(): void {
    clearTimeout(this.#fades);
    this.#message = SILENCE;
  }

  /** Opens the app on the page it was left on, or on the newest text, or on an empty page. */
  async start(): Promise<void> {
    await this.#first().finally(this.#begin);
  }

  async #first(): Promise<void> {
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
      const { texts, removed, folders } = await this.#io.own();
      if (mine !== this.#ownListing) return;
      this.texts = texts;
      this.removed = removed;
      this.folders = folders;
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
    if (id !== null && id === ownId(this.open)) {
      this.browsing = false;
      return true;
    }
    this.#show(next);
    if (before === this.#said) this.#tell(next.line ?? SILENCE);
    return true;
  }

  /** Whether the page can be left: everything on it is on the disk, words typed while that
   * was being done included. If they can't be saved, it's what the writer sees. */
  async #settled(turn: number): Promise<boolean> {
    for (;;) {
      if (turn !== this.#turning) return false;
      const open = this.open;
      if (open?.kind !== "own" || !open.session.dirty) return true;
      if (!(await open.session.flush()) && open.session.state.kind === "failed") {
        if (turn === this.#turning) this.browsing = false;
        return false;
      }
    }
  }

  #show({ open, text, at }: Next): void {
    const left = this.open;
    if (left?.kind === "own") {
      left.session.dispose();
      // Everything in it was deleted, so there's nothing to list.
      if (left.id !== null && left.empty) void this.#io.remove(left.id).catch(() => undefined);
    }
    this.open = open;
    this.browsing = false;
    this.#page.show(text, {
      label: open.kind === "own" ? (open.title ?? "New text") : called(open.name),
      readOnly: open.kind !== "own",
      at,
    });
    void this.#remember(typeof at === "number" ? at : at.from);
  }

  #own(opened: ConstructorParameters<typeof Own>[0]): Own {
    return new Own(
      opened,
      () => this.#page.text(),
      (own, text) => this.#save(own, text),
    );
  }

  async #save(own: Own, text: string): Promise<void> {
    const begins = own.id === null;
    // Begun, and emptied again before it was ever saved.
    if (begins && text === "") return;
    const late = setTimeout(() => (own.late = true), SLOW);
    try {
      const { id, title } = await this.#io.save(own.id, text, own.folder);
      own.id = id;
      own.title = title;
      own.empty = text === "";
      if (begins) void this.#remember(0);
    } catch (error) {
      // Felt once, and not again at every word that can't be saved either.
      if (own.session.state.kind !== "failed") this.#io.touch("failed");
      throw error;
    } finally {
      clearTimeout(late);
      own.late = false;
    }
  }

  #blank(folder: string | null = null): Next {
    const open = this.#own({ id: null, text: "", title: null, copy_of: null, folder });
    return { open, text: "", at: 0 };
  }

  #opened(opened: OpenedOwn, at: Spot): Next {
    return { open: this.#own(opened), text: opened.text, at };
  }

  /** Lists the texts again, with the one on the page as it is now. */
  async list(): Promise<void> {
    this.#page.rest();
    await this.keep();
    await this.refreshOwn();
  }

  /** All the texts, up to date before they show, or their rows would move under the finger. But
   * a disk that hangs doesn't keep the writer from them. Somebody who asks while the app still
   * starts gets them over its page. */
  async browse(): Promise<void> {
    await this.#begun;
    const turn = this.#turning;
    await Promise.race([this.list(), new Promise((done) => setTimeout(done, 1000))]);
    if (turn === this.#turning) this.browsing = true;
  }

  /** Where the texts have these words, for a search that goes further than their names. A disk
   * that can't be read, or hangs, leaves it at those. */
  async find(words: string): Promise<Record<string, Found>> {
    const nowhere: Record<string, Found> = {};
    return Promise.race([
      this.#io.search(words).catch(() => nowhere),
      new Promise<typeof nowhere>((done) => setTimeout(() => done(nowhere), SLOW)),
    ]);
  }

  /** An empty page with the pen on it, in the folder that's being looked at. Nothing is awaited
   * unless words have yet to be saved, because iOS brings its keyboard up only within the tap
   * that asked for it. */
  async begin(folder: string | null = null): Promise<void> {
    const turn = ++this.#turning;
    if (!this.saved && !(await this.#settled(turn))) return;
    this.#show(this.#blank(folder));
    this.#tell(SILENCE);
    this.#page.write();
  }

  async openOwn(id: string, at: Spot = 0): Promise<boolean> {
    // Its page holds more than its file does: what can be undone, and the place in it.
    if (ownId(this.open) === id) return this.#back(at);
    return this.#turn(async () => this.#opened(await this.#io.openOwn(id), at));
  }

  async openReceived(
    text: ReceivedText,
    version = text.versions[0],
    at: Spot = 0,
  ): Promise<boolean> {
    if (!version) return false;
    const { name, selection } = text;
    const { open } = this;
    if (open?.kind === "received" && open.name === name && open.digest === version.digest)
      return this.#back(at);
    return this.#turn(async () => {
      const { digest } = version;
      const { text, bytes, exact } = await this.#io.openReceived(digest);
      const open = { kind: "received", name, selection, digest, bytes, exact } as const;
      return { open, text, at, ...(!exact && { line: words(CHANGED, "warning") }) };
    });
  }

  /** To the page as it was left, with its place in the text unless there's another to go to. */
  #back(at: Spot = 0): true {
    this.#turning++;
    this.#page.go(at);
    this.browsing = false;
    return true;
  }

  /** The writer's own copy of the received text on the page, which stays as it came. */
  async edit(): Promise<void> {
    const open = this.open;
    if (open?.kind !== "received") return;
    const { digest, name } = open;
    const top = this.#page.top();
    const opened = await this.#turn(
      async () => ({
        ...this.#opened(await this.#io.copy(digest, name), top),
        line: { ...words("Your copy of "), name: called(name) },
      }),
      (error) => `The copy couldn't be made — ${why(error)}. Nothing has been changed.`,
    );
    if (opened) await this.refreshOwn();
  }

  /** The page's own text, if it's the one that's meant. Then not all of it may be on the disk yet,
   * and what's done with it is done to the page as well. */
  #onPage(which: Which | null): Own | null {
    const { open } = this;
    if (open?.kind !== "own" || which?.kind !== "own") return null;
    return which === open || (which.id !== null && which.id === open.id) ? open : null;
  }

  /** Keeps a text in this folder, or in none. */
  async file(folder: string | null, which: Which | null = this.open): Promise<void> {
    if (which?.kind !== "own") return;
    const open = this.#onPage(which);
    // What was tapped is chosen at once, however long the disk takes.
    if (open) open.folder = folder;
    this.texts = this.texts.map((text) => (text.id === which.id ? { ...text, folder } : text));
    await this.#filing(async () => {
      if (open?.id === null && open.session.dirty) await open.session.flush();
      const id = open?.id ?? which.id;
      // One that has yet to be saved begins in it, and one that was put elsewhere since is next.
      if (id === null || (open && open.folder !== folder)) return;
      try {
        const kept = await this.#io.file(id, folder);
        if (open?.folder === folder) open.folder = kept;
        await this.refreshOwn();
      } catch (error) {
        await this.refreshOwn();
        if (open && open.folder !== folder) return;
        if (open) open.folder = this.texts.find((text) => text.id === id)?.folder ?? null;
        this.say(`This text couldn't be moved — ${why(error)}. It wasn't changed.`, "error");
      }
    });
  }

  /** Deletes a text, which can be undone at once, and for 30 days after. From the page that leads to
   * the contents, and back again. */
  async remove(which: Which | null = this.open): Promise<void> {
    const open = this.#onPage(which);
    const { browsing } = this;
    if (open && !(await this.#settled(++this.#turning))) return;
    const id = open?.id ?? ownId(which);
    if (id === null) return;
    try {
      await this.#io.remove(id);
    } catch (error) {
      this.say(`This text couldn't be deleted — ${why(error)}. It wasn't changed.`, "error");
      return;
    }
    // Written in meanwhile, it stays on the page, and its next save puts it back.
    const gone = !open || (this.open === open && this.saved);
    if (gone && open) {
      this.#show(this.#blank());
      this.browsing = true;
    }
    await this.refreshOwn();
    // One without a word in it isn't kept.
    const removed = this.removed.find((text) => text.id === id);
    if (gone && removed && !open?.empty)
      this.#tell({
        ...words("Deleted"),
        act: { label: "Recover", run: () => void this.recover(removed, !browsing) },
      });
  }

  /** Puts a deleted text back, and opens it unless it was deleted in the contents. */
  async recover({ id, removed_ms }: RemovedText, opens = true): Promise<void> {
    let back: string;
    try {
      back = await this.#io.restore(id, removed_ms);
    } catch (error) {
      this.say(`This text couldn't be recovered — ${why(error)}.`, "error");
      return;
    }
    if (opens) await this.openOwn(back);
    else this.hush();
    await this.refreshOwn();
  }

  /** Shows the phone's own list of apps for a text (ADR-0028), with every word that's in it. Nothing
   * is said of what comes of that, because only the app that's picked knows. */
  async share(which: Which | null = this.open): Promise<void> {
    if (which === null) return;
    if (this.#onPage(which) && !(await this.#settled(this.#turning))) return;
    // Android stops drawing the page once its list is over it, and the sheet would stay behind that.
    await this.#page.drawn();
    try {
      const id = ownId(which);
      const message = wordsOf(await this.#read(which));
      if (id !== null) await this.#io.shareOwn(id, message);
      else if (which.kind === "received") {
        const { digest, name, selection } = which;
        await this.#io.shareReceived(digest, name ?? called(null), selection, message);
      }
      // An earlier try that failed isn't true any more.
      if (this.#message.tone === "error") this.hush();
    } catch (error) {
      this.say(`This text couldn't be shared — ${why(error)}. It wasn't changed.`, "error");
    }
  }

  /** Opens a link that was tapped on the page (ADR-0033). */
  async follow(address: string): Promise<void> {
    if (!(await this.#io.openLink(address).catch(() => false)))
      this.say("This link couldn't be opened");
  }

  async copyText(which: Which | null = this.open): Promise<void> {
    if (which === null) return;
    const { clipboard } = navigator;
    const blob = (text: string) => new Blob([text], { type: "text/plain" });
    try {
      if (this.#shown(which)) await clipboard.writeText(this.#page.text());
      // A phone lets an app copy only within the tap that asks for it, so the words follow.
      else
        await clipboard.write([new ClipboardItem({ "text/plain": this.#read(which).then(blob) })]);
      this.say("Copied");
    } catch {
      this.say("The text couldn't be copied. Nothing has been changed.", "error");
    }
  }

  #shown = (which: Which): boolean => which === this.open || this.#onPage(which) !== null;

  async #read(which: Which): Promise<string> {
    if (this.#shown(which)) return this.#page.text();
    const { text } =
      which.kind === "own"
        ? await this.#io.openOwn(which.id ?? "")
        : await this.#io.openReceived(which.digest);
    return text;
  }

  // -------------------------------------------------------------------------------------
  // Folders.

  /** Makes a folder and goes there, or to the one that has this name already. */
  async addFolder(name: string): Promise<void> {
    try {
      const made = await this.#io.addFolder(name);
      if (made === null) return;
      await this.refreshOwn();
      this.shelf = shelfOf(made);
    } catch (error) {
      this.say(`The folder couldn't be made — ${why(error)}.`, "error");
    }
  }

  async renameFolder(name: string, to: string): Promise<void> {
    try {
      const named = await this.#io.renameFolder(name, to);
      await this.refreshOwn();
      this.#refiled(name, named);
      // It stays in view under its new name.
      if (this.shelf === shelfOf(name)) this.shelf = shelfOf(named);
    } catch (error) {
      if (isError<SaveError>(error) && error.kind === "exists")
        this.#tell({ ...words("There's already a folder called ", "error"), name: to.trim() });
      else this.say(`The folder couldn't be renamed — ${why(error)}. It wasn't changed.`, "error");
    }
  }

  /** Deletes a folder and never a text: whatever was in it is in none. */
  async deleteFolder(name: string): Promise<void> {
    const { shelf } = this;
    const held = this.texts.some((text) => text.folder === name);
    try {
      await this.#io.deleteFolder(name);
    } catch (error) {
      this.say(`The folder couldn't be deleted — ${why(error)}. It wasn't changed.`, "error");
      return;
    }
    await this.refreshOwn();
    const undo = this.#refiled(name, null);
    const back = async (): Promise<void> => {
      try {
        await this.#io.restoreFolder(name);
      } catch (error) {
        this.say(`The folder couldn't be put back — ${why(error)}.`, "error");
        return;
      }
      this.hush();
      await this.refreshOwn();
      undo();
      this.shelf = shelf;
    };
    this.#tell({
      ...words(held ? "Folder deleted. Its texts are in All." : "Folder deleted"),
      act: { label: "Undo", run: () => void back() },
    });
  }

  /** The text on the page is in another folder too now, if it was in this one. */
  #refiled(from: string, to: string | null): () => void {
    const { open } = this;
    if (open?.kind !== "own" || open.folder !== from) return () => undefined;
    open.folder = to;
    return () => void (open.folder = from);
  }

  // -------------------------------------------------------------------------------------
  // Writing.

  /** The words on the page changed. */
  edited(): void {
    if (this.open?.kind !== "own") return;
    this.hush();
    this.open.session.edited();
  }

  /** The keyboard came or went, and the phone's clock with it. */
  wrote(on: boolean): void {
    this.writing = on;
    void this.#clock(() => this.#io.clock(!on));
    if (on && this.#message.tone === "info") this.hush();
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

  /** One QR code's text. The line says what it did, and a stray changes nothing. */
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
    const { name, selection, digest, bytes } = frame;
    const open = { kind: "received", name, selection, digest, bytes, exact: true } as const;
    const line = words(`${arrivedAs(bytes, frame.sealed)}.`);
    // A still code completes on every frame, and the page mustn't rebuild each time.
    const repeat = this.open?.kind === "received" && alreadyShowing(this.open, frame);
    if (repeat) {
      this.#back();
      this.#tell(line);
    } else {
      const text = frame.text ?? "";
      if (await this.#turn(() => Promise.resolve({ open, text, at: 0, line })))
        this.#io.touch("arrived");
    }
    if (!repeat || frame.library_changed || !this.#receivedCurrent) await this.refreshReceived();
  }

  /** One text of a library print came in. The page stays as it is, so nothing moves under a
   * writer, unless there's nothing on it. */
  async #runArrived(run: RunProgress): Promise<void> {
    this.#liveRun = run;
    if (run.have >= run.count && this.run?.have !== run.have) this.#io.touch("arrived");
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

  /** There's nothing on the page, no pen either, and nobody is looking for anything else. */
  get #bare(): boolean {
    const open = this.open;
    if (this.browsing || open?.kind === "received") return false;
    return !open || (open.id === null && !this.writing && this.#page.text() === "");
  }
}
