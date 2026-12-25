import { invoke } from "@tauri-apps/api/core";
import type { Profile, Theme } from "../core/appearance.ts";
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
}

export interface RemovedText {
  id: string;
  title: string | null;
  removed_ms: number;
}

export interface OpenedOwn {
  id: string;
  text: string;
  mixed_line_endings: boolean;
  copy_of: Origin | null;
}

export interface Place {
  page: { kind: "own"; id: string } | { kind: "received"; digest: string };
  /** The first character in view, in UTF-16 code units. */
  top: number;
}

/** What a phone's writer can change (mobile/src-tauri/src/settings.rs). */
export interface Settings {
  theme: Theme;
  profile: Exclude<Profile, "custom">;
  size: "small" | "medium" | "large";
  margins: "small" | "medium" | "large";
  zuhd: "off" | FocusGranularity;
  basmallah: "on" | "off";
  typewriter: "on" | "off";
  smart_punctuation: "on" | "off";
}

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
  own: () => invoke<{ texts: OwnText[]; removed: RemovedText[] }>("writing_list"),
  openOwn: (id: string) => invoke<OpenedOwn>("writing_open", { id }),
  /** Without an ID it begins a text. Resolves with the text's ID once it's on the disk, and
   * rejects with a `SaveError`, as do the next three. */
  save: (id: string | null, text: string) => invoke<string>("writing_save", { id, text }),
  copy: (digest: string, name: string | null) =>
    invoke<OpenedOwn>("writing_copy", { digest, name }),
  remove: (id: string) => invoke<null>("writing_remove", { id }),
  restore: (id: string, removedMs: number) => invoke<string>("writing_restore", { id, removedMs }),
  /** This and the next show the phone's own list of apps for a copy of the text (ADR-0028). Which
   * one is picked isn't known here. They reject with a `SaveError` if there's nothing to show. */
  shareOwn: (id: string) => invoke<null>("writing_share", { id }),
  shareReceived: (digest: string, name: string, selection: boolean) =>
    invoke<null>("document_share", { id: digest, name, selection }),
  place: () => invoke<Place | null>("place_get"),
  setPlace: (place: Place) => invoke<null>("place_set", { place }),
  phoneKey: () => invoke<PairingKey>("phone_key"),
  settings: () => invoke<Settings>("settings_get"),
  setSettings: (settings: Settings) => invoke<null>("settings_set", { settings }),
};

export type Bridge = typeof bridge;
