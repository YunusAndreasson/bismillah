import type { Settings } from "./bridge.ts";
import { called, pathParts, type Contents, type TextRow } from "./contents.ts";
import { arrivedAt, lately } from "./dates.ts";
import type { Page } from "./page.ts";
import type { Phone } from "./phone.svelte.ts";
import { exact, runStanding } from "./receiving.ts";

/** What stands in the contents and in the sheet, from what the app holds now. */

const UNTITLED = "Untitled";

/** The stick can print a passage by itself, and then this isn't all of the text. */
const part = (selection: boolean, ...said: string[]) =>
  [selection ? "Part" : "", ...said].filter(Boolean).join(" · ");

function ownRows(phone: Phone): TextRow[] {
  const { open } = phone;
  return phone.texts.map(({ id, title, edited_ms, copy_of, folder }) => ({
    id: `own:${id}`,
    file: id,
    label: title ?? UNTITLED,
    aliases: [folder ?? "", copy_of?.name ?? ""].filter(Boolean),
    folder,
    ...(copy_of && { under: `Copy of ${called(copy_of.name)}` }),
    detail: lately(edited_ms),
    here: open?.kind === "own" && open.id === id,
    run: (found) => void phone.openOwn(id, found),
  }));
}

function removedRows(phone: Phone): TextRow[] {
  return phone.removed.map((text) => ({
    id: `removed:${text.id}:${text.removed_ms}`,
    file: `${text.id}.${text.removed_ms.toString(16).padStart(12, "0")}`,
    label: text.title ?? UNTITLED,
    folder: null,
    verb: "Put back",
    run: () => void phone.putBack(text),
  }));
}

function receivedRows(phone: Phone): TextRow[] {
  const { open } = phone;
  return phone.received.map((text) => {
    const { name, selection, versions } = text;
    const [folder = null, ...within] = pathParts(name ?? "").folders;
    const latest = versions[0];
    return {
      id: `${selection ? "part" : "whole"}:${name ?? ""}:${latest?.digest ?? ""}`,
      file: latest?.digest ?? "",
      label: called(name),
      aliases: name === null ? [] : [name],
      folder,
      ...(within.length > 0 && { under: within.join(" / ") }),
      detail: part(selection, lately(latest?.received_ms ?? null)),
      here:
        open?.kind === "received" &&
        open.name === name &&
        versions.some((version) => version.digest === open.digest),
      run: (found) => void phone.openReceived(text, latest, found),
    };
  });
}

export function contentsOf(phone: Phone): Contents {
  const { run } = phone;
  return {
    own: ownRows(phone),
    stick: receivedRows(phone),
    standing: run && run.have < run.count ? runStanding(run) : "",
    removed: removedRows(phone),
  };
}

/** Something to do with the text on the page. */
export interface Act {
  id: string;
  label: string;
  /** It stands at the far end, away from what a hurried finger is after. */
  apart?: boolean;
  /** The sheet stays open, because one often does it several times over. */
  stays?: boolean;
  run(): void;
}

export interface Value {
  label: string;
  on: boolean;
  choose: () => void;
}

/** Something that has one of a few values, all of them in sight (Values.svelte). */
export interface Choice {
  id: string;
  label: string;
  values: readonly Value[];
}

/** What the sheet over the page holds: this text, and then how a page looks. */
export interface About {
  /** What's known about the text, in as few words as it takes. */
  note: string;
  acts: Act[];
  /** The printed versions of a received text, when there's more than the one. */
  versions: Choice | null;
  look: Choice[];
}

function pageActs(phone: Phone, page: Page): Act[] {
  const { open } = phone;
  const acts: Act[] = [];
  const written = page.text() !== "";
  if (written)
    acts.push(
      { id: "share", label: "Share", run: () => void phone.share() },
      { id: "copy", label: "Copy", run: () => void phone.copyText() },
    );
  if (open?.kind !== "own") return acts;
  for (const [step, label] of [
    ["undo", "Undo"],
    ["redo", "Redo"],
  ] as const)
    if (page.can(step)) acts.push({ id: step, label, stays: true, run: () => page.step(step) });
  if (written || open.id !== null)
    acts.push({ id: "remove", label: "Remove", apart: true, run: () => void phone.remove() });
  return acts;
}

function versionsOf(phone: Phone): Choice | null {
  const { open } = phone;
  if (open?.kind !== "received" || open.selection || open.name === null) return null;
  const text = phone.received.find((t) => t.name === open.name && !t.selection);
  if (!text || text.versions.length < 2) return null;
  return {
    id: "version",
    label: "Version",
    values: text.versions.map((version) => ({
      label: arrivedAt(version.received_ms),
      on: version.digest === open.digest,
      choose: () => void phone.openReceived(text, version),
    })),
  };
}

function lookOf(settings: Settings, change: (patch: Partial<Settings>) => void): Choice[] {
  /** `values` in the order they stand in, each with what it's called. */
  const row = <K extends keyof Settings>(
    id: K,
    label: string,
    values: Record<Settings[K], string>,
  ): Choice => ({
    id,
    label,
    values: (Object.entries(values) as [Settings[K], string][]).map(([value, name]) => ({
      label: name,
      on: settings[id] === value,
      choose: () => change({ [id]: value }),
    })),
  });
  return [
    row("profile", "Font", {
      duo: "Duo",
      serif: "Serif",
      "plex-arabic": "Plex Arabic",
      amiri: "Amiri",
    }),
    row("lit", "Zuhd mode", { page: "Off", paragraph: "Paragraph", sentence: "Sentence" }),
    row("typewriter", "Typewriter scrolling", { off: "Off", on: "On" }),
    row("transliteration", "Transliteration mode", { off: "Off", on: "On" }),
    row("opening", "Basmallah", { plain: "Off", basmallah: "On" }),
  ];
}

function noteOf({ open }: Phone): string {
  if (open?.kind === "own") return open.copyOf ? `Copy of ${called(open.copyOf.name)}` : "";
  if (!open) return "";
  const { selection, bytes } = open;
  return part(selection, open.exact ? exact(bytes) : "Changed since it arrived");
}

export function aboutText(
  phone: Phone,
  page: Page,
  settings: Settings,
  change: (patch: Partial<Settings>) => void,
): About {
  return {
    note: noteOf(phone),
    acts: pageActs(phone, page),
    versions: versionsOf(phone),
    look: lookOf(settings, change),
  };
}
