import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Bridge, OpenedOwn, Origin, Place, ReceivedText, Settings } from "./bridge.ts";
import type { Page, Shown } from "./page.ts";
import { Phone } from "./phone.svelte.ts";
import type { Frame, RunProgress } from "./receiving.ts";
import { menuOf } from "./rows.ts";

/** Lets everything that isn't waiting for a timer or a gate finish. */
const settle = () => vi.advanceTimersByTimeAsync(0);

/** The page without an editor: what's on it, and what was asked of it. */
class FakePage implements Page {
  content = "";
  how: Shown | null = null;
  shows = 0;
  scrolled = 0;
  pen = false;
  phone: Phone | null = null;

  show(text: string, how: Shown): void {
    this.content = text;
    this.how = how;
    this.shows++;
    this.scrolled = how.top;
    this.pen = false;
  }
  text = () => this.content;
  top = () => this.scrolled;
  write(): void {
    this.pen = true;
    this.phone?.wrote(true);
  }
  rest(): void {
    this.pen = false;
    this.phone?.wrote(false);
  }
  drawn = () => Promise.resolve();
  can: Page["can"] = () => false;
  step = () => undefined;

  type(text: string): void {
    this.content = text;
    this.phone?.edited();
  }
}

type Stored = { text: string; copy_of: Origin | null; edited: number };

/** Rust without a disk. `fail` makes the next calls of a command fail, and a `gate` holds
 * them until it's opened. */
class FakeRust implements Bridge {
  texts = new Map<string, Stored>();
  gone = new Map<string, Stored>();
  prints: ReceivedText[] = [];
  bytes = new Map<string, string>();
  at: Place | null = null;
  runs: RunProgress | null = null;
  calls: string[] = [];
  fail: Partial<Record<keyof Bridge, unknown>> = {};
  gates: Partial<Record<keyof Bridge, Promise<void>>> = {};
  frames: Frame[] = [];
  #clock = 0;

  async #do(name: keyof Bridge, detail = ""): Promise<void> {
    this.calls.push(`${name}${detail && ` ${detail}`}`);
    await this.gates[name];
    if (name in this.fail) throw this.fail[name] as Error;
  }
  /** Holds every call of a command until the function it returns is called. */
  hold(name: keyof Bridge): () => void {
    let open: () => void = () => undefined;
    this.gates[name] = new Promise((done) => (open = done));
    return () => {
      this.gates[name] = undefined as never;
      open();
    };
  }

  write(text: string, copy_of: Origin | null = null): string {
    const id = (++this.#clock).toString(16).padStart(12, "0");
    this.texts.set(id, { text, copy_of, edited: this.#clock });
    return id;
  }
  print(name: string, text: string): string {
    const digest = `digest-${name}-${this.bytes.size}`;
    this.bytes.set(digest, text);
    const version = { digest, bytes: text.length, received_ms: ++this.#clock };
    const same = this.prints.find((p) => p.name === name);
    if (same) same.versions.unshift(version);
    else this.prints.unshift({ name, selection: false, versions: [version] });
    return digest;
  }

  received = async () => {
    await this.#do("received");
    return structuredClone(this.prints);
  };
  openReceived = async (digest: string) => {
    await this.#do("openReceived", digest);
    const text = this.bytes.get(digest);
    if (text === undefined) throw new Error("missing");
    return { text, bytes: text.length, exact: true };
  };
  receive = async () => {
    await this.#do("receive");
    const frame = this.frames.shift();
    if (!frame) throw new Error("no frame");
    return frame;
  };
  latestRun = async () => {
    await this.#do("latestRun");
    return this.runs;
  };
  own = async () => {
    await this.#do("own");
    const rows = [...this.texts].sort((a, b) => b[1].edited - a[1].edited);
    return {
      texts: rows.map(([id, { text, copy_of, edited }]) => ({
        id,
        title: text || null,
        edited_ms: edited,
        copy_of,
      })),
      removed: [...this.gone].map(([id, { text }]) => ({ id, title: text, removed_ms: 1 })),
    };
  };
  #open(id: string): OpenedOwn {
    const stored = this.texts.get(id);
    if (!stored) throw { kind: "removed" } as unknown as Error;
    return { id, text: stored.text, copy_of: stored.copy_of, mixed_line_endings: false };
  }
  openOwn = async (id: string) => {
    await this.#do("openOwn", id);
    return this.#open(id);
  };
  save = async (id: string | null, text: string) => {
    await this.#do("save", text);
    if (id === null) return this.write(text);
    const copy_of = this.texts.get(id)?.copy_of ?? null;
    this.texts.set(id, { text, copy_of, edited: ++this.#clock });
    return id;
  };
  copy = async (digest: string, name: string | null) => {
    await this.#do("copy", digest);
    return this.#open(this.write(this.bytes.get(digest) ?? "", { digest, name }));
  };
  remove = async (id: string) => {
    await this.#do("remove", id);
    const stored = this.texts.get(id);
    if (!stored) throw { kind: "removed" } as unknown as Error;
    this.texts.delete(id);
    if (stored.text) this.gone.set(id, stored);
    return null;
  };
  restore = async (id: string) => {
    await this.#do("restore", id);
    const stored = this.gone.get(id);
    if (!stored) throw { kind: "removed" } as unknown as Error;
    this.gone.delete(id);
    this.texts.set(id, stored);
    return id;
  };
  shareOwn = async (id: string) => {
    await this.#do("shareOwn", this.#open(id).text);
    return null;
  };
  shareReceived = async (digest: string, name: string, selection: boolean) => {
    await this.#do("shareReceived", `${digest} ${name}${selection ? " part" : ""}`);
    return null;
  };
  place = async () => {
    await this.#do("place");
    return this.at;
  };
  setPlace = async (place: Place) => {
    await this.#do("setPlace");
    this.at = place;
    return null;
  };
  phoneKey = () => Promise.reject(new Error("not here"));
  settings = () => Promise.reject(new Error("not here"));
  setSettings = () => Promise.reject(new Error("not here"));

  saved = () => this.calls.filter((call) => call.startsWith("save"));
  shared = () => this.calls.filter((call) => call.startsWith("share"));
}

const said = (phone: Phone) => phone.line.before + phone.line.stem + phone.line.after;

let page: FakePage;
let rust: FakeRust;
let phone: Phone;

beforeEach(() => {
  vi.useFakeTimers();
  page = new FakePage();
  rust = new FakeRust();
  phone = new Phone(rust, page);
  page.phone = phone;
});

const ownId = () => (phone.open?.kind === "own" ? phone.open.id : undefined);

const SETTINGS = {
  theme: "system",
  profile: "duo",
  size: "medium",
  margins: "medium",
  zuhd: "off",
  basmallah: "on",
  typewriter: "on",
  smart_punctuation: "on",
} as const;

const menu = (change: (patch: Partial<Settings>) => void = () => undefined) =>
  menuOf(phone, page, SETTINGS, { change, pair: () => undefined });
const actions = () => menu().page.map((act) => act.label);

describe("opening the app", () => {
  it("begins on an empty page that asks to be tapped, and keeps nothing until it's written on", async () => {
    await phone.start();
    expect(page.how?.readOnly).toBe(false);
    expect(said(phone)).toBe("Tap the page to write.");
    page.write();
    expect(said(phone)).toBe("");
    page.rest();
    await settle();
    expect(rust.texts.size).toBe(0);
    expect(rust.at).toBeNull();
  });

  it("comes back to the page and the place it was left at", async () => {
    const older = rust.write("older");
    rust.write("newer");
    rust.at = { page: { kind: "own", id: older }, top: 3 };
    await phone.start();
    expect(page.content).toBe("older");
    expect(page.how?.top).toBe(3);

    const digest = rust.print("a.md", "a print");
    rust.at = { page: { kind: "received", digest }, top: 2 };
    phone = new Phone(rust, page);
    await phone.start();
    expect(page.content).toBe("a print");
    expect(page.how).toMatchObject({ readOnly: true, top: 2 });
  });

  it("opens the newest text if that page is gone, and a print if there's nothing else", async () => {
    rust.at = { page: { kind: "own", id: "0000000000ff" }, top: 3 };
    rust.print("a.md", "a print");
    await phone.start();
    expect(page.content).toBe("a print");
    expect(said(phone)).toBe("a.md. Exact, 7 bytes");

    rust.write("mine");
    rust.at = { page: { kind: "own", id: "0000000000ff" }, top: 3 };
    phone = new Phone(rust, page);
    await phone.start();
    expect(page.content).toBe("mine");
  });

  it("leaves the page to a print that arrives while the app is still opening", async () => {
    rust.write("mine");
    const open = rust.hold("own");
    const starting = phone.start();
    rust.print("a.md", "arrived");
    rust.frames = [stored("a.md", "arrived")];
    await phone.receive("x");
    open();
    await starting;
    expect(page.content).toBe("arrived");
    expect(said(phone)).toContain("a.md. Exact");
  });

  it("still opens a page to write on if the lists can't be read, and says so", async () => {
    rust.fail.own = { kind: "unavailable" };
    await phone.start();
    expect(page.how?.readOnly).toBe(false);
    expect(phone.line).toMatchObject({ tone: "error" });
    expect(said(phone)).toContain("can't be read");
  });
});

describe("writing", () => {
  beforeEach(async () => {
    await phone.start();
    page.write();
  });

  it("makes a text of the first words, and saves later ones into the same text", async () => {
    page.type("بِسْمِ");
    expect(phone.saving).toBe("Saving…");
    expect(rust.texts.size).toBe(0);
    await vi.advanceTimersByTimeAsync(500);
    expect(phone.saving).toBe("Saved");
    const id = ownId();
    page.type("بِسْمِ ٱللَّهِ");
    await vi.advanceTimersByTimeAsync(500);
    expect([...rust.texts.keys()]).toEqual([id]);
    expect(rust.texts.get(id ?? "")?.text).toBe("بِسْمِ ٱللَّهِ");
    expect(rust.at).toEqual({ page: { kind: "own", id }, top: 0 });
  });

  it("begins one text, however slow its first save is", async () => {
    const open = rust.hold("save");
    page.type("a");
    await vi.advanceTimersByTimeAsync(500);
    page.type("ab");
    await vi.advanceTimersByTimeAsync(500);
    expect(rust.saved()).toEqual(["save a"]);
    open();
    await settle();
    expect(rust.saved()).toEqual(["save a", "save ab"]);
    expect(rust.texts.size).toBe(1);
  });

  it("begins nothing for words that were deleted before they were saved", async () => {
    page.type("a");
    page.type("");
    await vi.advanceTimersByTimeAsync(500);
    expect(rust.texts.size).toBe(0);
    expect(phone.saving).toBe("");
  });

  it("saves at once when the keyboard goes, with the place in the text", async () => {
    page.type("words");
    page.scrolled = 4;
    page.rest();
    await settle();
    expect(rust.texts.size).toBe(1);
    expect(rust.at?.top).toBe(4);
  });

  it("keeps saying that it isn't saved until it is", async () => {
    rust.fail.save = { kind: "disk_full" };
    page.type("words");
    await vi.advanceTimersByTimeAsync(500);
    expect(phone.line.tone).toBe("error");
    expect(said(phone)).toContain("Not saved — the disk is full.");
    expect(phone.saving).toBe("");
    phone.say("Something else.");
    expect(said(phone)).toContain("Not saved");
    page.type("words and more");
    expect(said(phone)).toContain("Not saved");
    // As when the writer comes back from making room.
    delete rust.fail.save;
    await phone.keep();
    expect(said(phone)).toBe("");
    expect([...rust.texts.values()].map((t) => t.text)).toEqual(["words and more"]);
  });
});

describe("changing the page", () => {
  it("saves this page's words before it opens another", async () => {
    const other = rust.write("other");
    const mine = rust.write("mine");
    await phone.start();
    page.type("mine, edited");
    await phone.openOwn(other);
    expect(rust.texts.get(mine)?.text).toBe("mine, edited");
    expect(page.content).toBe("other");
    // The page that was left writes nothing more.
    await vi.advanceTimersByTimeAsync(5_000);
    expect(rust.texts.get(other)?.text).toBe("other");
  });

  it("loses nothing that is typed while the other text is on its way", async () => {
    const other = rust.write("other");
    const mine = rust.write("mine");
    await phone.start();
    const opens = rust.hold("openOwn");
    const opening = phone.openOwn(other);
    await settle();
    page.type("typed while opening");
    const saves = rust.hold("save");
    opens();
    await settle();
    page.type("typed while saving");
    saves();
    await opening;
    expect(rust.texts.get(mine)?.text).toBe("typed while saving");
    expect(page.content).toBe("other");
  });

  it("stays if the words can't be saved, wherever the writer wants to go", async () => {
    const other = rust.write("other");
    const digest = rust.print("a.md", "a print");
    rust.write("mine");
    await phone.start();
    rust.fail.save = { kind: "disk_full" };
    page.type("only here");
    const shows = page.shows;
    expect(await phone.openOwn(other)).toBe(false);
    await phone.begin();
    await phone.showSample();
    await phone.remove();
    rust.frames = [stored("a.md", "a print", digest)];
    await phone.receive("x");
    expect(page.shows).toBe(shows);
    expect(page.content).toBe("only here");
    expect(said(phone)).toContain("it stays open");
    expect(rust.calls.some((call) => call.startsWith("remove"))).toBe(false);
  });

  it("goes to the last of two texts, however late the first one comes", async () => {
    const slow = rust.write("slow");
    const fast = rust.write("fast");
    rust.write("mine");
    await phone.start();
    const opens = rust.hold("openOwn");
    const first = phone.openOwn(slow);
    await settle();
    rust.gates = {};
    await phone.openOwn(fast);
    opens();
    expect(await first).toBe(false);
    expect(page.content).toBe("fast");
  });

  it("keeps the page as it is when its own row is tapped", async () => {
    const mine = rust.write("mine");
    await phone.start();
    page.type("mine, edited");
    const shows = page.shows;
    await phone.openOwn(mine);
    expect(page.shows).toBe(shows);
    expect(page.content).toBe("mine, edited");
  });

  it("never puts a text back as it was at its first save", async () => {
    await phone.start();
    // It's on the disk and in the list, and the answer with its ID is still on its way.
    const save = rust.save;
    let answer: () => void = () => undefined;
    const answered = new Promise<void>((done) => (answer = done));
    rust.save = async (id, text) => {
      const saved = await save(id, text);
      await answered;
      return saved;
    };
    page.type("first");
    await vi.advanceTimersByTimeAsync(500);
    await phone.refreshOwn();
    page.type("first and second");
    const opening = phone.openOwn(phone.texts[0]?.id ?? "");
    await settle();
    answer();
    await opening;
    expect(page.content).toBe("first and second");
    await phone.keep();
    expect([...rust.texts.values()]).toMatchObject([{ text: "first and second" }]);
  });

  it("says when a text can't be read, and stays where it was", async () => {
    rust.write("mine");
    await phone.start();
    expect(await phone.openOwn("0000000000ff")).toBe(false);
    expect(page.content).toBe("mine");
    expect(said(phone)).toContain("can't be read just now");
  });

  it("takes up the pen within the tap that asks for a new text", async () => {
    rust.write("mine");
    await phone.start();
    void phone.begin();
    // Nothing was awaited: iOS wouldn't bring its keyboard up after that.
    expect(page.pen).toBe(true);
    expect(page.content).toBe("");
  });

  it("keeps no text that was emptied", async () => {
    const mine = rust.write("mine");
    const other = rust.write("other");
    rust.at = { page: { kind: "own", id: mine }, top: 0 };
    await phone.start();
    page.type("");
    await phone.openOwn(other);
    await settle();
    expect([...rust.texts.keys()]).toEqual([other]);
    // And one that wasn't is never taken away by leaving it.
    await phone.begin();
    await settle();
    expect([...rust.texts.keys()]).toEqual([other]);
  });
});

describe("copies, and removing", () => {
  it("edits a copy where the received text was open, and leaves that text alone", async () => {
    const digest = rust.print("a/نص.md", "the exact words");
    await phone.start();
    page.scrolled = 4;
    await phone.editCopy();
    expect(page.how).toMatchObject({ readOnly: false, top: 4 });
    expect(said(phone)).toBe("Your copy of a/نص.md.");
    page.type("the edited words");
    await phone.keep();
    expect(rust.bytes.get(digest)).toBe("the exact words");
    expect([...rust.texts.values()]).toMatchObject([
      { text: "the edited words", copy_of: { digest, name: "a/نص.md" } },
    ]);
  });

  it("offers the copy that is there rather than another", async () => {
    rust.print("a.md", "exact");
    await phone.start();
    expect(actions()).toContain("Edit a copy");
    await phone.editCopy();
    await phone.refreshOwn();
    await phone.openReceived(phone.received[0] as ReceivedText);
    expect(actions()).toContain("Open your copy");
    expect(actions()).not.toContain("Edit a copy");
  });

  it("says why a copy couldn't be made", async () => {
    rust.print("a.md", "exact");
    await phone.start();
    rust.fail.copy = { kind: "disk_full" };
    await phone.editCopy();
    expect(said(phone)).toBe(
      "The copy couldn't be made — the disk is full. Nothing has been changed.",
    );
    expect(page.how?.readOnly).toBe(true);
  });

  it("removes a text with its last words, and puts it back", async () => {
    const mine = rust.write("mine");
    await phone.start();
    page.type("mine, edited");
    await phone.remove();
    expect(rust.gone.get(mine)?.text).toBe("mine, edited");
    expect(page.content).toBe("");
    expect(said(phone)).toBe("Removed. It's under Your texts for 30 days.");
    const removed = phone.removed[0];
    if (!removed) throw new Error("it isn't listed as removed");
    await phone.putBack(removed);
    expect(page.content).toBe("mine, edited");
    expect(phone.removed).toEqual([]);
  });

  it("doesn't promise a text back that had no words left in it", async () => {
    rust.write("mine");
    await phone.start();
    page.type("");
    await phone.remove();
    expect(said(phone)).toBe("Removed.");
    expect(phone.removed).toEqual([]);
  });

  it("keeps a text that is written in while it's being removed", async () => {
    const mine = rust.write("mine");
    await phone.start();
    const removes = rust.hold("remove");
    const removing = phone.remove();
    await settle();
    page.type("mine, and more");
    removes();
    await removing;
    expect(page.content).toBe("mine, and more");
    await phone.keep();
    expect(rust.texts.get(mine)?.text).toBe("mine, and more");
  });

  it("says why a text couldn't be removed, and keeps it on the page", async () => {
    rust.write("mine");
    await phone.start();
    rust.fail.remove = { kind: "read_only_volume" };
    await phone.remove();
    expect(said(phone)).toBe(
      "This text couldn't be removed — the disk is read-only. It wasn't changed.",
    );
    expect(page.content).toBe("mine");
  });
});

describe("sharing", () => {
  it("hands over the text with its last words, and says nothing of what comes of it", async () => {
    await phone.start();
    page.write();
    page.type("one");
    await vi.advanceTimersByTimeAsync(500);
    page.type("one two");
    await phone.share();
    expect(rust.shared()).toEqual(["shareOwn one two"]);
    expect(said(phone)).toBe("");
    expect(page.content).toBe("one two");
    expect(page.shows).toBe(1);
  });

  it("begins a text for words that were never saved", async () => {
    await phone.start();
    page.type("one");
    await phone.share();
    expect(rust.shared()).toEqual(["shareOwn one"]);
  });

  it("hands over a received text under the name it's shown by, and leaves its line alone", async () => {
    const digest = rust.print("Letters/a.md", "exact");
    await phone.start();
    await phone.share();
    expect(rust.shared()).toEqual([`shareReceived ${digest} Letters/a.md`]);
    expect(said(phone)).toContain("Letters/a.md. Exact, 5 bytes");
  });

  it("waits until the menu is off the screen", async () => {
    rust.write("mine");
    await phone.start();
    let drawn = (): void => undefined;
    page.drawn = () => new Promise((done) => (drawn = done));
    const sharing = phone.share();
    await vi.advanceTimersByTimeAsync(100);
    expect(rust.shared()).toEqual([]);
    drawn();
    await sharing;
    expect(rust.shared()).toEqual(["shareOwn mine"]);
  });

  it("hands over nothing while the last words can't be saved", async () => {
    await phone.start();
    page.type("mine");
    rust.fail.save = { kind: "disk_full" };
    await phone.share();
    expect(rust.shared()).toEqual([]);
    expect(said(phone)).toContain("Not saved — the disk is full");
  });

  it("says why it couldn't, until it can", async () => {
    rust.write("mine");
    await phone.start();
    rust.fail.shareOwn = { kind: "disk_full" };
    await phone.share();
    expect(phone.line.tone).toBe("error");
    expect(said(phone)).toBe("This text couldn't be shared — the disk is full. It wasn't changed.");
    delete rust.fail.shareOwn;
    await phone.share();
    expect(said(phone)).toBe("");
  });
});

describe("what the menu holds", () => {
  it("offers what fits the page that's open, and removing last of all", async () => {
    await phone.start();
    expect(actions()).toEqual([]);
    page.type("mine");
    await phone.keep();
    expect(actions()).toEqual(["Share this text", "Copy the whole text", "Remove this text"]);
    const digest = rust.print("a.md", "exact");
    rust.frames = [stored("a.md", "exact", digest)];
    await phone.receive("x");
    expect(actions()).toEqual(["Edit a copy", "Share this text", "Copy the whole text"]);
    await phone.showSample();
    expect(actions()).toEqual(["Copy the whole text"]);
  });

  it("keeps Undo and Redo together, so that neither takes the other's place", async () => {
    rust.write("mine");
    await phone.start();
    const steps = () =>
      menu()
        .page.filter((act) => act.stays)
        .map(({ label, off }) => `${label}${off ? ", not now" : ""}`);
    expect(steps()).toEqual([]);
    page.can = (step) => step === "redo";
    expect(steps()).toEqual(["Undo, not now", "Redo"]);
    page.can = () => true;
    expect(steps()).toEqual(["Undo", "Redo"]);
  });

  it("says which text is on the page, and what a copy is a copy of", async () => {
    rust.write("mine");
    rust.write("the exact words, edited", { digest: "digest", name: "Letters/نص.md" });
    await phone.start();
    const { texts } = menu();
    expect(texts).toMatchObject([
      { label: "the exact words, edited", under: "Copy of نص.md", here: true },
      { label: "mine", here: false },
    ]);
    // It's found by the name of the text it was made from too.
    expect(texts[0]?.aliases).toEqual(["Letters/نص.md"]);
  });

  it("lists the versions of the print on the page, once there are two", async () => {
    rust.print("a.md", "first");
    await phone.start();
    expect(menu().versions).toEqual([]);
    rust.print("a.md", "second");
    await phone.refreshReceived();
    const [latest, first] = menu().versions;
    expect(latest?.label).toMatch(/, latest$/);
    expect(first).toMatchObject({ here: true });
    await latest?.run();
    await settle();
    expect(page.content).toBe("second");
  });

  it("says how a library print stands until it has all arrived", async () => {
    await phone.start();
    expect(menu().standing).toBe("");
    phone.run = { have: 1, count: 2, lacks: [2], lacks_more: 0 };
    expect(menu().standing).toBe("1 of 2 texts are here. Still lacks 2.");
    phone.run = { have: 2, count: 2, lacks: [], lacks_more: 0 };
    expect(menu().standing).toBe("");
  });

  it("shows every value of a setting, and takes the one that's tapped", () => {
    const changed: unknown[] = [];
    const settings = menu((patch) => changed.push(patch)).settings.flat();
    const theme = settings.find((setting) => setting.id === "theme");
    expect(theme?.values).toMatchObject([
      { label: "System", on: true },
      { label: "Light", on: false },
      { label: "Dark", on: false },
    ]);
    theme?.values[2]?.choose();
    settings.find((setting) => setting.id === "zuhd")?.values[1]?.choose();
    expect(changed).toEqual([{ theme: "dark" }, { zuhd: "paragraph" }]);
    // Each has one value that's chosen, and all of them are found by their values.
    for (const { values, aliases } of settings) {
      expect(values.filter((value) => value.on)).toHaveLength(1);
      expect(aliases).toEqual(expect.arrayContaining(values.map((value) => value.label)));
    }
  });
});

const stored = (
  name: string,
  text: string | null,
  digest = `digest-${name}-0`,
  run: RunProgress | null = null,
): Frame => ({
  state: "stored",
  library_changed: true,
  digest,
  name,
  selection: false,
  bytes: text?.length ?? 1,
  sealed: true,
  text,
  run,
});

describe("prints arriving", () => {
  it("shows a print once the page's own words are saved", async () => {
    const mine = rust.write("mine");
    await phone.start();
    page.type("mine, edited");
    const digest = rust.print("a.md", "arrived");
    rust.frames = [stored("a.md", "arrived", digest)];
    await phone.receive("x");
    expect(rust.texts.get(mine)?.text).toBe("mine, edited");
    expect(page.content).toBe("arrived");
    expect(said(phone)).toBe("a.md. Exact, 7 bytes");
    expect(phone.received[0]?.name).toBe("a.md");
  });

  it("doesn't rebuild the page for a code that's still on the screen", async () => {
    await phone.start();
    const digest = rust.print("a.md", "arrived");
    rust.frames = [stored("a.md", "arrived", digest), stored("a.md", "arrived", digest)];
    await phone.receive("x");
    const shows = page.shows;
    await phone.receive("x");
    expect(page.shows).toBe(shows);
    expect(said(phone)).toBe("a.md. Exact, 7 bytes");
  });

  it("leaves the page to its writer while a library arrives", async () => {
    rust.write("mine");
    await phone.start();
    const run = { have: 1, count: 2, lacks: [2], lacks_more: 0 };
    const digest = rust.print("a.md", "arrived");
    rust.frames = [stored("a.md", null, digest, run)];
    await phone.receive("x");
    expect(page.content).toBe("mine");
    expect(said(phone)).toBe("1 of 2 texts are here. Still lacks 2.");
    expect(phone.run).toEqual(run);
  });

  it("shows a library's first text on an empty page, but not under a pen", async () => {
    const run = { have: 1, count: 2, lacks: [2], lacks_more: 0 };
    await phone.start();
    page.write();
    const digest = rust.print("a.md", "arrived");
    rust.frames = [stored("a.md", null, digest, run), stored("a.md", null, digest, run)];
    await phone.receive("x");
    expect(page.content).toBe("");
    page.rest();
    await phone.receive("x");
    expect(page.content).toBe("arrived");
    expect(said(phone)).toBe("1 of 2 texts are here. Still lacks 2.");
  });

  it("says why a print was refused, and lists again after the next", async () => {
    await phone.start();
    rust.fail.receive = "damaged";
    expect(await phone.receive("x")).toEqual({ state: "refused" });
    expect(said(phone)).toContain("nothing was stored");
  });
});
