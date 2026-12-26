<script lang="ts">
  import { untrack } from "svelte";
  import { on } from "svelte/events";
  import { arabicRuns } from "../editor/scriptRuns.ts";
  import Wordmark from "../ui/Wordmark.svelte";
  import { onBack } from "./back.ts";
  import type { Found } from "./bridge.ts";
  import {
    ALL,
    matching,
    onShelf,
    shelves,
    type Contents,
    type Section,
    type TextRow,
  } from "./contents.ts";
  import Icon from "./Icon.svelte";
  import { pull } from "./pull.ts";
  import Values from "./Values.svelte";

  /** Every text, on a page of its own to the left of the one that's being written (ADR-0030): the
   * contents, as in a book. */
  interface Props {
    open: boolean;
    contents: Contents;
    /** Which texts have these words in them, and where. */
    find: (words: string) => Promise<Record<string, Found>>;
    /** Begins a text, in this folder. */
    begin: (folder: string | null) => void;
    /** Shows this phone's key for a stick. */
    pair: (() => void) | null;
    touch: (what: "chosen" | "loose") => void;
    self: HTMLElement | undefined;
  }
  let {
    open = $bindable(),
    contents,
    find,
    begin,
    pair,
    touch,
    self = $bindable(),
  }: Props = $props();

  /** A name in parts, because Arabic has a font and a size of its own, as on the page. */
  function scripts(name: string): { words: string; lang?: "ar" }[] {
    const parts: { words: string; lang?: "ar" }[] = [];
    let at = 0;
    for (const { from, to } of arabicRuns(name)) {
      if (from > at) parts.push({ words: name.slice(at, from) });
      parts.push({ words: name.slice(from, to), lang: "ar" });
      at = to;
    }
    if (at < name.length) parts.push({ words: name.slice(at) });
    return parts;
  }

  const NOTHING = "Nothing found";

  let query = $state("");
  const words = $derived(query.trim());
  /** What was last looked for. The names wait for the texts, so that the list changes once for each
   * letter, and "Nothing found" is true when it's said. */
  let found = $state.raw<{ words: string; inside: Record<string, Found> }>({
    words: "",
    inside: {},
  });
  let looking = false;
  let chosen = $state(ALL.id);
  let list = $state<HTMLElement>();
  let field = $state<HTMLInputElement>();

  const all = $derived(shelves(contents));
  // The last text in a folder may have left it.
  const shelf = $derived(all.find(({ id }) => id === chosen) ?? ALL);
  const places = $derived(
    all.map(({ id, label }) => ({ label, on: id === shelf.id, choose: () => (chosen = id) })),
  );
  const searching = $derived(words !== "" && found.words !== "");
  const any = $derived(contents.own.length + contents.stick.length + contents.removed.length > 0);
  const sections = $derived(
    searching ? matching(contents, found.words, found.inside) : onShelf(contents, shelf),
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
    while (words !== found.words) {
      const asked = words;
      const inside = asked === "" ? {} : await find(asked);
      found = { words: asked, inside };
    }
    looking = false;
  }
  $effect(() => {
    void words;
    untrack(() => void look());
  });

  $effect(() => (open && query ? onBack(() => (query = "")) : undefined));
  // A screen reader begins at the top of what has come into view, and nothing takes the keyboard.
  $effect(() => {
    if (open) self?.focus({ preventScroll: true });
    else query = "";
  });
  // The best match is at the top, and so is the first text on a shelf.
  $effect(() => {
    void [found, shelf.id];
    list?.scrollTo(0, 0);
  });
  // Whoever begins to scroll is done typing.
  $effect(() => (list ? on(list, "touchmove", () => field?.blur(), { passive: true }) : undefined));
  // What was pulled in from the left goes back the same way.
  $effect(() => {
    const page = self;
    if (!page) return;
    return pull(page, {
      along: "x",
      towards: -1,
      from: ({ target }) => !(target as Element).closest(".values"),
      far: () => page.clientWidth / 3,
      to: (pulled) => {
        page.toggleAttribute("data-held", pulled !== null);
        page.style.translate = pulled === null ? "" : `${-pulled}px`;
      },
      loose: () => touch("loose"),
      done: () => (open = false),
    });
  });

  function choose(row: TextRow): void {
    field?.blur();
    row.run();
  }
</script>

{#snippet rows(section: Section)}
  {#if section.heading}<h2>{section.heading}</h2>{/if}
  {#if section.note}<p class="quietly">{section.note}</p>{/if}
  <ul>
    {#each section.rows as row (row.id)}
      <li>
        <button
          type="button"
          aria-current={row.here ? "page" : undefined}
          onclick={() => choose(row)}
        >
          <span class="text">
            <span class="title" dir="auto">
              {#each scripts(row.label) as { words, lang }, at (at)}<span {lang}>{words}</span
                >{/each}
            </span>
            {#if row.under}<bdi class="under">{row.under}</bdi>{/if}
          </span>
          {#if row.verb}<span class="ink">{row.verb}</span>{/if}
          {#if row.detail}<span class="detail">{row.detail}</span>{/if}
        </button>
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
  <div class="list" aria-busy={words !== found.words} bind:this={list}>
    {#if !searching}
      <h1><Wordmark /><span class="visually-hidden">emotional</span></h1>
    {/if}
    {#if places.length > 0 && !searching}
      <Values name="shelf" label="Folder" values={places} sideways {touch} />
    {/if}
    {#each sections as section (section.heading ?? "")}
      {@render rows(section)}
    {:else}
      {#if searching}<p class="quietly">{NOTHING}</p>{/if}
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
    {/if}
    <button type="button" class="ink" aria-label="New text" onclick={() => begin(shelf.folder)}>
      <Icon name="pen" />
    </button>
  </form>
</section>
