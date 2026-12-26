import { contiguousCommand, fold, rankCommands } from "../core/fuzzy.ts";
import type { Found } from "./bridge.ts";
import type { About } from "./rows.ts";

/** One text in the contents (rows.ts). */
export interface TextRow {
  id: string;
  /** What its file goes by, as a search in the texts does (search.rs). */
  file: string;
  /** What it goes by, and what searching compares. */
  label: string;
  /** Other words that find it. */
  aliases?: readonly string[];
  /** The folder it's kept in. */
  folder: string | null;
  /** A quiet line under its name: the folders within that one, or what it's a copy of. */
  under?: string;
  /** What's quiet beside its name. */
  detail?: string;
  /** What a tap does, where it does more than open the text. */
  verb?: string;
  /** It's the one on the page. */
  here?: boolean;
  /** Opens it, where these words are if it was found by them. */
  run(found?: Found): void;
  /** What can be done with it, for a finger that holds it. */
  about?: () => About;
  /** Deletes it, for a finger that swipes it away. */
  remove?: () => Promise<void>;
}

/** A folder of the writer's own, which may have nothing in it. */
export interface Folder {
  name: string;
  about?: () => About;
}

/** Every text there is. */
export interface Contents {
  /** The writer's own, last edited first. */
  own: TextRow[];
  /** What the stick has printed, last arrived first. */
  stick: TextRow[];
  /** How a library print stands that hasn't all arrived. */
  standing: string;
  removed: TextRow[];
  folders: Folder[];
}

/** What the contents can be narrowed to: a folder, or what was removed. */
export interface Shelf {
  id: string;
  label: string;
  /** Where a text belongs that's begun while this is in view. */
  folder: string | null;
  /** What can be done with the folder, for a finger that holds its name. */
  about?: () => About;
}

export const ALL: Shelf = { id: "all", label: "All", folder: null };
export const REMOVED: Shelf = { id: "removed", label: "Recently Deleted", folder: null };

/** The ID of a folder's shelf. The stick may write its name with marks that somebody leaves out on
 * the phone. */
export const shelfOf = (folder: string) => `in ${fold(folder)}`;

const inOrder = new Intl.Collator("en", { sensitivity: "base", numeric: true });

/** The folders by name, so that each keeps its place, whatever was written last. */
function folderShelves({ own, stick, folders }: Contents): Shelf[] {
  const all = new Map<string, Shelf>();
  const add = (folder: string | null, about?: () => About): void => {
    const id = folder === null ? "" : shelfOf(folder);
    if (folder !== null && !all.has(id))
      all.set(id, { id, label: folder, folder, ...(about && { about }) });
  };
  for (const { name, about } of folders) add(name, about);
  for (const { folder } of [...own, ...stick]) add(folder);
  return [...all.values()].sort((a, b) => inOrder.compare(a.label, b.label));
}

export const folders = (contents: Contents): string[] =>
  folderShelves(contents).map(({ label }) => label);

/** There's nothing to choose between until there is a folder, or a text to recover. */
export function shelves(contents: Contents): Shelf[] {
  const all = [ALL, ...folderShelves(contents), ...(contents.removed.length > 0 ? [REMOVED] : [])];
  return all.length > 1 ? all : [];
}

/** A folder that's here already, if it's that one which is meant. */
export function sameFolder(typed: string, all: readonly string[]): string {
  const name = typed.trim();
  return all.find((folder) => shelfOf(folder) === shelfOf(name)) ?? name;
}

export interface Section {
  /** The writer's own texts need none: they are what this is for. */
  heading?: string;
  /** A quiet line under it. */
  note?: string;
  rows: TextRow[];
}

const STICK = "From the stick";

/** What's in view on a shelf. The stick's texts don't mix with the writer's. */
export function onShelf(contents: Contents, shelf: Shelf): Section[] {
  if (shelf.id === REMOVED.id) return [{ note: "Kept for 30 days", rows: contents.removed }];
  const here = ({ folder }: TextRow) =>
    shelf.id === ALL.id || (folder !== null && shelfOf(folder) === shelf.id);
  const [own, stick] = [contents.own.filter(here), contents.stick.filter(here)];
  const note = shelf.id === ALL.id ? contents.standing : "";
  return [
    ...(own.length > 0 ? [{ rows: own }] : []),
    ...(stick.length > 0 || note ? [{ heading: STICK, ...(note && { note }), rows: stick }] : []),
  ];
}

/**
 * What matches, on every shelf: by its name, best first, and then by the words in it, with the line
 * they're in, where the text opens. The sections keep their order, so that they never trade places
 * while somebody types. Scattered letters of a name count only while nothing has the words
 * themselves, as in the desktop's Search.
 */
export function matching(
  { own, stick, removed }: Contents,
  query: string,
  inside: Readonly<Record<string, Found>> = {},
): Section[] {
  const has = contiguousCommand(query);
  const whole = [own, stick, removed].some((rows) =>
    rows.some((row) => has(row) || row.file in inside),
  );
  return [{ rows: own }, { heading: STICK, rows: stick }, { heading: REMOVED.label, rows: removed }]
    .map((section) => {
      const named = rankCommands(query, whole ? section.rows.filter(has) : section.rows);
      const within = section.rows.flatMap((row): TextRow[] => {
        const found = inside[row.file];
        if (!found || named.includes(row)) return [];
        return [{ ...row, under: found.line, run: () => row.run(found) }];
      });
      return { ...section, rows: [...named, ...within] };
    })
    .filter(({ rows }) => rows.length > 0);
}

const UNNAMED = "Unnamed text";

/** What a print goes by: its file's name, without the ending that every one of them has. */
export function called(name: string | null): string {
  return name === null ? UNNAMED : pathParts(name).file.replace(/(?<=.)\.(md|markdown)$/iu, "");
}

/** A path's last part and the folders before it. A name that ends in "/" stays whole. */
export function pathParts(path: string): { folders: string[]; file: string } {
  const at = path.lastIndexOf("/");
  if (at <= 0 || at === path.length - 1) return { folders: [], file: path };
  return { folders: path.slice(0, at).split("/").filter(Boolean), file: path.slice(at + 1) };
}
