import { contiguousCommand, rankCommands } from "../core/fuzzy.ts";

interface Item {
  id: string;
  /** What it says, and what searching compares. */
  label: string;
  /** Other words that find it. */
  aliases?: readonly string[];
}

/** A text to open, or a version of one. */
export interface TextRow extends Item {
  kind: "text";
  /** A quiet line under its name: the folder it's in, or what it's a copy of. */
  under?: string;
  /** What's quiet beside its name. */
  detail?: string;
  /** What a tap does, where it does more than open the text. */
  verb?: string;
  /** It's what the page shows now. */
  here?: boolean;
  run(): void | Promise<void>;
}

/** Something to do. */
export interface Act extends Item {
  kind: "act";
  /** What it says beside others on one line, where the label would be too long. */
  word?: string;
  /** It stands at the far end, away from what a hurried finger is after. */
  apart?: boolean;
  /** It can't be done just now, and only keeps its place. */
  off?: boolean;
  /** The menu stays open, because one often does it several times over. */
  stays?: boolean;
  run(): void | Promise<void>;
}

/** A setting, with all its values in sight. */
export interface Setting extends Item {
  kind: "setting";
  values: readonly { label: string; on: boolean; choose: () => void }[];
}

export type Row = TextRow | Act | Setting;

/** Everything in the menu, by what it has to do with (rows.ts). */
export interface Menu {
  /** What can be done with the text on the page. */
  page: Act[];
  /** The writer's own texts, last edited first. */
  texts: TextRow[];
  removed: TextRow[];
  /** What the stick has printed, last arrived first. */
  stick: TextRow[];
  /** How a library print stands that hasn't all arrived. */
  standing: string;
  /** Of the received text on the page, when there's more than the one. */
  versions: TextRow[];
  /** In groups that belong together. */
  settings: Setting[][];
  /** What has to do with the app, and with no text. */
  app: Act[];
}

/** What opens inside the menu, in its place. */
export type Level = "texts" | "stick" | "versions" | "settings";

export const TITLES: Record<Level, string> = {
  texts: "Your texts",
  stick: "From the stick",
  versions: "Versions",
  settings: "Settings",
};

/** How many texts the menu shows by itself. More would cover the page that's being written. */
const RECENT = 3;

export interface Door {
  to: Level;
  count?: number;
}

/**
 * The menu as it opens: what can be done here, the last few texts other than the one on the page,
 * and the ways to all the rest. The texts are the writer's own, or the stick's for somebody who only
 * reads. There's no way to what's already in sight.
 */
export function firstView({ page, texts, removed, stick, standing, app }: Menu): {
  acts: Act[];
  recent: TextRow[];
  doors: Door[];
} {
  const others = [texts, stick].map((rows) => rows.filter((row) => !row.here));
  const recent = (others.find((rows) => rows.length > 0) ?? []).slice(0, RECENT);
  const [moreTexts, moreStick] = others.map((rows) => rows.some((row) => !recent.includes(row)));
  // Somebody who has just begun has no text to do anything with, and may want to see what there is.
  const fresh = texts.length + stick.length + removed.length === 0;
  return {
    acts: page.length > 0 || !fresh ? page : app,
    recent,
    doors: [
      ...(moreTexts || removed.length > 0 ? [{ to: "texts", count: texts.length } as const] : []),
      ...(moreStick || standing ? [{ to: "stick", count: stick.length } as const] : []),
      { to: "settings" },
    ],
  };
}

/**
 * What matches, best first within a section, with the sections in a fixed order so that they never
 * trade places while somebody types. Scattered letters count only while nothing has the words
 * themselves, as in the desktop's Search.
 */
export function matching(menu: Menu, query: string): { heading: string; rows: Row[] }[] {
  const sections: [string, Row[]][] = [
    [TITLES.texts, menu.texts],
    [TITLES.stick, menu.stick],
    [TITLES.versions, menu.versions],
    ["This text", menu.page.filter((act) => !act.off)],
    [TITLES.settings, [...menu.settings.flat(), ...menu.app]],
    ["Removed", menu.removed],
  ];
  const found = sections.map(([heading, rows]) => ({ heading, rows: rankCommands(query, rows) }));
  const has = contiguousCommand(query);
  const whole = found.some(({ rows }) => rows.some(has));
  return found
    .map(({ heading, rows }) => ({ heading, rows: whole ? rows.filter(has) : rows }))
    .filter(({ rows }) => rows.length > 0);
}

/** A path's last part and the folder before it. A name that ends in "/" stays whole. */
export function pathParts(path: string): { folder: string; file: string } {
  const at = path.lastIndexOf("/");
  if (at <= 0 || at === path.length - 1) return { folder: "", file: path };
  return { folder: path.slice(0, at), file: path.slice(at + 1) };
}

const formats = {
  moment: {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  },
  time: { hour: "2-digit", minute: "2-digit" },
  weekday: { weekday: "long" },
  day: { day: "numeric", month: "short" },
  date: { day: "numeric", month: "short", year: "numeric" },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>;

const says = Object.fromEntries(
  Object.entries(formats).map(([name, how]) => [name, new Intl.DateTimeFormat("en-GB", how)]),
) as Record<keyof typeof formats, Intl.DateTimeFormat>;

/** Nothing if the moment is lost: never a made-up one. */
function formatDate(ms: number | null, how: keyof typeof formats): string {
  return ms !== null && ms > 0 && Number.isFinite(new Date(ms).getTime())
    ? says[how].format(ms)
    : "";
}

/** When a version arrived: two prints in one day have to be told apart. */
export function arrivedAt(ms: number | null): string {
  return formatDate(ms, "moment") || "Date unknown";
}

/** The date a text arrived. */
export function dated(ms: number | null): string {
  return formatDate(ms, "date");
}

/** When a text was edited or arrived, in as few words as it takes: the time today, then the day. */
export function lately(ms: number | null, now = Date.now()): string {
  if (ms === null) return "";
  const [then, today] = [new Date(ms), new Date(now)];
  const midnight = (date: Date) => new Date(date).setHours(0, 0, 0, 0);
  // Rounded, because a day on which the clock changes isn't 24 hours long.
  const days = Math.round((midnight(today) - midnight(then)) / 86_400_000);
  if (days === 0) return formatDate(ms, "time");
  if (days === 1) return "Yesterday";
  if (days > 1 && days < 7) return formatDate(ms, "weekday");
  return formatDate(ms, then.getFullYear() === today.getFullYear() ? "day" : "date");
}
