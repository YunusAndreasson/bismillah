import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Bridge, OpenedOwn, Origin, Place, ReceivedText, Settings, Touch } from "./bridge.ts";
import { ALL, folders, shelfOf, shelves } from "./contents.ts";
import type { Page, Shown, Spot } from "./page.ts";
import { CONFIRMED, OFFERED, Phone, SLOW } from "./phone.svelte.ts";
import type { Frame, RunProgress } from "./receiving.ts";
import { aboutText, contentsOf } from "./rows.ts";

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
    this.scrolled = 0;
    this.go(how.at);
    this.pen = false;
  }
  text = () => this.content;
  top = () => this.scrolled;
  go(at: Spot): void {
    if (at !== 0) this.scrolled = typeof at === "number" ? at : at.from;
  }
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

type Stored = { text: string; copy_of: Origin | null; folder: string | null; edited: number };

/** Rust without a disk. `fail` makes the next calls of a command fail, and a `gate` holds
 * them until it's opened. */
class FakeRust implements Bridge {
  texts = new Map<string, Stored>();
  gone = new Map<string, Stored>();
  folders: string[] = [];
  /** The texts that a deleted folder had. */
  emptied = new Map<string, Stored[]>();
  prints: ReceivedText[] = [];
  bytes = new Map<string, string>();
  at: Place | null = null;
  runs: RunProgress | null = null;
  calls: string[] = [];
  fail: Partial<Record<keyof Bridge, unknown>> = {};
  gates: Partial<Record<keyof Bridge, Promise<void>>> = {};
  frames: Frame[] = [];
  /** What a message would say of each text that was shared. */
  messages: (string | null)[] = [];
  touches: Touch[] = [];
  /** Whether the phone's own bar with the clock can be seen. */
  bar = true;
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

  write(text: string, note: Partial<Stored> = {}): string {
    const id = (++this.#clock).toString(16).padStart(12, "0");
    this.texts.set(id, { text, copy_of: null, folder: null, edited: this.#clock, ...note });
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
      texts: rows.map(([id, { text, copy_of, folder, edited }]) => ({
        id,
        title: text || null,
        edited_ms: edited,
        copy_of,
        folder,
      })),
      removed: [...this.gone].map(([id, { text }]) => ({ id, title: text, removed_ms: 1 })),
      folders: [...new Set([...this.folders, ...rows.flatMap(([, { folder }]) => folder ?? [])])],
    };
  };
  #open(id: string): OpenedOwn {
    const stored = this.texts.get(id);
    if (!stored) throw { kind: "removed" } as unknown as Error;
    const { text, copy_of, folder } = stored;
    return { id, text, title: text || null, copy_of, folder };
  }
  openOwn = async (id: string) => {
    await this.#do("openOwn", id);
    return this.#open(id);
  };
  save = async (id: string | null, text: string, folder: string | null) => {
    await this.#do("save", text);
    const title = text || null;
    if (id === null) return { id: this.write(text, { folder }), title };
    const stored = this.texts.get(id);
    this.texts.set(id, { copy_of: null, folder, ...stored, text, edited: ++this.#clock });
    return { id, title };
  };
  file = async (id: string, folder: string | null) => {
    await this.#do("file", folder ?? "none");
    const stored = this.texts.get(id);
    if (!stored) throw { kind: "removed" } as unknown as Error;
    stored.folder = folder;
    return folder;
  };
  copy = async (digest: string, name: string | null) => {
    await this.#do("copy", digest);
    const there = [...this.texts].find(([, { copy_of }]) => copy_of?.digest === digest);
    const begun = () => this.write(this.bytes.get(digest) ?? "", { copy_of: { digest, name } });
    return this.#open(there?.[0] ?? begun());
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
  #in = (folder: string) =>
    [...this.texts.values(), ...this.gone.values()].filter((stored) => stored.folder === folder);
  addFolder = async (name: string) => {
    await this.#do("addFolder", name);
    if (!name.trim()) return null;
    if (!this.folders.includes(name)) this.folders.push(name);
    return name;
  };
  renameFolder = async (name: string, to: string) => {
    await this.#do("renameFolder", `${name} ${to}`);
    if (this.folders.includes(to)) throw { kind: "exists" } as unknown as Error;
    this.folders = [...this.folders.filter((folder) => folder !== name), to];
    for (const stored of this.#in(name)) stored.folder = to;
    return to;
  };
  deleteFolder = async (name: string) => {
    await this.#do("deleteFolder", name);
    this.folders = this.folders.filter((folder) => folder !== name);
    this.emptied.set(name, this.#in(name));
    for (const stored of this.#in(name)) stored.folder = null;
    return null;
  };
  restoreFolder = async (name: string) => {
    await this.#do("restoreFolder", name);
    this.folders.push(name);
    for (const stored of this.emptied.get(name) ?? []) stored.folder = name;
    return null;
  };
  shareOwn = async (id: string, words: string | null) => {
    this.messages.push(words);
    await this.#do("shareOwn", this.#open(id).text);
    return null;
  };
  shareReceived = async (
    digest: string,
    name: string,
    selection: boolean,
    words: string | null,
  ) => {
    this.messages.push(words);
    await this.#do("shareReceived", `${digest} ${name}${selection ? " part" : ""}`);
    return null;
  };
  openLink = async (address: string) => {
    await this.#do("openLink", address);
    return !address.startsWith("mailto:");
  };
  search = async (query: string) => {
    await this.#do("search", query);
    return Object.fromEntries(
      [...this.texts]
        .filter(([, { text }]) => text.includes(query))
        .map(([id, { text }]) => {
          const from = text.indexOf(query);
          return [id, { line: text, from, to: from + query.length }];
        }),
    );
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
  touch = (touch: Touch) => void this.touches.push(touch);
  clock = async (shown: boolean) => {
    await this.#do("clock");
    this.bar = shown;
    return null;
  };

  saved = () => this.calls.filter((call) => call.startsWith("save"));
  shared = () => this.calls.filter((call) => call.startsWith("share"));
}

const said = ({ line }: Phone) => line.text + (line.name ?? "");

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

const SETTINGS: Settings = {
  profile: "duo",
  lit: "paragraph",
  typewriter: "on",
  transliteration: "off",
  opening: "plain",
};

const about = (change: (patch: Partial<Settings>) => void = () => undefined) =>
  aboutText(phone, page, SETTINGS, change);
const acts = () => about().acts.map((act) => act.label);

describe("opening the app", () => {
  it("begins on an empty page, says nothing, and keeps nothing until it's written on", async () => {
    await phone.start();
    expect(page.how?.readOnly).toBe(false);
    expect(phone.browsing).toBe(false);
    expect(said(phone)).toBe("");
    page.write();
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
    expect(page.how?.at).toBe(3);

    const digest = rust.print("a.md", "a print");
    rust.at = { page: { kind: "received", digest }, top: 2 };
    phone = new Phone(rust, page);
    await phone.start();
    expect(page.content).toBe("a print");
    expect(page.how).toMatchObject({ readOnly: true, at: 2 });
  });

  it("opens the newest text if that page is gone, and a print if there's nothing else", async () => {
    rust.at = { page: { kind: "own", id: "0000000000ff" }, top: 3 };
    rust.print("a.md", "a print");
    await phone.start();
    expect(page.content).toBe("a print");
    expect(said(phone)).toBe("");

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
    expect(said(phone)).toBe("Exact, 7 bytes.");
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
    expect(phone.saved).toBe(false);
    expect(rust.texts.size).toBe(0);
    await vi.advanceTimersByTimeAsync(500);
    expect(phone.saved).toBe(true);
    expect(phone.open).toMatchObject({ title: "بِسْمِ" });
    const id = ownId();
    page.type("بِسْمِ ٱللَّهِ");
    await vi.advanceTimersByTimeAsync(500);
    expect([...rust.texts.keys()]).toEqual([id]);
    expect(rust.texts.get(id ?? "")?.text).toBe("بِسْمِ ٱللَّهِ");
    expect(phone.open).toMatchObject({ title: "بِسْمِ ٱللَّهِ" });
    expect(rust.at).toEqual({ page: { kind: "own", id }, top: 0 });
  });

  it("says nothing of a save, unless it takes so long that it can't be taken for granted", async () => {
    const open = rust.hold("save");
    page.type("a");
    await vi.advanceTimersByTimeAsync(500 + SLOW - 1);
    expect(said(phone)).toBe("");
    await vi.advanceTimersByTimeAsync(1);
    expect(phone.line).toMatchObject({ text: "Not saved yet.", tone: "warning" });
    open();
    await settle();
    expect(said(phone)).toBe("");
  });

  it("puts the phone's clock out of sight for as long as somebody writes", async () => {
    await settle();
    expect(rust.bar).toBe(false);
    page.rest();
    await settle();
    expect(rust.bar).toBe(true);
    // The first of two that come close together can take longer than the last.
    const slow = rust.hold("clock");
    page.write();
    await settle();
    rust.gates.clock = undefined as never;
    page.rest();
    await settle();
    slow();
    await settle();
    expect(rust.bar).toBe(true);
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
    expect(phone.saved).toBe(true);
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
    expect(phone.saved).toBe(false);
    phone.say("Something else.");
    expect(said(phone)).toContain("Not saved");
    page.type("words and more");
    await vi.advanceTimersByTimeAsync(60_000);
    expect(said(phone)).toContain("Not saved");
    // Felt once, and not again with every word that can't be saved either.
    expect(rust.touches).toEqual(["failed"]);
    delete rust.fail.save;
    expect(phone.line.act?.label).toBe("Try again");
    phone.line.act?.run();
    await settle();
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
    for (const elsewhere of [() => phone.openOwn(other), () => phone.begin()]) {
      // What can't be left is what the writer is led back to.
      await phone.browse();
      expect(phone.browsing).toBe(true);
      await elsewhere();
      expect(phone.browsing).toBe(false);
    }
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
    rust.save = async (...asked) => {
      const saved = await save(...asked);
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
    await phone.browse();
    void phone.begin();
    expect(phone.browsing).toBe(false);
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

describe("the contents", () => {
  it("come up to date, with the pen down, and lead back to the page as it was", async () => {
    const mine = rust.write("mine");
    await phone.start();
    page.write();
    page.type("mine, edited");
    const saves = rust.hold("save");
    const browsing = phone.browse();
    await settle();
    // Not before the text on the page is listed as it reads now.
    expect(phone.browsing).toBe(false);
    expect(page.pen).toBe(false);
    saves();
    await browsing;
    expect(phone.browsing).toBe(true);
    expect(phone.texts).toMatchObject([{ id: mine, title: "mine, edited" }]);
    const shows = page.shows;
    await phone.openOwn(mine);
    expect(phone.browsing).toBe(false);
    expect(page.shows).toBe(shows);
  });

  it("wait for the page that the app begins with, and then open over it", async () => {
    rust.write("mine");
    const listed = rust.hold("own");
    const starting = phone.start();
    const browsing = phone.browse();
    listed();
    await Promise.all([starting, browsing]);
    expect(page.content).toBe("mine");
    expect(phone.browsing).toBe(true);
  });

  it("lead to the place where the words are, on the page that's open too", async () => {
    const other = rust.write("one two three");
    rust.write("mine");
    await phone.start();
    const { [other]: found } = await phone.find("two");
    expect(found).toEqual({ line: "one two three", from: 4, to: 7 });
    await phone.openOwn(other, found);
    expect(page.how?.at).toEqual(found);
    // An app that's ended here comes back to them.
    expect(rust.at).toEqual({ page: { kind: "own", id: other }, top: 4 });
    await phone.browse();
    await phone.openOwn(other);
    expect(page.scrolled).toBe(4);
    await phone.openOwn(other, { from: 8, to: 13 });
    expect(page.scrolled).toBe(8);
    expect(phone.browsing).toBe(false);
  });

  it("go by the names alone if the disk can't be read, or hangs", async () => {
    rust.write("mine");
    await phone.start();
    rust.fail.search = "unavailable";
    expect(await phone.find("mine")).toEqual({});
    rust.hold("search");
    const finding = phone.find("mine");
    await vi.advanceTimersByTimeAsync(SLOW);
    expect(await finding).toEqual({});
  });

  it("open all the same if the disk hangs", async () => {
    await phone.start();
    page.type("a");
    rust.hold("save");
    void phone.browse();
    await vi.advanceTimersByTimeAsync(1000);
    expect(phone.browsing).toBe(true);
  });

  it("make way for a text that's opened, and for a print that arrives", async () => {
    const other = rust.write("other");
    rust.write("mine");
    await phone.start();
    await phone.browse();
    await phone.openOwn(other);
    expect(phone.browsing).toBe(false);
    await phone.browse();
    rust.print("a.md", "arrived");
    rust.frames = [stored("a.md", "arrived")];
    await phone.receive("x");
    expect(phone.browsing).toBe(false);
    expect(page.content).toBe("arrived");
    expect(rust.touches).toEqual(["arrived"]);
  });

  it("aren't hidden from somebody who has gone there while a text was on its way", async () => {
    const other = rust.write("other");
    rust.write("mine");
    await phone.start();
    rust.fail.openOwn = { kind: "unavailable" };
    await phone.browse();
    expect(await phone.openOwn(other)).toBe(false);
    expect(phone.browsing).toBe(true);
    expect(phone.line).toMatchObject({ tone: "error", act: { label: "OK" } });
  });
});

describe("folders", () => {
  it("are there before a text is in them, and one with that name isn't made twice", async () => {
    await phone.start();
    await phone.addFolder("Letters");
    expect(phone.folders).toEqual(["Letters"]);
    expect(phone.shelf).toBe(shelfOf("Letters"));
    phone.shelf = ALL.id;
    await phone.addFolder("Letters");
    expect(phone.folders).toEqual(["Letters"]);
    expect(phone.shelf).toBe(shelfOf("Letters"));
    rust.fail.addFolder = { kind: "disk_full" };
    await phone.addFolder("Poems");
    expect(said(phone)).toBe("The folder couldn't be made — the disk is full.");
  });

  it("take their texts and the page with them to another name, and stay in view", async () => {
    rust.folders = ["Letters", "Poems"];
    const id = rust.write("mine", { folder: "Letters" });
    await phone.start();
    phone.shelf = shelfOf("Letters");
    await phone.renameFolder("Letters", "رسائل");
    expect(phone.open).toMatchObject({ id, folder: "رسائل" });
    expect(phone.texts).toMatchObject([{ folder: "رسائل" }]);
    expect(phone.shelf).toBe(shelfOf("رسائل"));
    await phone.renameFolder("رسائل", "Poems ");
    expect(phone.open).toMatchObject({ folder: "Poems " });
    phone.shelf = ALL.id;
    await phone.renameFolder("Poems", "Poems ");
    expect(said(phone)).toBe("There's already a folder called Poems");
    expect(phone.shelf).toBe(ALL.id);
  });

  it("go without their texts, and come back with them", async () => {
    rust.folders = ["Letters", "Drafts"];
    rust.write("mine", { folder: "Letters" });
    await phone.start();
    phone.shelf = shelfOf("Letters");
    await phone.deleteFolder("Letters");
    expect(phone.folders).toEqual(["Drafts"]);
    expect(phone.texts).toMatchObject([{ title: "mine", folder: null }]);
    expect(phone.open).toMatchObject({ folder: null });
    expect(said(phone)).toBe("Folder deleted. Its texts are in All.");
    expect(phone.line.act?.label).toBe("Undo");
    phone.line.act?.run();
    await settle();
    expect(phone.texts).toMatchObject([{ folder: "Letters" }]);
    expect(phone.open).toMatchObject({ folder: "Letters" });
    expect(phone.shelf).toBe(shelfOf("Letters"));
    expect(said(phone)).toBe("");
    await phone.deleteFolder("Drafts");
    expect(said(phone)).toBe("Folder deleted");
    rust.fail.deleteFolder = { kind: "read_only_volume" };
    await phone.deleteFolder("Letters");
    expect(said(phone)).toBe(
      "The folder couldn't be deleted — the disk is read-only. It wasn't changed.",
    );
  });

  it("take a text that isn't on the page, and show it there at once", async () => {
    const other = rust.write("other");
    rust.write("mine");
    await phone.start();
    const slow = rust.hold("file");
    const filing = phone.file("Letters", { kind: "own", id: other });
    expect(phone.texts.find(({ id }) => id === other)?.folder).toBe("Letters");
    slow();
    await filing;
    expect(rust.texts.get(other)?.folder).toBe("Letters");
    expect(phone.open).toMatchObject({ folder: null });
    rust.fail.file = { kind: "disk_full" };
    await phone.file(null, { kind: "own", id: other });
    expect(phone.texts.find(({ id }) => id === other)?.folder).toBe("Letters");
    expect(said(phone)).toContain("couldn't be moved");
  });

  it("keep a new text where it was begun, from its first words on", async () => {
    await phone.start();
    await phone.begin("Letters");
    expect(rust.texts.size).toBe(0);
    page.type("Dear");
    await phone.keep();
    expect([...rust.texts.values()]).toMatchObject([{ text: "Dear", folder: "Letters" }]);
  });

  it("take the text on the page, whether it's saved or not, and let go of it", async () => {
    await phone.start();
    // Nothing is on the page, so there's nothing to keep yet.
    await phone.file("Letters");
    expect(rust.texts.size).toBe(0);
    page.type("Dear");
    await phone.file("Poems");
    expect([...rust.texts.values()]).toMatchObject([{ text: "Dear", folder: "Poems" }]);
    expect(phone.texts).toMatchObject([{ folder: "Poems" }]);
    await phone.file(null);
    expect(phone.open).toMatchObject({ folder: null });
    expect(phone.texts).toMatchObject([{ folder: null }]);
  });

  it("keep a text in the last one that was tapped, however late the first answers", async () => {
    const id = rust.write("mine");
    await phone.start();
    const slow = rust.hold("file");
    const first = phone.file("Drafts");
    await settle();
    rust.gates.file = undefined as never;
    const last = phone.file("Letters");
    await settle();
    expect(phone.open).toMatchObject({ folder: "Letters" });
    slow();
    await Promise.all([first, last]);
    expect(phone.open).toMatchObject({ folder: "Letters" });
    expect(rust.texts.get(id)?.folder).toBe("Letters");
  });

  it("stay as they were if the text can't be moved, and it's said why", async () => {
    rust.write("mine", { folder: "Letters" });
    await phone.start();
    rust.fail.file = { kind: "disk_full" };
    await Promise.all([phone.file("Drafts"), phone.file("Poems")]);
    expect(phone.open).toMatchObject({ folder: "Letters" });
    expect(said(phone)).toBe("This text couldn't be moved — the disk is full. It wasn't changed.");
  });
});

describe("what the app says", () => {
  it("goes away by itself when it only confirms, and stays when something failed", async () => {
    await phone.start();
    phone.say("Copied");
    await vi.advanceTimersByTimeAsync(CONFIRMED - 1);
    expect(said(phone)).toBe("Copied");
    await vi.advanceTimersByTimeAsync(1);
    expect(said(phone)).toBe("");
    phone.say("It couldn't be read.", "error");
    await vi.advanceTimersByTimeAsync(60_000);
    expect(said(phone)).toBe("It couldn't be read.");
    phone.line.act?.run();
    expect(said(phone)).toBe("");
  });

  it("doesn't take the next words away with the last ones", async () => {
    await phone.start();
    phone.say("Copied");
    await vi.advanceTimersByTimeAsync(CONFIRMED - 1);
    phone.say("Copied");
    await vi.advanceTimersByTimeAsync(CONFIRMED - 1);
    expect(said(phone)).toBe("Copied");
  });
});

describe("copies, and deleting", () => {
  it("edits a copy where the received text was open, and leaves that text alone", async () => {
    const digest = rust.print("a/نص.md", "the exact words");
    await phone.start();
    page.scrolled = 4;
    await phone.edit();
    expect(page.how).toMatchObject({ readOnly: false, at: 4 });
    expect(said(phone)).toBe("Your copy of نص");
    page.type("the edited words");
    await phone.keep();
    expect(rust.bytes.get(digest)).toBe("the exact words");
    expect([...rust.texts.values()]).toMatchObject([
      { text: "the edited words", copy_of: { digest, name: "a/نص.md" } },
    ]);
  });

  it("goes on with the copy that is there rather than make another", async () => {
    rust.print("a.md", "exact");
    await phone.start();
    await phone.edit();
    page.type("mine by now");
    await phone.openReceived(phone.received[0] as ReceivedText);
    await phone.edit();
    expect(page.content).toBe("mine by now");
    expect(said(phone)).toBe("Your copy of a");
    expect(rust.texts.size).toBe(1);
  });

  it("says why a copy couldn't be made", async () => {
    rust.print("a.md", "exact");
    await phone.start();
    rust.fail.copy = { kind: "disk_full" };
    await phone.edit();
    expect(said(phone)).toBe(
      "The copy couldn't be made — the disk is full. Nothing has been changed.",
    );
    expect(page.how?.readOnly).toBe(true);
  });

  it("deletes a text with its last words, and recovers it", async () => {
    const mine = rust.write("mine");
    await phone.start();
    page.type("mine, edited");
    await phone.remove();
    expect(rust.gone.get(mine)?.text).toBe("mine, edited");
    expect(page.content).toBe("");
    expect(phone.browsing).toBe(true);
    expect(phone.line).toMatchObject({ text: "Deleted", act: { label: "Recover" } });
    phone.line.act?.run();
    await settle();
    expect(phone.browsing).toBe(false);
    expect(page.content).toBe("mine, edited");
    expect(phone.removed).toEqual([]);
  });

  it("deletes a text in the contents, and puts it back there", async () => {
    const other = rust.write("other");
    const mine = rust.write("mine");
    await phone.start();
    await phone.browse();
    for (const [id, left] of [
      [other, "mine"],
      [mine, ""],
    ] as const) {
      const row = contentsOf(phone).own.find((row) => row.file === id);
      await row?.remove?.();
      expect(rust.gone.has(id)).toBe(true);
      expect(phone.browsing).toBe(true);
      // Only the page's own text takes the page with it.
      expect(page.content).toBe(left);
      expect(said(phone)).toBe("Deleted");
      phone.line.act?.run();
      await settle();
      expect(phone.browsing).toBe(true);
      expect(phone.texts.map((text) => text.id)).toContain(id);
      expect(said(phone)).toBe("");
      expect(page.content).toBe(left);
    }
  });

  it("offers it back for a while, and after that among the deleted", async () => {
    rust.write("mine");
    await phone.start();
    await phone.remove();
    await vi.advanceTimersByTimeAsync(OFFERED);
    expect(said(phone)).toBe("");
    const [row] = contentsOf(phone).removed;
    expect(row).toMatchObject({ label: "mine", verb: "Recover" });
    row?.run();
    await settle();
    expect(page.content).toBe("mine");
  });

  it("doesn't offer a text back that had no words left in it", async () => {
    rust.write("mine");
    await phone.start();
    page.type("");
    await phone.remove();
    expect(said(phone)).toBe("");
    expect(phone.browsing).toBe(true);
    expect(phone.removed).toEqual([]);
  });

  it("keeps a text that is written in while it's being deleted", async () => {
    const mine = rust.write("mine");
    await phone.start();
    const removes = rust.hold("remove");
    const removing = phone.remove();
    await settle();
    page.type("mine, and more");
    removes();
    await removing;
    expect(page.content).toBe("mine, and more");
    expect(phone.browsing).toBe(false);
    await phone.keep();
    expect(rust.texts.get(mine)?.text).toBe("mine, and more");
  });

  it("says why a text couldn't be deleted, and keeps it on the page", async () => {
    rust.write("mine");
    await phone.start();
    rust.fail.remove = { kind: "read_only_volume" };
    await phone.remove();
    expect(said(phone)).toBe(
      "This text couldn't be deleted — the disk is read-only. It wasn't changed.",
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

  it("hands over a received text under its own name", async () => {
    const digest = rust.print("Letters/a.md", "exact");
    await phone.start();
    await phone.share();
    expect(rust.shared()).toEqual([`shareReceived ${digest} Letters/a.md`]);
  });

  it("hands over a text that isn't on the page, whatever becomes of the page's own", async () => {
    const other = rust.write("other");
    const digest = rust.print("Letters/a.md", "exact");
    rust.write("mine");
    await phone.start();
    page.type("mine, edited");
    rust.fail.save = { kind: "disk_full" };
    await phone.share({ kind: "own", id: other });
    await phone.share({ kind: "received", name: "Letters/a.md", selection: false, digest });
    expect(rust.shared()).toEqual(["shareOwn other", `shareReceived ${digest} Letters/a.md`]);
  });

  it("has the words for a message, from the page or from the disk", async () => {
    const other = rust.write("# Bread\n\n**Flour**");
    const digest = rust.print("Letters/a.md", "> exact");
    const book = rust.write("a book ".repeat(5000));
    rust.write("mine");
    await phone.start();
    page.type("*mine*, edited");
    await phone.share();
    await phone.share({ kind: "own", id: other });
    await phone.share({ kind: "received", name: "Letters/a.md", selection: false, digest });
    await phone.share({ kind: "own", id: book });
    expect(rust.messages).toEqual(["mine, edited", "Bread\n\nFlour", "exact", null]);
    expect(page.shows).toBe(1);
  });

  it("waits until the sheet is off the screen", async () => {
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

describe("a link that's tapped", () => {
  it("opens, and it's said only if it can't be", async () => {
    await phone.start();
    await phone.follow("https://a.b/c");
    expect(rust.calls).toContain("openLink https://a.b/c");
    expect(said(phone)).toBe("");
    await phone.follow("mailto:a@b.c");
    expect(said(phone)).toBe("This link couldn't be opened");
    phone.hush();
    rust.fail.openLink = new Error("gone");
    await phone.follow("https://a.b/c");
    expect(said(phone)).toBe("This link couldn't be opened");
  });
});

describe("what the contents hold", () => {
  it("is every text, with the one that's on the page marked", async () => {
    rust.write("mine", { folder: "Letters" });
    rust.write("the exact words, edited", { copy_of: { digest: "digest", name: "Books/نص.md" } });
    rust.print("Books/One/a.md", "exact");
    await phone.start();
    const { own, stick } = contentsOf(phone);
    expect(own).toMatchObject([
      { label: "the exact words, edited", under: "Copy of نص", folder: null, here: true },
      { label: "mine", folder: "Letters", here: false },
    ]);
    // Found by the name of the print that it was made from, too.
    expect(own[0]?.aliases).toEqual(["Books/نص.md"]);
    expect(stick).toMatchObject([{ label: "a", folder: "Books", under: "One", here: false }]);
  });

  it("says how a library print stands until it has all arrived", async () => {
    await phone.start();
    const standing = () => contentsOf(phone).standing;
    expect(standing()).toBe("");
    phone.run = { have: 1, count: 2, lacks: [2], lacks_more: 0 };
    expect(standing()).toBe("1 of 2 texts are here. Still lacks 2.");
    phone.run = { have: 2, count: 2, lacks: [], lacks_more: 0 };
    expect(standing()).toBe("");
  });
});

describe("what can be done with a text", () => {
  it("is what fits the one that's open, and deleting last of all", async () => {
    await phone.start();
    expect(acts()).toEqual([]);
    page.type("mine");
    await phone.keep();
    expect(acts()).toEqual(["Share", "Copy", "Delete"]);
    const digest = rust.print("a.md", "exact");
    rust.frames = [stored("a.md", "exact", digest)];
    await phone.receive("x");
    expect(acts()).toEqual(["Share", "Copy"]);
    expect(about().note).toBe("Exact, 5 bytes");
  });

  it("is the same in the contents, but for what only the page has", async () => {
    rust.write("mine", { folder: "Letters" });
    rust.print("Books/a.md", "exact");
    rust.print("Books/a.md", "newer");
    await phone.start();
    page.can = () => true;
    const [own, stick] = [contentsOf(phone).own[0]?.about, contentsOf(phone).stick[0]?.about];
    const labels = (one: typeof own) => one?.().acts.map(({ label }) => label);
    expect(own?.()).toMatchObject({ title: "mine", folder: { name: "Letters" }, look: [] });
    expect(own?.().folder?.all).toEqual(["Books", "Letters"]);
    expect(labels(own)).toEqual(["Share", "Copy", "Delete"]);
    expect(stick?.()).toMatchObject({ title: "a", folder: null, versions: null });
    expect(labels(stick)).toEqual(["Share", "Copy"]);
    stick?.().acts[0]?.run();
    await settle();
    // The latest, as a tap opens.
    expect(rust.shared()).toEqual([
      `shareReceived ${phone.received[0]?.versions[0]?.digest} Books/a.md`,
    ]);
    // Moving it there is seen there.
    own?.().folder?.file(null);
    expect(own?.().folder?.name).toBeNull();
    // One that's deleted can only be recovered.
    await phone.remove();
    expect(contentsOf(phone).removed[0]?.about).toBeUndefined();
  });

  it("changes a folder, but not one that the stick has too", async () => {
    rust.folders = ["Books", "Letters"];
    rust.print("books/a.md", "exact");
    await phone.start();
    expect(folders(contentsOf(phone))).toEqual(["Books", "Letters"]);
    const [, books, letters] = shelves(contentsOf(phone)).map(({ about }) => about?.());
    expect(books).toMatchObject({ title: "Books", rename: null, acts: [] });
    expect(books?.note).toContain("on the stick too");
    expect(letters?.acts.map(({ label }) => label)).toEqual(["Delete"]);
    letters?.rename?.("Poems");
    await settle();
    expect(phone.folders).toContain("Poems");
  });

  it("offers a step back or forward only where there is one", async () => {
    rust.write("mine");
    await phone.start();
    const steps = () =>
      about()
        .acts.filter((act) => act.stays)
        .map((act) => act.label);
    expect(steps()).toEqual([]);
    page.can = (step) => step === "redo";
    expect(steps()).toEqual(["Redo"]);
    page.can = () => true;
    expect(steps()).toEqual(["Undo", "Redo"]);
  });

  it("lists the versions of a print once there are two", async () => {
    rust.print("a.md", "first");
    await phone.start();
    expect(about().versions).toBeNull();
    rust.print("a.md", "second");
    await phone.refreshReceived();
    const values = about().versions?.values;
    expect(values?.map((value) => value.on)).toEqual([false, true]);
    values?.[0]?.choose();
    await settle();
    expect(page.content).toBe("second");
  });

  it("says when it's only a part of the text", async () => {
    rust.print("a.md", "exact");
    rust.prints = rust.prints.map((print) => ({ ...print, selection: true }));
    await phone.start();
    expect(about().note).toBe("Part · Exact, 5 bytes");
    expect(contentsOf(phone).stick[0]?.detail).toMatch(/^Part/);
  });

  it("says when a print isn't any more what it was", async () => {
    rust.print("a.md", "exact");
    rust.openReceived = () => Promise.resolve({ text: "damaged", bytes: 7, exact: false });
    await phone.start();
    expect(phone.line).toMatchObject({ tone: "warning", act: { label: "OK" } });
    expect(said(phone)).toContain("has changed since it arrived");
    phone.line.act?.run();
    expect(about().note).toBe("Changed since it arrived");
  });

  it("shows every value of a setting, and takes the one that's tapped", () => {
    const changed: unknown[] = [];
    const { look } = about((patch) => changed.push(patch));
    expect(look.map(({ label }) => label)).toEqual([
      "Font",
      "Zuhd mode",
      "Typewriter scrolling",
      "Transliteration mode",
      "Basmallah",
    ]);
    expect(look[4]?.values).toMatchObject([
      { label: "Off", on: true },
      { label: "On", on: false },
    ]);
    look[4]?.values[1]?.choose();
    look[1]?.values[0]?.choose();
    expect(changed).toEqual([{ opening: "basmallah" }, { lit: "page" }]);
    for (const { values } of look) expect(values.filter((value) => value.on)).toHaveLength(1);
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
    expect(page.how?.label).toBe("a");
    expect(said(phone)).toBe("Exact, 7 bytes.");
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
    expect(said(phone)).toBe("Exact, 7 bytes.");
    // It arrived once, however long the code stays on the stick's screen.
    expect(rust.touches).toEqual(["arrived"]);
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

  it("stays out of the way of somebody who's looking through the contents", async () => {
    await phone.start();
    await phone.browse();
    const digest = rust.print("a.md", "arrived");
    const run = { have: 1, count: 2, lacks: [2], lacks_more: 0 };
    rust.frames = [stored("a.md", null, digest, run)];
    await phone.receive("x");
    expect(phone.browsing).toBe(true);
    expect(page.content).toBe("");
    expect(phone.received).toHaveLength(1);
  });

  it("is felt when the whole library is here, and not at every text of it", async () => {
    rust.write("mine");
    await phone.start();
    const digest = rust.print("a.md", "arrived");
    const [one, both] = [
      { have: 1, count: 2, lacks: [2], lacks_more: 0 },
      { have: 2, count: 2, lacks: [], lacks_more: 0 },
    ];
    rust.frames = [one, both, both].map((run) => stored("a.md", null, digest, run));
    await phone.receive("x");
    expect(rust.touches).toEqual([]);
    await phone.receive("x");
    await phone.receive("x");
    expect(rust.touches).toEqual(["arrived"]);
  });

  it("says why a print was refused, and lists again after the next", async () => {
    await phone.start();
    rust.fail.receive = "damaged";
    expect(await phone.receive("x")).toEqual({ state: "refused" });
    expect(said(phone)).toContain("nothing was stored");
  });
});
