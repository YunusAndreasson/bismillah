import { rankCommands } from "../core/fuzzy.ts";

/** In the order the sheet shows them. Versions lists the open text's own, when it has some. */
const SECTIONS = [
  "Texts",
  "From the stick",
  "Versions",
  "Commands",
  "Settings",
  "Removed",
] as const;
export type Section = (typeof SECTIONS)[number];

/** What the sheet lists, whatever the row does. */
export interface Row {
  id: string;
  section: Section;
  /** What searching compares, and what the row says. */
  label: string;
  /** Other words that find it. */
  aliases?: readonly string[];
  /** A quiet line over the label: the folder a text is in, or what a copy is of. */
  above?: string;
  /** What's quiet beside the label. */
  detail?: string;
  /** It's what the page shows now. */
  here?: boolean;
  run(): void | Promise<void>;
}

/**
 * The rows that match, best first within a section, with sections in a fixed order so
 * they never trade places while typing. With no query, each section keeps its own order:
 * newest text first, settings as listed.
 */
export function matchingSections(
  rows: readonly Row[],
  query: string,
): { section: Section; rows: Row[] }[] {
  const ranked = rankCommands(query, rows);
  return SECTIONS.map((section) => ({
    section,
    rows: ranked.filter((row) => row.section === section),
  })).filter((group) => group.rows.length > 0);
}

const FIRST = 5;

/** A section that grows with the library shows its first rows, so that the commands are never
 * more than a flick away. The rest are one tap or a few letters further. */
export function firstRows(section: Section, rows: Row[]): Row[] {
  const grows = section !== "Commands" && section !== "Settings";
  // A row that says there's one more could have been that one.
  return grows && rows.length > FIRST + 1 ? rows.slice(0, FIRST) : rows;
}

/** The next value along, wrapping: a setting's row changes it with one tap. */
export function next<T>(values: readonly T[], value: T): T {
  return values[(values.indexOf(value) + 1) % values.length] as T;
}

/** A path's last part and the folder before it. A name that ends in "/" stays whole. */
export function pathParts(path: string): { folder: string; file: string } {
  const at = path.lastIndexOf("/");
  if (at <= 0 || at === path.length - 1) return { folder: "", file: path };
  return { folder: path.slice(0, at), file: path.slice(at + 1) };
}

const moment = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** When a version arrived: two prints in one day have to be told apart. */
export function arrivedAt(ms: number | null): string {
  return formatDate(ms, moment) || "Date unknown";
}

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** The date a text arrived or was edited, or nothing if that's lost: never a made-up one. */
export function dated(ms: number | null): string {
  return formatDate(ms, day);
}

function formatDate(ms: number | null, format: Intl.DateTimeFormat): string {
  return ms !== null && ms > 0 && Number.isFinite(new Date(ms).getTime()) ? format.format(ms) : "";
}
