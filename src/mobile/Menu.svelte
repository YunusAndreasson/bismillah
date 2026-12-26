<script lang="ts">
  import { Dialog } from "bits-ui";
  import { flushSync } from "svelte";
  import { onBack } from "./back.ts";
  import {
    firstView,
    matching,
    TITLES,
    type Act,
    type Level,
    type Menu,
    type Row,
    type Setting,
    type TextRow,
  } from "./menu.ts";
  import { pullAway } from "./pull.ts";
  import { nameParts } from "./receiving.ts";

  /** The menu (ADR-0029): a small sheet at the foot of the page, which stays in sight. */
  interface Props {
    open: boolean;
    /** What it holds, while it's open. */
    menu: Menu | null;
    /** The page has the pen, so closing leaves it there. */
    writing: () => boolean;
  }
  let { open = $bindable(), menu, writing }: Props = $props();

  let level = $state<Level | null>(null);
  let query = $state("");
  const searching = $derived(query.trim() !== "");
  const title = $derived(level && !searching ? TITLES[level] : "Menu");

  let sheet = $state<HTMLElement | null>(null);
  let list = $state<HTMLElement>();
  let field = $state<HTMLInputElement>();

  // It opens on its first view, whatever was looked for last.
  $effect(() => {
    if (open) return;
    level = null;
    query = "";
  });
  $effect(() => (open ? onBack(back) : undefined));
  $effect(() =>
    sheet
      ? pullAway(sheet, () => {
          // The keyboard is on top, so it goes first.
          if (document.activeElement === field) field?.blur();
          else open = false;
        })
      : undefined,
  );

  // The best match is at the top.
  $effect(() => {
    void query;
    list?.scrollTo(0, 0);
  });

  /** What was tapped is gone, so a screen reader begins again at the top, as the eye does. */
  function enter(next: Level | null): void {
    level = next;
    flushSync();
    list?.scrollTo(0, 0);
    sheet?.focus({ preventScroll: true });
  }

  /** One step: out of what was found, then out of a level, then out of the menu. */
  function back(): void {
    field?.blur();
    if (query) query = "";
    else if (level) enter(null);
    else open = false;
  }

  /** The menu is gone before the row runs, or it would take the page's keyboard back. */
  function choose(row: TextRow | Act): void {
    if (row.kind === "text" || !row.stays) {
      open = false;
      flushSync();
    }
    void row.run();
  }
</script>

{#snippet word(act: Act)}
  <button
    type="button"
    class:apart={act.apart}
    aria-label={act.label}
    disabled={act.off}
    onclick={() => choose(act)}>{act.word ?? act.label}</button
  >
{/snippet}

{#snippet setting({ id, label, values }: Setting)}
  <div class="setting" role="radiogroup" aria-labelledby="setting-{id}">
    <span id="setting-{id}">{label}</span>
    <span class="values">
      {#each values as { label: value, on, choose } (value)}
        <label>
          <input type="radio" class="visually-hidden" name={id} checked={on} onchange={choose} />
          {value}
        </label>
      {/each}
    </span>
  </div>
{/snippet}

{#snippet rows(items: Row[], recent = false)}
  <ul class={{ recent }} aria-label={recent ? "Recent texts" : undefined}>
    {#each items as row (row.id)}
      <li>
        {#if row.kind === "setting"}
          {@render setting(row)}
        {:else if row.kind === "act"}
          <button type="button" class="act" onclick={() => choose(row)}>{row.label}</button>
        {:else}
          {@const { stem, ending } = nameParts(row.label)}
          <button
            type="button"
            aria-current={row.here ? "true" : undefined}
            onclick={() => choose(row)}
          >
            <span class="text">
              <span class="name"><bdi>{stem}</bdi><span class="ending">{ending}</span></span>
              {#if row.under}<bdi class="under">{row.under}</bdi>{/if}
            </span>
            {#if row.verb}<span class="act">{row.verb}</span>{/if}
            {#if row.here || row.detail}
              <span class="detail">{row.here ? "Showing" : row.detail}</span>
            {/if}
          </button>
        {/if}
      </li>
    {/each}
  </ul>
{/snippet}

<Dialog.Root bind:open>
  <Dialog.Portal>
    <Dialog.Overlay class="sheet-scrim" />
    <Dialog.Content
      class={["sheet", { searching }]}
      bind:ref={sheet}
      tabindex={-1}
      onOpenAutoFocus={(event) => {
        // Nothing in it is chosen yet, and the keyboard comes only when the field is tapped.
        event.preventDefault();
        sheet?.focus({ preventScroll: true });
      }}
      onCloseAutoFocus={(event) => {
        if (writing()) event.preventDefault();
      }}
      onEscapeKeydown={(event) => {
        event.preventDefault();
        back();
      }}
    >
      {#if menu}
        <div class="list" bind:this={list}>
          <Dialog.Title class={level && !searching ? "title" : "visually-hidden"}>
            {title}
          </Dialog.Title>
          {#if searching}
            {#each matching(menu, query) as { heading, rows: found } (heading)}
              <h3>{heading}</h3>
              {@render rows(found)}
            {:else}
              <p class="quietly">Nothing matches.</p>
            {/each}
          {:else if level === "settings"}
            {#each menu.settings as group (group[0]?.id)}
              {@render rows(group)}
            {/each}
            <div class="words">
              {#each menu.app as act (act.id)}{@render word(act)}{/each}
            </div>
          {:else if level === "texts"}
            {@render rows(menu.texts)}
            {#if menu.removed.length > 0}
              <h3>Removed</h3>
              {@render rows(menu.removed)}
            {/if}
          {:else if level}
            {#if level === "stick" && menu.standing}<p class="quietly">{menu.standing}</p>{/if}
            {@render rows(menu[level])}
          {:else}
            {@const { acts, recent, doors } = firstView(menu)}
            {#if acts.length > 0}
              <div
                class="words"
                role="group"
                aria-label={menu.page.length > 0 ? "This text" : "Begin"}
              >
                {#each acts as act (act.id)}{@render word(act)}{/each}
                {#if menu.versions.length > 0}
                  <button type="button" class="apart" onclick={() => enter("versions")}>
                    {menu.versions.length} versions
                  </button>
                {/if}
              </div>
              <hr />
            {/if}
            {#if recent.length > 0}{@render rows(recent, true)}{/if}
            <div class="words doors">
              {#each doors as { to, count } (to)}
                <button type="button" onclick={() => enter(to)}>
                  {TITLES[to]}
                  {#if count}<span class="detail">{count}</span>{/if}
                </button>
              {/each}
            </div>
          {/if}
        </div>
      {/if}
      <!-- Where the button was that opened it, so the same place closes it. -->
      <form
        class="bar"
        role="search"
        onsubmit={(event) => {
          event.preventDefault();
          field?.blur();
        }}
      >
        <button type="button" onclick={back}>{level || query ? "Back" : "Close"}</button>
        <input
          type="search"
          enterkeyhint="search"
          dir="auto"
          placeholder="Search"
          aria-label="Search texts, actions and settings"
          bind:this={field}
          bind:value={query}
        />
      </form>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
