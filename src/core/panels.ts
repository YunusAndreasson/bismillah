import type { Command, CommandContext, MenuSection } from "./commands.ts";
import { copy } from "./copy.ts";
import {
  contiguousCommand,
  fileMatches,
  foldedFile,
  fold,
  rankCommands,
  rankFiles,
  type FileCandidate,
} from "./fuzzy.ts";
import type { LibraryNode } from "./ipc.ts";
import type { SettingEntry, SettingsSection } from "./settingEntries.ts";
import { allFiles } from "./tree.ts";

/**
 * What Search lists (DESIGN.md §6, ADR-0018), apart from the component so it can be
 * tested: everything, or narrowed to files, commands or settings, with Tab moving
 * between them and the query carried along.
 */

export type Scope = "all" | "files" | "commands" | "settings";

/** In the order Tab moves through them. */
export const SCOPES: readonly Scope[] = ["all", "files", "commands", "settings"];

/** The scope after (1) or before (−1) this one, round the end. */
export function adjacent(scope: Scope, direction: 1 | -1): Scope {
  const at = SCOPES.indexOf(scope);
  return SCOPES[(at + direction + SCOPES.length) % SCOPES.length] ?? "all";
}

/** Holding Delete to edit a query must never continue into a file operation. */
export function canTrash(event: KeyboardEvent, caretAtEnd: boolean): boolean {
  return !event.repeat && (event.key !== "Delete" || caretAtEnd);
}

export type Item =
  | { kind: "file"; value: string; path: string; name: string }
  | { kind: "folder"; value: string; path: string; name: string; rest?: string }
  | { kind: "command"; value: string; command: Command }
  | { kind: "setting"; value: string; entry: SettingEntry }
  /** What an empty or unavailable library offers (Open a folder…, New file…). */
  | { kind: "action"; value: string; label: string; run: () => void };

export interface Group {
  id: string;
  /** Shown above the group; none for a single ranked list. */
  label: string | null;
  items: Item[];
  /** More files are available by typing in this listing. */
  limited?: boolean;
  /** In everything, a group cut short: how many its scope finds, and that scope. */
  more?: { total: number; scope: Scope };
}

export interface Input<F extends FileCandidate> {
  files: readonly F[];
  /** The library's tree, for its folders. */
  nodes: readonly LibraryNode[];
  recent: readonly string[];
  /** The open document's library-relative path. */
  ready?: boolean;
  active?: string | null;
  commands: readonly Command[];
  context: CommandContext;
  settings: readonly SettingEntry[];
}

/** Recent files listed before the others with nothing typed. */
export const RECENT = 7;
/** How many files and folders a query lists; the files with nothing typed. */
const FILES = 50;
const FOLDERS = 8;
export const ALL_FILES = 500;
/** How many of each kind everything lists for a query. */
const CAPS = { files: 5, folders: 2, commands: 4, settings: 4 } as const;

const fileItem = (f: FileCandidate, recent = false): Item => ({
  kind: "file",
  value: `${recent ? "recent" : "file"}:${f.path}`,
  path: f.path,
  name: f.name,
});
const folderItem = (f: FileCandidate): Extract<Item, { kind: "folder" }> => ({
  kind: "folder",
  value: `folder:${f.path}`,
  path: f.path,
  name: f.name,
});
const commandItem = (command: Command): Item => ({
  kind: "command",
  value: `command:${command.id}`,
  command,
});
const settingItem = (entry: SettingEntry): Item => ({
  kind: "setting",
  value: `setting:${entry.id}`,
  entry,
});

// LibraryStore replaces immutable listings. Keep only the folders and the
// handful of recent results, with no strong reference to a past listing.
const folderLists = new WeakMap<readonly LibraryNode[], readonly LibraryNode[]>();
const recentLists = new WeakMap<
  readonly FileCandidate[],
  { history: readonly string[]; files: FileCandidate[] }
>();

function recentFiles({ files, recent }: Input<FileCandidate>): FileCandidate[] {
  if (!recent.length) return [];
  const cached = recentLists.get(files);
  if (cached?.history === recent) return cached.files;
  const paths = new Set(recent);
  // One spare in case Everything omits the active file.
  const found = rankFiles("", files, recent, RECENT + 1).filter((f) => paths.has(f.path));
  recentLists.set(files, { history: recent, files: found });
  return found;
}

/** Every folder in the library that can be shown, in tree order. */
function allFolders(nodes: readonly LibraryNode[]): readonly LibraryNode[] {
  const cached = folderLists.get(nodes);
  if (cached) return cached;
  const out: LibraryNode[] = [];
  const walk = (list: readonly LibraryNode[]) => {
    for (const node of list) {
      if (node.kind !== "folder" || node.unavailable) continue;
      out.push(node);
      walk(node.children);
    }
  };
  walk(nodes);
  folderLists.set(nodes, out);
  return out;
}

/** "Essays/2026/let" → the folder "Essays/2026" (as written, matched without case or
 * marks) and "let" to find in it; no folder without a slash. */
export function splitQuery(query: string): { folder: string | null; rest: string } {
  const slash = query.lastIndexOf("/");
  if (slash < 0) return { folder: null, rest: query };
  return { folder: query.slice(0, slash), rest: query.slice(slash + 1) };
}

function resolveFolder(nodes: readonly LibraryNode[], folder: string) {
  const folders = allFolders(nodes);
  const exact = folders.find((f) => f.path === folder);
  if (exact) return [exact];
  const key = fold(folder.trim());
  return folders.filter((f) => foldedFile(f).path === key);
}

/** Only suggest a leaf name in a known folder. Rust validates it again. */
export function creationSuggestion(query: string, nodes: readonly LibraryNode[]) {
  const { folder, rest } = splitQuery(query);
  if (!rest.trim() || rest.startsWith(".") || /[\\:]/.test(rest) || /\p{Cc}/u.test(rest))
    return null;
  const name = /\.(md|markdown)$/i.test(rest) ? rest : rest + ".md";
  if (new TextEncoder().encode(name).length > 255) return null;
  if (folder === null) return { folder: undefined, name };
  if (!folder) return null;
  const matches = resolveFolder(nodes, folder);
  return matches.length === 1 && matches[0] ? { folder: matches[0].path, name } : null;
}

function browse(input: Input<FileCandidate>, everything: boolean): Group[] {
  const result: Group[] = [];
  const action = (id: string) => {
    const command = input.commands.find((c) => c.id === id);
    if (command) result.push({ id, label: null, items: [commandItem(command)] });
  };
  if (everything) action("file.new");
  const active = input.active;
  const recent = recentFiles(input)
    .filter((f) => f.path !== active)
    .slice(0, RECENT);
  if (active)
    result.push({
      id: "current",
      label: copy.panels.groups.current,
      items: [fileItem({ path: active, name: active.slice(active.lastIndexOf("/") + 1) })],
    });
  if (recent.length)
    result.push({
      id: "recent",
      label: copy.panels.groups.recent,
      items: recent.map((f) => fileItem(f, true)),
    });
  if (everything) {
    if (input.ready ?? input.files.length > 0) action("file.quickOpen");
  } else {
    const seen = new Set([active, ...recent.map((f) => f.path)]);
    const rest = input.files.slice(0, ALL_FILES + seen.size + 1).filter((f) => !seen.has(f.path));
    if (rest.length)
      result.push({
        id: "all",
        label: copy.panels.groups.all,
        limited: rest.length > ALL_FILES,
        items: rest.slice(0, ALL_FILES).map((f) => fileItem(f)),
      });
  }
  return result;
}

export function initialSelection(scope: Scope, query: string, items: readonly Item[]) {
  const previous =
    scope === "all" && !query.trim() ? items.find((i) => i.value.startsWith("recent:")) : undefined;
  return previous?.value ?? items[0]?.value ?? "";
}

function filesGroups<F extends FileCandidate>(query: string, input: Input<F>): Group[] {
  const { folder, rest } = splitQuery(query);
  // "Essays/": the folder itself, its own folders and every file in it.
  if (folder !== null && folder !== "") {
    const matches = resolveFolder(input.nodes, folder);
    if (matches.length > 1)
      return [
        {
          id: "folders",
          label: copy.panels.groups.folders,
          items: matches.map((f) => ({ ...folderItem(f), rest })),
        },
      ];
    const self = matches[0];
    if (!self) return [];
    const subfolders = self.children.filter((f) => f.kind === "folder" && !f.unavailable);
    const files = allFiles(self.children);
    const all = rest.trim() === "";
    const ranked = all ? files.slice(0, ALL_FILES) : rankFiles(rest, files, input.recent, FILES);
    const shownFolders = all ? subfolders : rankFiles(rest, subfolders, [], FOLDERS);
    return [
      {
        id: "folder",
        label: null,
        // The folder itself first, so F2, Delete and New file act on it.
        items: [...(all ? [folderItem(self)] : []), ...shownFolders.map(folderItem)],
      },
      // A folder listing can replace 50 filtered results with 500 rows.
      // Give it a distinct key so WebKit gets a single group replacement.
      {
        id: all ? "folder-files" : "files",
        label: null,
        items: ranked.map((f) => fileItem(f)),
        limited: all && files.length > ALL_FILES,
      },
    ].filter((g) => g.items.length > 0);
  }
  if (query.trim() === "") return browse(input, false);
  const files = rankFiles(query, input.files, input.recent, FILES).map((f) => fileItem(f));
  const matching = rankFiles(query, allFolders(input.nodes), [], FOLDERS).map(folderItem);
  const listed = [
    { id: "files", label: matching.length > 0 ? copy.panels.groups.files : null, items: files },
    { id: "folders", label: copy.panels.groups.folders, items: matching },
  ].filter((g) => g.items.length > 0);
  // A folder's name typed, and no file's: the folder first ("essays" → Essays/).
  const typed = fold(query.trim());
  const named = (items: Item[]) =>
    items.some((i) => (i.kind === "file" || i.kind === "folder") && fold(i.name).startsWith(typed));
  if (named(matching) && !named(files)) listed.reverse();
  return listed;
}

/** Search opens itself: those commands aren't listed among the results. */
const NOT_LISTED = new Set(["app.commandPalette", "app.findAnything"]);
const SECTION_ORDER: readonly MenuSection[] = ["File", "Edit", "Format", "View", "Help"];

const usableCommands = (input: Input<FileCandidate>) =>
  input.commands.filter(
    (c) => !NOT_LISTED.has(c.id) && (!c.available || c.available(input.context)),
  );

function commandGroups(query: string, input: Input<FileCandidate>): Group[] {
  const usable = usableCommands(input);
  if (query.trim() !== "")
    return [
      { id: "commands", label: null, items: rankCommands(query, usable).map(commandItem) },
    ].filter((g) => g.items.length > 0);
  return SECTION_ORDER.map((section) => ({
    id: section,
    label: copy.panels.sections[section],
    items: usable.filter((c) => c.section === section).map(commandItem),
  })).filter((g) => g.items.length > 0);
}

function settingGroups(query: string, input: Input<FileCandidate>): Group[] {
  if (query.trim() !== "")
    return [
      {
        id: "settings",
        label: null,
        items: rankCommands(query, input.settings).map(settingItem),
      },
    ].filter((g) => g.items.length > 0);
  const sections: SettingsSection[] = [];
  for (const entry of input.settings)
    if (!sections.includes(entry.section)) sections.push(entry.section);
  return sections.map((section) => ({
    id: section,
    label: copy.settings.sectionNames[section],
    items: input.settings.filter((e) => e.section === section).map(settingItem),
  }));
}

/** Everything keeps related results together and drops scattered matches when a run matches. */
function allGroups<F extends FileCandidate>(query: string, input: Input<F>): Group[] {
  if (query.trim() === "") return browse(input, true);
  // A folder typed: that folder's own listing, as Files gives it.
  if (query.includes("/")) return filesGroups(query, input);

  const usable = usableCommands(input);
  const shown = new Set(usable.map((c) => c.id));
  // A setting that is also a command is listed once, as the command, with its shortcut.
  const settings = input.settings.filter((e) => !(e.command && shown.has(e.command)));
  const files = fileMatches(query, input.files, input.recent, CAPS.files, true);
  const folders = fileMatches(query, allFolders(input.nodes), [], CAPS.folders, true);
  let commands = rankCommands(query, usable);
  let entries = rankCommands(query, settings);
  const contiguous = contiguousCommand(query);
  const runs = files.runs || folders.runs || commands.some(contiguous) || entries.some(contiguous);
  if (runs) {
    commands = commands.filter(contiguous);
    entries = entries.filter(contiguous);
  }
  const typed = fold(query.trim());
  const exact = commands.find(
    (c) => fold(c.label.replace(/…$/, "")) === typed || c.aliases?.some((a) => fold(a) === typed),
  );
  if (exact) commands = [exact, ...commands.filter((c) => c !== exact)];
  const showFiles = !runs || files.runs;
  const showFolders = !runs || folders.runs;
  const fileTotal = (showFiles ? files.total : 0) + (showFolders ? folders.total : 0);
  const fileItems = [
    ...(showFiles ? files.items.map((f) => fileItem(f)) : []),
    ...(showFolders ? folders.items.map(folderItem) : []),
  ];
  const group = (id: Scope, label: string, items: Item[], total: number): Group => ({
    id,
    label,
    items,
    ...(total > items.length ? { more: { total, scope: id } } : {}),
  });
  const results = [
    group("files", copy.panels.groups.files, fileItems, fileTotal),
    group(
      "commands",
      copy.panels.groups.commands,
      commands.slice(0, CAPS.commands).map(commandItem),
      commands.length,
    ),
    group(
      "settings",
      copy.panels.groups.settings,
      entries.slice(0, CAPS.settings).map(settingItem),
      entries.length,
    ),
  ].filter((g) => g.items.length > 0);
  if (exact && results[0]?.id === "files" && !/\.(md|markdown)$/i.test(typed)) {
    const filesGroup = results.shift();
    if (filesGroup) results.splice(1, 0, filesGroup);
  }
  return results;
}

/** What `scope` lists for `query`, in groups, best first. */
export function groups<F extends FileCandidate>(
  scope: Scope,
  query: string,
  input: Input<F>,
): Group[] {
  switch (scope) {
    case "all":
      return allGroups(query, input);
    case "files":
      return filesGroups(query, input);
    case "commands":
      return commandGroups(query, input);
    case "settings":
      return settingGroups(query, input);
  }
}

export const itemsOf = (list: readonly Group[]): Item[] => list.flatMap((g) => g.items);

/** The item `steps` away from `value`, stopping at either end, or the first. */
export function move(items: readonly Item[], value: string, steps: number): string {
  if (items.length === 0) return "";
  const at = items.findIndex((i) => i.value === value);
  if (at < 0) return items[0]?.value ?? "";
  // One step wraps round, as a list does; a page stops at the end.
  const next =
    Math.abs(steps) === 1
      ? (at + steps + items.length) % items.length
      : Math.min(items.length - 1, Math.max(0, at + steps));
  return items[next]?.value ?? "";
}
