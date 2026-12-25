import type { Settings } from "./bridge.ts";
import type { Page } from "./page.ts";
import { UNNAMED, type Phone } from "./phone.svelte.ts";
import { runStanding } from "./receiving.ts";
import { arrivedAt, dated, next, pathParts, type Row } from "./sheet.ts";

/** Everything Search lists on a phone (mobile/PLAN.md), from what the app holds now. */

const UNTITLED = "Untitled";

function ownRows(phone: Phone): Row[] {
  const { open } = phone;
  return phone.texts.map(({ id, title, edited_ms, copy_of }) => {
    const from = copy_of && (copy_of.name ?? UNNAMED);
    return {
      id: `own:${id}`,
      section: "Texts",
      label: title ?? UNTITLED,
      ...(from && { above: `Copy of ${pathParts(from).file}`, aliases: [from] }),
      detail: dated(edited_ms),
      here: open?.kind === "own" && open.id === id,
      run: () => void phone.openOwn(id),
    };
  });
}

function receivedRows(phone: Phone): Row[] {
  const { open } = phone;
  return phone.received.map((text) => {
    const { name, selection, versions } = text;
    const { folder, file } = pathParts(name ?? UNNAMED);
    const latest = versions[0];
    return {
      id: `${selection ? "part" : "whole"}:${name ?? ""}:${latest?.digest ?? ""}`,
      section: "From the stick",
      label: file,
      ...(folder && { above: folder, aliases: [folder] }),
      detail: [
        selection ? "Part" : "",
        versions.length > 1 ? `${versions.length} versions` : "",
        dated(latest?.received_ms ?? null),
      ]
        .filter(Boolean)
        .join(" · "),
      here: open?.kind === "received" && open.name === name && open.digest === latest?.digest,
      run: () => void phone.openReceived(text),
    };
  });
}

/** The versions of the received text on the page, when there's more than the one. */
function versionRows(phone: Phone): Row[] {
  const { open } = phone;
  if (open?.kind !== "received" || open.selection || open.name === null) return [];
  const text = phone.received.find((t) => t.name === open.name && !t.selection);
  if (!text || text.versions.length < 2) return [];
  return text.versions.map((version, index) => ({
    id: `version:${version.digest}`,
    section: "Versions",
    label: `${arrivedAt(version.received_ms)}${index === 0 ? ", latest" : ""}`,
    here: version.digest === open.digest,
    run: () => void phone.openReceived(text, version),
  }));
}

/** What can be done, with what the page offers first. */
function commandRows(phone: Phone, page: Page, pair: () => void): Row[] {
  const { open, run } = phone;
  const rows: Row[] = [];
  const add = (id: string, label: string, act: () => void, ...aliases: string[]) =>
    rows.push({ id, section: "Commands", label, aliases, run: act });
  const written = open !== null && page.text() !== "";

  if (open?.kind === "own") {
    if (page.can("undo")) add("undo", "Undo", () => page.step("undo"));
    if (page.can("redo")) add("redo", "Redo", () => page.step("redo"));
  }
  if (open?.kind === "received") {
    const copy = phone.copyOfOpen;
    if (copy) add("edit", "Open your copy", () => void phone.openOwn(copy.id), "edit");
    else add("edit", "Edit a copy", () => void phone.editCopy(), "write");
  }
  // The sample is nobody's text, and it isn't on the disk.
  if (written && open.kind !== "sample")
    add("share", "Share this text", () => void phone.share(), "send", "export");
  if (written) add("copy", "Copy the whole text", () => void phone.copyText());
  add("new", "New text", () => void phone.begin(), "write");
  if (run && run.have < run.count) {
    add("run", `Library print: ${run.have} of ${run.count} texts`, () => {
      phone.say(runStanding(run));
    });
  }
  add("pair", "Pair with a stick", pair);
  add("sample", "Show the sample", () => void phone.showSample());
  // Last, away from what a hurried finger is after.
  if (open?.kind === "own" && (written || open.id !== null))
    add("remove", "Remove this text", () => void phone.remove(), "delete");
  return rows;
}

const PROFILES: Record<Settings["profile"], string> = {
  duo: "Duo",
  serif: "Serif",
  "plex-arabic": "Plex Arabic",
  amiri: "Amiri",
};
const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

function settingRows(settings: Settings, change: (patch: Partial<Settings>) => void): Row[] {
  /** One tap goes to the next value, and the row says where it is. */
  const row = <K extends keyof Settings>(
    key: K,
    name: string,
    values: readonly Settings[K][],
    aliases: string[] = [],
    say: (value: Settings[K]) => string = capital,
  ): Row => ({
    id: key,
    section: "Settings",
    label: `${name}: ${say(settings[key])}`,
    aliases,
    run: () => {
      change({ [key]: next(values, settings[key]) });
    },
  });
  const steps = ["small", "medium", "large"] as const;
  const onOff = ["on", "off"] as const;
  return [
    row("theme", "Theme", ["system", "light", "dark"], ["colours"]),
    row("profile", "Font", ["duo", "serif", "plex-arabic", "amiri"], [], (p) => PROFILES[p]),
    row("size", "Text size", steps),
    row("margins", "Margins", steps),
    row("zuhd", "Zuhd mode", ["off", "paragraph", "sentence"], ["focus", "زهد"]),
    row("typewriter", "Typewriter scrolling", onOff),
    row("smart_punctuation", "Smart punctuation", onOff, ["quotes", "dashes"]),
    row("basmallah", "Basmallah", onOff, ["opening", "بسملة"]),
  ];
}

function removedRows(phone: Phone): Row[] {
  return phone.removed.map((text) => ({
    id: `removed:${text.id}:${text.removed_ms}`,
    section: "Removed",
    label: text.title ?? UNTITLED,
    detail: "Put back",
    run: () => void phone.putBack(text),
  }));
}

export function sheetRows(
  phone: Phone,
  page: Page,
  settings: Settings,
  act: { change: (patch: Partial<Settings>) => void; pair: () => void },
): Row[] {
  return [
    ...ownRows(phone),
    ...receivedRows(phone),
    ...versionRows(phone),
    ...commandRows(phone, page, act.pair),
    ...settingRows(settings, act.change),
    ...removedRows(phone),
  ];
}
