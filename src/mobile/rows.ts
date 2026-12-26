import type { Settings } from "./bridge.ts";
import {
  arrivedAt,
  lately,
  pathParts,
  type Act,
  type Menu,
  type Setting,
  type TextRow,
} from "./menu.ts";
import type { Page } from "./page.ts";
import { UNNAMED, type Phone } from "./phone.svelte.ts";
import { runStanding } from "./receiving.ts";

/** Everything in the phone's menu (menu.ts), from what the app holds now. */

const UNTITLED = "Untitled";

function ownRows(phone: Phone): TextRow[] {
  const { open } = phone;
  return phone.texts.map(({ id, title, edited_ms, copy_of }) => {
    const from = copy_of && (copy_of.name ?? UNNAMED);
    return {
      kind: "text",
      id: `own:${id}`,
      label: title ?? UNTITLED,
      ...(from && { under: `Copy of ${pathParts(from).file}`, aliases: [from] }),
      detail: lately(edited_ms),
      here: open?.kind === "own" && open.id === id,
      run: () => void phone.openOwn(id),
    };
  });
}

function removedRows(phone: Phone): TextRow[] {
  return phone.removed.map((text) => ({
    kind: "text",
    id: `removed:${text.id}:${text.removed_ms}`,
    label: text.title ?? UNTITLED,
    verb: "Put back",
    run: () => void phone.putBack(text),
  }));
}

function receivedRows(phone: Phone): TextRow[] {
  const { open } = phone;
  return phone.received.map((text) => {
    const { name, selection, versions } = text;
    const { folder, file } = pathParts(name ?? UNNAMED);
    const latest = versions[0];
    return {
      kind: "text",
      id: `${selection ? "part" : "whole"}:${name ?? ""}:${latest?.digest ?? ""}`,
      label: file,
      ...(folder && { under: folder, aliases: [folder] }),
      detail: [
        selection ? "Part" : "",
        versions.length > 1 ? `${versions.length} versions` : "",
        lately(latest?.received_ms ?? null),
      ]
        .filter(Boolean)
        .join(" · "),
      here: open?.kind === "received" && open.name === name && open.digest === latest?.digest,
      run: () => void phone.openReceived(text),
    };
  });
}

function versionRows(phone: Phone): TextRow[] {
  const { open } = phone;
  if (open?.kind !== "received" || open.selection || open.name === null) return [];
  const text = phone.received.find((t) => t.name === open.name && !t.selection);
  if (!text || text.versions.length < 2) return [];
  return text.versions.map((version, index) => ({
    kind: "text",
    id: `version:${version.digest}`,
    label: `${arrivedAt(version.received_ms)}${index === 0 ? ", latest" : ""}`,
    here: version.digest === open.digest,
    run: () => void phone.openReceived(text, version),
  }));
}

const act = (id: string, label: string, run: () => void, more: Partial<Act> = {}): Act => ({
  kind: "act",
  id,
  label,
  run,
  ...more,
});

function pageActs(phone: Phone, page: Page): Act[] {
  const { open } = phone;
  if (open === null) return [];
  const acts: Act[] = [];
  const written = page.text() !== "";
  if (open.kind === "received") {
    const copy = phone.copyOfOpen;
    acts.push(
      copy
        ? act("edit", "Open your copy", () => void phone.openOwn(copy.id), { aliases: ["edit"] })
        : act("edit", "Edit a copy", () => void phone.editCopy(), { aliases: ["write"] }),
    );
  }
  // The sample is nobody's text, and it isn't on the disk.
  if (written && open.kind !== "sample") {
    const aliases = ["send", "export"];
    acts.push(
      act("share", "Share this text", () => void phone.share(), { word: "Share", aliases }),
    );
  }
  if (written)
    acts.push(act("copy", "Copy the whole text", () => void phone.copyText(), { word: "Copy" }));
  if (open.kind !== "own") return acts;
  // The two come and go together, so neither is ever where the other was.
  const steps = (["undo", "redo"] as const).map((step) =>
    act(step, step === "undo" ? "Undo" : "Redo", () => page.step(step), {
      off: !page.can(step),
      stays: true,
    }),
  );
  if (steps.some((step) => !step.off)) acts.push(...steps);
  if (written || open.id !== null) {
    const aliases = ["delete"];
    const how = { word: "Remove", apart: true, aliases };
    acts.push(act("remove", "Remove this text", () => void phone.remove(), how));
  }
  return acts;
}

function settingRows(settings: Settings, change: (patch: Partial<Settings>) => void): Setting[][] {
  /** `values` in the order they stand in, each with what it's called. */
  const row = <K extends keyof Settings>(
    id: K,
    label: string,
    values: Record<Settings[K], string>,
    aliases: string[] = [],
  ): Setting => {
    const named = Object.entries(values) as [Settings[K], string][];
    return {
      kind: "setting",
      id,
      label,
      aliases: [...aliases, ...named.map(([, name]) => name)],
      values: named.map(([value, name]) => ({
        label: name,
        on: settings[id] === value,
        choose: () => change({ [id]: value }),
      })),
    };
  };
  const steps = { small: "Small", medium: "Medium", large: "Large" };
  const onOff = { off: "Off", on: "On" };
  return [
    [
      row("theme", "Theme", { system: "System", light: "Light", dark: "Dark" }, ["colours"]),
      row("profile", "Font", {
        duo: "Duo",
        serif: "Serif",
        "plex-arabic": "Plex Arabic",
        amiri: "Amiri",
      }),
      row("size", "Text size", steps),
      row("margins", "Margins", steps),
    ],
    [
      row("zuhd", "Zuhd mode", { off: "Off", paragraph: "Paragraph", sentence: "Sentence" }, [
        "focus",
        "زهد",
      ]),
      row("typewriter", "Typewriter scrolling", onOff),
      row("smart_punctuation", "Smart punctuation", onOff, ["quotes", "dashes"]),
      row("basmallah", "Basmallah", onOff, ["opening", "بسملة"]),
    ],
  ];
}

export function menuOf(
  phone: Phone,
  page: Page,
  settings: Settings,
  does: { change: (patch: Partial<Settings>) => void; pair: () => void },
): Menu {
  const { run } = phone;
  return {
    page: pageActs(phone, page),
    texts: ownRows(phone),
    removed: removedRows(phone),
    stick: receivedRows(phone),
    standing: run && run.have < run.count ? runStanding(run) : "",
    versions: versionRows(phone),
    settings: settingRows(settings, does.change),
    app: [
      act("sample", "Show the sample", () => void phone.showSample()),
      act("pair", "Pair with a stick", does.pair),
    ],
  };
}
