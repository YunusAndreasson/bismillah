<script lang="ts">
  import { onMount } from "svelte";
  import { loadFonts, setProfile, setTheme } from "../core/appearance.ts";
  import { bridge, type PairingKey, type Settings } from "./bridge.ts";
  import { followKeyboard } from "./keyboard.ts";
  import Menu from "./Menu.svelte";
  import { WritingPage } from "./page.ts";
  import Pairing from "./Pairing.svelte";
  import { Phone } from "./phone.svelte.ts";
  import { menuOf } from "./rows.ts";

  let paper = $state<HTMLElement>();
  /** Counts what changes on the page, because Svelte can't watch what can be undone there. */
  let edits = $state(0);
  const page = new WritingPage(() => paper, {
    edited: () => {
      edits++;
      phone.edited();
    },
    writing: (on) => {
      phone.wrote(on);
    },
  });
  const phone = new Phone(bridge, page);

  let menuOpen = $state(false);
  let pairing = $state.raw<PairingKey | null>(null);
  let settings = $state.raw<Settings>({
    theme: "system",
    profile: "duo",
    size: "medium",
    margins: "medium",
    zuhd: "off",
    basmallah: "on",
    typewriter: "on",
    smart_punctuation: "on",
  });

  async function apply(chosen: Settings): Promise<void> {
    setTheme(chosen.theme);
    setProfile(chosen.profile);
    paintBars();
    const root = document.documentElement;
    root.dataset.phoneSize = chosen.size;
    root.dataset.phoneMargins = chosen.margins;
    page.configure({
      basmallah: chosen.basmallah === "on",
      typewriter: chosen.typewriter === "on",
      smartPunctuation: chosen.smart_punctuation === "on",
      zuhd: chosen.zuhd !== "off",
      focusGranularity: chosen.zuhd === "sentence" ? "sentence" : "paragraph",
    });
    await loadFonts(chosen.profile);
    page.remeasure();
  }

  async function change(patch: Partial<Settings>): Promise<void> {
    settings = { ...settings, ...patch };
    void apply(settings);
    try {
      await bridge.setSettings(settings);
    } catch {
      phone.say("That setting applies for now, but it couldn't be saved.", "error");
    }
  }

  async function pair(): Promise<void> {
    try {
      pairing = await bridge.phoneKey();
    } catch {
      phone.say("This phone's key can't be read just now. Nothing has been changed.", "error");
    }
  }

  const menu = $derived.by(() => {
    if (!menuOpen) return null;
    void edits;
    return menuOf(phone, page, settings, {
      change: (patch) => void change(patch),
      pair: () => void pair(),
    });
  });

  /** The pen goes down at once, which answers the tap. The list is up to date before it shows, or
   * its rows would move under the finger, but a disk that hangs doesn't keep the menu shut. */
  async function openMenu(): Promise<void> {
    page.rest();
    const current = phone.keep().then(() => phone.refreshOwn());
    await Promise.race([current, new Promise((done) => setTimeout(done, 1000))]);
    menuOpen = true;
  }

  /** Done and New share a place, so a second tap in a hurry still means Done. */
  let doneAt = -Infinity;
  function end(): void {
    if (phone.writing) {
      doneAt = performance.now();
      page.rest();
    } else if (performance.now() - doneAt > 600) {
      void phone.begin();
    }
  }

  /** The bars follow the page: Android knows only the system's theme by itself. */
  function paintBars(): void {
    const dark =
      settings.theme === "dark" ||
      (settings.theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    (window as { bismillahBars?: { set(dark: boolean): void } }).bismillahBars?.set(dark);
  }

  onMount(() => {
    void (async () => {
      settings = await bridge.settings().catch(() => settings);
      // The page is measured in its fonts, so they come before it.
      await apply(settings);
      await phone.start();
    })();

    const system = window.matchMedia("(prefers-color-scheme: dark)");
    system.addEventListener("change", paintBars);
    // Out of sight, the app can be ended without a word. Back in sight, there may be room on
    // the disk for what couldn't be saved.
    const seen = () => void phone.keep();
    document.addEventListener("visibilitychange", seen);
    const unfollow =
      window.visualViewport &&
      followKeyboard(window.visualViewport, () => {
        if (phone.writing) page.rest();
      });

    // The way in until the camera exists. Debug builds only: tests/mobile/.
    if (import.meta.env.TAURI_ENV_DEBUG === "true") {
      Object.assign(window, {
        bismillahTest: {
          receiveFrame: (text: string) => phone.receive(text),
          status: () => document.getElementById("status")?.textContent?.trim() ?? "",
          shown: () => page.text(),
          documents: () => bridge.received(),
          own: () => bridge.own(),
          settings: () => settings,
          phoneKey: () => bridge.phoneKey(),
        },
      });
    }
    return () => {
      page.destroy();
      unfollow?.();
      document.removeEventListener("visibilitychange", seen);
      system.removeEventListener("change", paintBars);
    };
  });
</script>

<div id="page" bind:this={paper}></div>

<footer class="quiet">
  <button type="button" aria-haspopup="dialog" onclick={() => void openMenu()}>Menu</button>
  <div>
    <p id="status" role="status" data-tone={phone.line.tone}>
      {phone.line.before}{#if phone.line.stem}<bdi>{phone.line.stem}</bdi>{/if}{phone.line.after}
    </p>
    <!-- Outside the status, because a routine save isn't announced (DESIGN.md §12). -->
    <span class="saving">{phone.saving}</span>
  </div>
  <!-- A press would take the keyboard from the page, and Done would become New under it. -->
  <button type="button" class="end" onmousedown={(event) => event.preventDefault()} onclick={end}>
    {phone.writing ? "Done" : "New"}
  </button>
</footer>

<Pairing bind:shown={pairing} />
<Menu bind:open={menuOpen} {menu} writing={() => phone.writing} />
