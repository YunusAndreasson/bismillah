import { invoke } from "@tauri-apps/api/core";
import type { Profile } from "../core/appearance.ts";
import type { FocusGranularity } from "../editor/zuhd.ts";
import type { Frame, RunProgress } from "./receiving.ts";

/**
 * Typed bridge to the phone's Rust commands (mobile/src-tauri/src/lib.rs). Nothing here
 * names a path: a received text goes by its digest, and one of the writer's own by the ID
 * that Rust gave it.
 */

export interface Version {
  digest: string;
  bytes: number;
  received_ms: number | null;
}

export interface ReceivedText {
  name: string | null;
  selection: boolean;
  /** Latest arrival first. */
  versions: Version[];
}

export interface OpenedReceived {
  text: string;
  bytes: number;
  exact: boolean;
}

/** The received text a copy was made from. */
export interface Origin {
  name: string | null;
  digest: string;
}

export interface OwnText {
  id: string;
  /** Its first line with words in it; null if it has none. */
  title: string | null;
  edited_ms: number | null;
  copy_of: Origin | null;
  /** The name of the folder it's kept in, if it's in one. There are none inside another. */
  folder: string | null;
}

export interface RemovedText {
  id: string;
  title: string | null;
  removed_ms: number;
}

export interface OpenedOwn {
  id: string;
  text: string;
  title: string | null;
  copy_of: Origin | null;
  folder: string | null;
}

/** Where a text has the words that somebody searches for. */
export interface Found {
  /** The line they're in, from a little before them. */
  line: string;
  /** The words themselves, in UTF-16 code units. */
  from: number;
  to: number;
}

export interface Place {
  page: { kind: "own"; id: string } | { kind: "received"; digest: string };
  /** The first character in view, in UTF-16 code units. */
  top: number;
}

/** What a phone's writer can change (mobile/src-tauri/src/settings.rs). */
export interface Settings {
  profile: Exclude<Profile, "custom">;
  /** What stays lit where one writes, in Zuhd mode, or the whole page. */
  lit: FocusGranularity | "page";
  typewriter: "on" | "off";
  transliteration: "off" | "on";
  opening: "plain" | "basmallah";
}

/** What a finger is told, where the phone can say it (mobile/src-tauri/src/phone.rs). */
export type Touch = "chosen" | "loose" | "arrived" | "failed";

/** What the writer types into the stick, and the words both sides then show. */
export interface PairingKey {
  key: string;
  words: string;
}

export const bridge = {
  received: () => invoke<ReceivedText[]>("documents"),
  openReceived: (digest: string) => invoke<OpenedReceived>("document_open", { id: digest }),
  receive: (text: string) => invoke<Frame>("receive_frame", { text }),
  latestRun: () => invoke<RunProgress | null>("run_latest"),
  /** `folders` are the names of the writer's own, also of those with nothing in them. */
  own: () =>
    invoke<{ texts: OwnText[]; removed: RemovedText[]; folders: string[] }>("writing_list"),
  openOwn: (id: string) => invoke<OpenedOwn>("writing_open", { id }),
  /** Without an ID it begins a text, in this folder. Resolves once the text is on the disk, and
   * rejects with a `SaveError`, as do the next eight. */
  save: (id: string | null, text: string, folder: string | null) =>
    invoke<{ id: string; title: string | null }>("writing_save", { id, text, folder }),
  /** Resolves with the folder's name as it's kept. */
  file: (id: string, folder: string | null) =>
    invoke<string | null>("writing_file", { id, folder }),
  /** The one copy of a received text, which is made if there's none. */
  copy: (digest: string, name: string | null) =>
    invoke<OpenedOwn>("writing_copy", { digest, name }),
  remove: (id: string) => invoke<null>("writing_remove", { id }),
  restore: (id: string, removedMs: number) => invoke<string>("writing_restore", { id, removedMs }),
  /** Resolves with what the folder is called: one that's there already may have that name. `null` if
   * there's nothing to see in it. */
  addFolder: (name: string) => invoke<string | null>("folder_add", { name }),
  /** Rejects with `exists` if another folder has that name. */
  renameFolder: (name: string, to: string) => invoke<string>("folder_rename", { name, to }),
  /** Its texts stay, in no folder, and are in it again once it's restored. */
  deleteFolder: (name: string) => invoke<null>("folder_delete", { name }),
  restoreFolder: (name: string) => invoke<null>("folder_restore", { name }),
  /** This and the next show the phone's own list of apps for a copy of the text (ADR-0028). Which
   * one is picked isn't known here. An iPhone puts `words` into a message (words.ts), and every
   * other app gets the file. They reject with a `SaveError` if there's nothing to show. */
  shareOwn: (id: string, words: string | null) => invoke<null>("writing_share", { id, words }),
  shareReceived: (digest: string, name: string, selection: boolean, words: string | null) =>
    invoke<null>("document_share", { id: digest, name, selection, words }),
  /** Opens an address in the phone's browser or mail app, and says whether it could. */
  openLink: (address: string) => invoke<boolean>("link_open", { address }),
  /** Where the texts have all of these words, by the name of their file without its ending. */
  search: (query: string) => invoke<Record<string, Found>>("search_texts", { query }),
  place: () => invoke<Place | null>("place_get"),
  setPlace: (place: Place) => invoke<null>("place_set", { place }),
  phoneKey: () => invoke<PairingKey>("phone_key"),
  settings: () => invoke<Settings>("settings_get"),
  setSettings: (settings: Settings) => invoke<null>("settings_set", { settings }),
  /** Neither of these is worth a word when it fails. */
  touch: (touch: Touch): void => void invoke("phone_touch", { touch }).catch(() => undefined),
  /** The phone's own bar with the time and the network. */
  clock: (shown: boolean) => invoke<null>("phone_clock", { shown }).catch(() => null),
};

export type Bridge = typeof bridge;
