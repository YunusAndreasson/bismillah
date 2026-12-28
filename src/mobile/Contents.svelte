<script lang="ts">
  import { flushSync, untrack } from "svelte";
  import { on } from "svelte/events";
  import Wordmark from "../ui/Wordmark.svelte";
  import { onBack } from "./back.ts";
  import type { Found } from "./bridge.ts";
  import { onClock, toTop } from "./clock.ts";
  import {
    ALL,
    folders,
    matching,
    onShelf,
    sameFolder,
    shelves,
    type Contents,
    type Section,
    type TextRow,
  } from "./contents.ts";
  import { hold } from "./hold.ts";
  import Icon from "./Icon.svelte";
  import { leaveKeyboard } from "./keyboard.ts";
  import NameField from "./NameField.svelte";
  import type { About } from "./rows.ts";
  import { swipe, type Swiped } from "./swipe.ts";
  import Values from "./Values.svelte";
  import Words from "./Words.svelte";

  /** Every text, on a page of its own to the left of the one that's being written (ADR-0030): the
   * contents, as in a book. */
  interface Props {
    open: boolean;
    /** What they're narrowed to, by its ID. */
    shelf: string;
    contents: Contents;
    /** Which texts have these words in them, and where. */
    find: (words: string) => Promise<Record<string, Found>>;
    /** Begins a text, in this folder. */
    begin: (folder: string | null) => void;
    /** Makes a folder. */
    add: (folder: string) => Promise<void>;
    /** Shows what can be done with something, in a sheet over this. */
    more: (about: () => About) => void;
    /** That sheet is open. */
    asking: boolean;
    /** Shows this phone's key for a stick. */
    pair: (() => void) | null;
    touch: (what: "chosen" | "loose") => void;
    self: HTMLElement | undefined;
  }
  let {
    open,
    shelf: chosen = $bindable(),
    contents,
    find,
    begin,
    add,
    more,
    asking,
    pair,
    touch,
    self = $bindable(),
  }: Props = $props();

  const NOTHING = "Nothing found";

  let query = $state("");
  const words = $derived(query.trim());
  /** What was last looked for. The names wait for the texts, so that the list changes once for each
   * letter, and "Nothing found" is true when it's said. */
  let found = $state.raw<{ words: string; inside: Record<string, Found> }>({
    words: "",
    inside: {},
  });
  const asked = $derived(found.words);
  let looking = false;
  /** The texts may have changed since. */
  let stale = false;
  let list = $state<HTMLElement>();
  let field = $state<HTMLInputElement>();
  let naming = $state(false);
  /** The row or the shelf that was held last. */
  let held = $state("");
  /** Which of them the sheet is about. */
  const subject = $derived(asking ? held : "");

  const all = $derived(shelves(contents));
  // It may have gone, with its last text or by itself.
  const shelf = $derived(all.find(({ id }) => id === chosen) ?? ALL);
  const places = $derived(
    all.map(({ id, label, about }) => ({
      label,
      on: id === shelf.id,
      choose: () => (chosen = id),
      ...(about && { more: () => show(id, about), held: id === subject }),
    })),
  );
  const searching = $derived(words !== "" && asked !== "");
  const any = $derived(contents.own.length + contents.stick.length + contents.removed.length > 0);
  const sections = $derived(
    searching ? matching(contents, asked, found.inside) : onShelf(contents, shelf),
  );

  /** What a screen reader says of the list, which changes far from the field. */
  const outcome = $derived.by(() => {
    if (!searching) return "";
    const count = sections.reduce((sum, { rows }) => sum + rows.length, 0);
    return count === 0 ? NOTHING : `${String(count)} found`;
  });

  /** One look at a time, and then at what has been typed by then. */
  async function look(): Promise<void> {
    if (looking) return;
    looking = true;
    while (stale || words !== asked) {
      stale = false;
      const next = words;
      const inside = next === "" ? {} : await find(next);
      found = { words: next, inside };
    }
    looking = false;
  }
  $effect(() => {
    void words;
    untrack(() => void look());
  });

  $effect(() => (open && query ? onBack(() => (query = "")) : undefined));
  $effect(() => {
    if (!open) return;
    // A screen reader begins at the top of what has come into view, and nothing takes the keyboard.
    self?.focus({ preventScroll: true });
    // A search is still there when somebody comes back from a text that it found.
    stale = true;
    untrack(() => void look());
    return () => {
      naming = false;
      aside?.close();
    };
  });
  // The best match is at the top, and so is the first text on a shelf.
  $effect(() => {
    void [asked, shelf.id];
    list?.scrollTo(0, 0);
  });
  $effect(() => {
    if (!open || asking || !list) return;
    const scroller = list;
    return onClock(() => toTop(scroller));
  });
  // Whoever begins to scroll is done typing.
  $effect(() => (list ? on(list, "touchmove", () => field?.blur(), { passive: true }) : undefined));

  function choose(row: TextRow): void {
    field?.blur();
    row.run();
  }

  function show(id: string, about: () => About): void {
    field?.blur();
    touch("loose");
    held = id;
    more(about);
  }

  // ---- A row that's held or swiped (ADR-0033) ------------------------------------------

  const DELETE = "Delete";

  let aside: Swiped | undefined;
  /** The row that has *Delete* behind it, for as long as no other does: it's still in sight while
   * the row goes back. */
  let behind = $state<string | null>(null);

  const rowOf = (on: Element): TextRow | undefined => {
    const id = on.closest("li")?.dataset["id"];
    return sections.flatMap(({ rows }) => rows).find((row) => row.id === id);
  };

  $effect(() => {
    if (!list) return;
    const rows = list;
    const swiped = swipe(rows, {
      row: (on) => (rowOf(on)?.remove ? on.closest("li") : null),
      behind: (row) => {
        flushSync(() => (behind = row.dataset["id"] ?? null));
        return row.querySelector<HTMLElement>(".behind span")?.offsetWidth ?? 0;
      },
      loose: () => touch("loose"),
      away: (row) => void away(row),
    });
    aside = swiped;
    const letGo = hold(rows, (on) => {
      const row = rowOf(on);
      if (!row?.about || rows.querySelector("[data-held]") || swiped.row) return false;
      show(row.id, row.about);
      return true;
    });
    return () => {
      swiped.stop();
      letGo();
      aside = undefined;
    };
  });

  // While a row is aside, a tap anywhere else only puts it back.
  $effect(() => {
    if (!self) return;
    let spent = false;
    const stops = [
      on(
        self,
        "pointerdown",
        ({ target }) => {
          const row = aside?.row;
          const at = target as Element;
          spent = !!row && !at.closest(".behind");
          // On the row itself a finger may still pull it on, or back.
          if (spent && !row?.contains(at)) aside?.close();
        },
        { capture: true },
      ),
      on(
        self,
        "click",
        (event) => {
          if (!spent) return;
          event.preventDefault();
          event.stopPropagation();
          spent = false;
          aside?.close();
        },
        { capture: true },
      ),
    ];
    return () => stops.forEach((stop) => stop());
  });

  /** The row goes, its place closes, and then the text is deleted. */
  async function away(gone: HTMLElement): Promise<void> {
    const remove = rowOf(gone)?.remove;
    if (!remove) return;
    gone.dataset["gone"] = "";
    let closes: Animation | undefined;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gone.style.setProperty("--by", "100%");
      const height = `${String(gone.offsetHeight)}px`;
      closes = gone.animate([{ height, offset: 0.4, easing: "ease-in-out" }, { height: "0px" }], {
        duration: 320,
        fill: "forwards",
      });
      await closes.finished;
    }
    await remove();
    // It's still there if it couldn't be.
    closes?.cancel();
    gone.style.removeProperty("--by");
    delete gone.dataset["gone"];
  }

  // ---- A new folder ---------------------------------------------------------------------

  function name(): void {
    naming = true;
    flushSync();
  }

  async function named(typed: string): Promise<void> {
    // It went away with the contents, so nothing was meant by it.
    if (!naming) return;
    if (typed.trim()) await add(sameFolder(typed, folders(contents)));
    naming = false;
  }
</script>

{#snippet rows(section: Section)}
  {#if section.heading}<h2>{section.heading}</h2>{/if}
  {#if section.note}<p class="quietly">{section.note}</p>{/if}
  <ul>
    {#each section.rows as row (row.id)}
      <li data-id={row.id}>
        <button
          type="button"
          class={["row", { held: row.id === subject }]}
          aria-current={row.here ? "page" : undefined}
          onclick={() => choose(row)}
        >
          <span class="text">
            <Words words={row.label} />
            {#if row.under}<bdi class="under">{row.under}</bdi>{/if}
          </span>
          {#if row.verb}<span class="ink">{row.verb}</span>{/if}
          {#if row.detail}<span class="detail">{row.detail}</span>{/if}
        </button>
        {#if behind === row.id}
          <button
            type="button"
            class="behind"
            onclick={({ currentTarget }) => {
              aside?.close();
              const li = currentTarget.closest("li");
              if (li) void away(li);
            }}
          >
            <span>{DELETE}</span>
          </button>
        {/if}
      </li>
    {/each}
  </ul>
{/snippet}

<section
  class={["contents", { open }]}
  aria-label="Texts"
  tabindex="-1"
  inert={!open}
  bind:this={self}
>
  <div class="list" aria-busy={words !== asked} bind:this={list}>
    {#if !searching}
      <h1><Wordmark /><span class="visually-hidden">emotional</span></h1>
      {#if any || places.length > 0}
        <Values name="shelf" label="Folder" values={places} sideways {touch}>
          {#if naming}
            <NameField label="New folder" named={(typed: string) => void named(typed)} />
          {:else}
            <button type="button" class="ink" onclick={name}>New folder</button>
          {/if}
        </Values>
      {/if}
    {/if}
    {#each sections as section (section.heading ?? "")}
      {@render rows(section)}
    {:else}
      {#if searching}
        <p class="quietly">{NOTHING}</p>
      {:else if shelf.folder !== null}
        <p class="quietly">No texts</p>
      {/if}
    {/each}
    {#if pair && !searching && shelf.id === ALL.id}
      <button type="button" class="pair" onclick={pair}>Pair with the ink stick</button>
    {/if}
  </div>
  <p class="visually-hidden" role="status">{outcome}</p>
  <form
    class="bar"
    role="search"
    onsubmit={(event) => {
      event.preventDefault();
      field?.blur();
    }}
  >
    {#if any}
      <div class="field">
        <input
          type="search"
          enterkeyhint="search"
          autocapitalize="off"
          autocorrect="off"
          dir="auto"
          placeholder="Search"
          aria-label="Search the texts"
          bind:this={field}
          bind:value={query}
        />
        {#if query}
          <button
            type="button"
            class="clear"
            aria-label="Clear"
            onclick={() => (query = "")}
            {@attach leaveKeyboard}
          >
            <Icon name="clear" />
          </button>
        {/if}
      </div>
    {/if}
    <button
      type="button"
      class="ink pen"
      aria-label="New text"
      onclick={() => {
        // Whoever comes back wants to see it.
        query = "";
        begin(shelf.folder);
      }}
    >
      <Icon name="pen" />
    </button>
  </form>
</section>
