<script lang="ts">
  import { onMount, untrack } from "svelte";
  import {
    loadFonts,
    loadOtherFonts,
    setHighContrast,
    setProfile,
    setTheme,
  } from "../core/appearance.ts";
  import { onBack } from "./back.ts";
  import { bridge, type PairingKey, type Settings } from "./bridge.ts";
  import { onClock } from "./clock.ts";
  import Contents from "./Contents.svelte";
  import { called } from "./contents.ts";
  import { arrivedAt } from "./dates.ts";
  import Formats from "./Formats.svelte";
  import Icon from "./Icon.svelte";
  import { followKeyboard, leaveKeyboard } from "./keyboard.ts";
  import Letters from "./Letters.svelte";
  import type { Format } from "./marks.ts";
  import Notice from "./Notice.svelte";
  import { WritingPage } from "./page.ts";
  import Pairing from "./Pairing.svelte";
  import { Phone } from "./phone.svelte.ts";
  import { pull } from "./pull.ts";
  import { aboutText, contentsOf, type About } from "./rows.ts";
  import Sheet from "./Sheet.svelte";
  import { followTextSize, setTextSize } from "./size.ts";

  let desk = $state<HTMLElement>();
  let top = $state<HTMLElement>();
  let paper = $state<HTMLElement>();
  let contents = $state<HTMLElement>();
  let over = $state<HTMLElement | null>(null);
  /** Counts what changes on the page, because Svelte can't watch what can be undone there. */
  let edits = $state(0);
  /** Counts what the pen does there, and an effect that moves it doesn't follow this. */
  let moves = $state(0);
  /** The line that the text goes by is out of view. */
  let under = $state(false);
  /** The formats lie over the keyboard. */
  let formatting = $state(false);
  const page = new WritingPage(() => paper, {
    edited: () => {
      edits++;
      phone.edited();
    },
    writing: (on) => {
      if (on) holdTop();
      else formatting = false;
      phone.wrote(on);
    },
    under: (on) => (under = on),
    moved: () => untrack(() => moves++),
    follow: (address) => void phone.follow(address),
  });
  const phone = new Phone(bridge, page);

  /** What the sheet is about, while it's open. */
  let subject = $state.raw<(() => About) | null>(null);
  let pairing = $state.raw<PairingKey | null>(null);
  let settings = $state.raw<Settings>({
    profile: "duo",
    lit: "paragraph",
    typewriter: "on",
    transliteration: "off",
    opening: "plain",
  });

  async function apply(chosen: Settings): Promise<void> {
    setProfile(chosen.profile);
    page.configure({
      basmallah: chosen.opening === "basmallah",
      typewriter: chosen.typewriter === "on",
      zuhd: chosen.lit !== "page",
      focusGranularity: chosen.lit === "sentence" ? "sentence" : "paragraph",
    });
    await loadFonts(chosen.profile);
    page.remeasure();
  }

  async function change(patch: Partial<Settings>): Promise<void> {
    settings = { ...settings, ...patch };
    void apply(settings);
    if ("lit" in patch && over) page.showZuhd(over.getBoundingClientRect().top);
    try {
      await bridge.setSettings(settings);
    } catch {
      phone.say("That setting applies for now, but it couldn't be saved.", "error");
    }
  }

  /** A phone that can't read a stick's codes yet has nothing to pair for. Until there's a camera only
   * the tests bring prints (mobile/PLAN.md, M2). */
  const reads = import.meta.env.TAURI_ENV_DEBUG === "true";

  async function pair(): Promise<void> {
    try {
      pairing = await bridge.phoneKey();
    } catch {
      phone.say("This phone's key can't be read just now. Nothing has been changed.", "error");
    }
  }

  const about = $derived.by(() => {
    void edits;
    return subject?.() ?? null;
  });

  /** What's open. The writer's own text goes by its first line, which says so itself while it's
   * in view. A print goes by its file, and an earlier version by when it came as well. */
  const name = $derived.by(() => {
    const { open } = phone;
    if (open?.kind === "own") return { text: open.title ?? "", when: "", shown: under };
    if (!open) return { text: "", when: "", shown: false };
    const versions = phone.received.find(
      (text) => text.name === open.name && text.selection === open.selection,
    )?.versions;
    const at = versions?.findIndex((version) => version.digest === open.digest) ?? 0;
    return {
      text: called(open.name),
      when: at > 0 ? arrivedAt(versions?.[at]?.received_ms ?? null) : "",
      shown: true,
    };
  });

  const formats = $derived.by(() => {
    void moves;
    return formatting ? page.formats() : null;
  });

  /** *Done* and the drops share a place, so a second tap in a hurry still means *Done*. */
  let doneAt = -Infinity;
  function done(): void {
    doneAt = performance.now();
    page.rest();
  }
  function more(): void {
    if (performance.now() - doneAt > 600)
      subject = () => aboutText(phone, page, settings, (patch) => void change(patch));
  }

  /** The phone's clock goes while somebody writes, and on some phones the room for it as well. The
   * page keeps that room until the phone is turned, so that no line moves. */
  function holdTop(): void {
    if (!top) return;
    document.documentElement.style.setProperty("--held-top", getComputedStyle(top).paddingTop);
  }

  /** Light and dark follow the phone by themselves (tokens.css). */
  const contrast = window.matchMedia("(prefers-contrast: more)");
  const followContrast = (): void => setHighContrast(contrast.matches);

  $effect(() => {
    if (!subject) page.showZuhd(null);
  });

  // The contents are where the app begins, so from there Android's own way back leaves it.
  $effect(() =>
    phone.browsing || subject || pairing ? undefined : onBack(() => void phone.browse()),
  );

  $effect(() => (phone.browsing || subject || pairing ? undefined : onClock(() => page.toTop())));

  // They lie to the left of the page, and come with a finger from that edge as well.
  $effect(() => {
    if (!desk) return;
    let held = false;
    return pull(desk, {
      along: "x",
      towards: 1,
      // Reading is mostly scrolling, which never waits for anything here.
      still: false,
      from: ({ clientX }) => clientX < 24 && !phone.browsing && phone.open !== null,
      far: () => window.innerWidth / 3,
      to: (pulled) => {
        if (!contents) return;
        if (pulled !== null && !held) void phone.list();
        held = pulled !== null;
        contents.toggleAttribute("data-held", held);
        contents.style.translate =
          pulled === null ? "" : `calc(-100% + ${String(Math.min(pulled, window.innerWidth))}px) 0`;
      },
      loose: () => bridge.touch("loose"),
      done: () => (phone.browsing = true),
    });
  });

  onMount(() => {
    const unscale = followTextSize(() => page.remeasure());
    void (async () => {
      settings = await bridge.settings().catch(() => settings);
      // The page is measured in its fonts, so they come before it.
      await apply(settings);
      await phone.start();
      // The first word in italics or of the Qur'an would wait for its font and then move the line.
      await loadOtherFonts();
      page.remeasure();
    })();

    followContrast();
    contrast.addEventListener("change", followContrast);
    // Out of sight, the app can be ended without a word. Back in sight, there may be room on
    // the disk for what couldn't be saved.
    const seen = () => {
      if (document.hidden) page.finish();
      void phone.keep();
    };
    document.addEventListener("visibilitychange", seen);
    const upright = window.matchMedia("(orientation: portrait)");
    const turned = () => document.documentElement.style.removeProperty("--held-top");
    upright.addEventListener("change", turned);
    const unfollow =
      window.visualViewport &&
      followKeyboard(window.visualViewport, () => {
        if (phone.writing) page.rest();
      });

    // The way in until the camera exists: tests/mobile/.
    if (reads) {
      Object.assign(window, {
        bismillahTest: {
          receiveFrame: (text: string) => phone.receive(text),
          status: () => document.getElementById("status")?.textContent?.trim() ?? "",
          saved: () => phone.saved,
          shown: () => page.text(),
          documents: () => bridge.received(),
          own: () => bridge.own(),
          settings: () => settings,
          phoneKey: () => bridge.phoneKey(),
          // What the phone itself decides, where there's no phone.
          theme: setTheme,
          size: (scale: number) => {
            setTextSize(scale);
            page.remeasure();
          },
        },
      });
    }
    return () => {
      page.destroy();
      unscale();
      unfollow?.();
      document.removeEventListener("visibilitychange", seen);
      upright.removeEventListener("change", turned);
      contrast.removeEventListener("change", followContrast);
    };
  });
</script>

<!-- One text, and as little as possible beside it. -->
<main class={["desk", { writing: phone.writing }]} inert={phone.browsing} bind:this={desk}>
  <header class="top" bind:this={top} {@attach leaveKeyboard}>
    <button type="button" class="back" aria-label="All texts" onclick={() => void phone.browse()}>
      <Icon name="back" />
    </button>
    <h1 class={{ shown: name.shown }}>
      <bdi>{name.text}</bdi>
      {#if name.when}<span class="when">{name.when}</span>{/if}
    </h1>
    {#if phone.writing}
      <button
        type="button"
        class={["format", { ink: formatting }]}
        aria-label="Format"
        aria-expanded={formatting}
        aria-controls={formatting ? "formats" : undefined}
        onclick={() => (formatting = !formatting)}
      >
        Aa
      </button>
      <button type="button" class="ink done" onclick={done}>Done</button>
    {:else}
      {#if phone.open?.kind === "received"}
        <button type="button" class="ink" onclick={() => void phone.edit()}>Edit</button>
      {/if}
      <button
        type="button"
        class="ink more"
        aria-label="More"
        aria-haspopup="dialog"
        onclick={more}
      >
        <Icon name="more" />
      </button>
    {/if}
  </header>
  <div id="page" bind:this={paper}></div>
  {#if phone.writing && formats}
    <Formats {formats} put={(format: Format) => page.format(format)} />
  {:else if phone.writing && settings.transliteration === "on"}
    <Letters put={(letter: string) => page.put(letter)} />
  {/if}
</main>

<Contents
  open={phone.browsing}
  bind:shelf={phone.shelf}
  bind:self={contents}
  contents={contentsOf(phone)}
  find={(words: string) => phone.find(words)}
  begin={(folder: string | null) => void phone.begin(folder)}
  add={(folder: string) => phone.addFolder(folder)}
  more={(about: () => About) => (subject = about)}
  asking={subject !== null}
  pair={reads ? () => void pair() : null}
  touch={bridge.touch}
/>
<Notice line={phone.line} lifted={phone.browsing} />
<Sheet
  bind:open={
    () => subject !== null,
    (open) => {
      if (!open) subject = null;
    }
  }
  bind:self={over}
  {about}
  touch={bridge.touch}
/>
<Pairing bind:shown={pairing} touch={bridge.touch} />
