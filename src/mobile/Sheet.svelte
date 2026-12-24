<script lang="ts">
  import { Dialog } from "bits-ui";
  import { flushSync } from "svelte";
  import { SvelteSet } from "svelte/reactivity";
  import { nameParts } from "./receiving.ts";
  import { firstRows, matchingSections, type Row, type Section } from "./sheet.ts";

  /** Search, as a sheet from the bottom: texts, commands and settings in one list. */
  interface Props {
    open: boolean;
    rows: Row[];
    /** The page has the pen, so closing leaves it there. */
    writing: () => boolean;
  }
  let { open = $bindable(), rows, writing }: Props = $props();

  let query = $state("");
  /** The sections that show all their rows. */
  const whole = new SvelteSet<Section>();
  const sections = $derived(
    matchingSections(rows, query).map(({ section, rows: all }) => {
      const shown = query.trim() || whole.has(section) ? all : firstRows(section, all);
      return { section, shown, count: all.length };
    }),
  );

  $effect(() => {
    if (!open) return;
    query = "";
    whole.clear();
  });

  /** Opening a text or running a command closes the sheet; a setting stays to be seen. The
   * sheet is gone before the row runs, or it would take the page's keyboard back. */
  function choose(row: Row): void {
    if (row.section !== "Settings") {
      open = false;
      flushSync();
    }
    void row.run();
  }
</script>

<Dialog.Root bind:open>
  <Dialog.Portal>
    <Dialog.Overlay class="sheet-scrim" />
    <Dialog.Content
      class="sheet"
      onOpenAutoFocus={(event) => {
        // The keyboard comes up only when the writer taps the field.
        event.preventDefault();
      }}
      onCloseAutoFocus={(event) => {
        if (writing()) event.preventDefault();
      }}
    >
      <Dialog.Title class="visually-hidden">Search</Dialog.Title>
      <div class="field">
        <input
          type="search"
          dir="auto"
          placeholder="Search"
          aria-label="Search texts, commands and settings"
          bind:value={query}
        />
        <Dialog.Close class="close">Close</Dialog.Close>
      </div>
      <div class="list">
        {#each sections as { section, shown, count } (section)}
          <h2>{section}</h2>
          <ul>
            {#each shown as row (row.id)}
              {@const { stem, ending } = nameParts(row.label)}
              <li>
                <button
                  type="button"
                  aria-current={row.here ? "true" : undefined}
                  onclick={() => choose(row)}
                >
                  <span class="label">
                    {#if row.above}<bdi class="above">{row.above}</bdi>{/if}
                    <span><bdi>{stem}</bdi>{ending}</span>
                  </span>
                  <span class="detail">{row.here ? "Showing" : row.detail}</span>
                </button>
              </li>
            {/each}
            {#if shown.length < count}
              <li>
                <button type="button" class="more" onclick={() => whole.add(section)}>
                  All {count}
                </button>
              </li>
            {/if}
          </ul>
        {:else}
          <p class="nothing">Nothing matches.</p>
        {/each}
      </div>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
