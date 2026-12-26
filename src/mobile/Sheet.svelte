<script lang="ts">
  import { Dialog } from "bits-ui";
  import { flushSync } from "svelte";
  import { onBack } from "./back.ts";
  import { sameFolder } from "./contents.ts";
  import { pullAway } from "./pull.ts";
  import type { About, Act, Choice, Value } from "./rows.ts";
  import Values from "./Values.svelte";

  /** What can be done with the text on the page, and how a page looks (ADR-0030). It's small, and
   * the page stays in sight over it, because all of this changes the page. */
  interface Props {
    open: boolean;
    /** What it holds, while it's open. */
    about: About | null;
    /** Where the writer's own text is kept. */
    folder: string | null;
    folders: readonly string[];
    file: ((folder: string | null) => void) | null;
    /** Tells the finger. */
    touch: (what: "chosen" | "loose") => void;
  }
  let { open = $bindable(), about, folder, folders, file, touch }: Props = $props();

  let sheet = $state<HTMLElement | null>(null);
  let field = $state<HTMLInputElement>();
  let naming = $state(false);

  $effect(() => {
    if (!open) naming = false;
  });
  $effect(() => (open ? onBack(() => (open = false)) : undefined));
  $effect(() =>
    sheet
      ? pullAway(sheet, {
          loose: () => touch("loose"),
          away: () => {
            // The keyboard is on top, so it goes first.
            if (document.activeElement === field) field?.blur();
            else open = false;
          },
        })
      : undefined,
  );

  const places = $derived<Value[]>(
    [null, ...folders].map((name) => ({
      label: name ?? "None",
      on: name === folder,
      choose: () => file?.(name),
    })),
  );

  /** The sheet is gone before the act, or it would take the page's keyboard back. */
  function choose(act: Act): void {
    if (!act.stays) {
      open = false;
      flushSync();
    }
    act.run();
  }

  /** iOS brings its keyboard up only within the tap that asked for it. */
  function name(): void {
    naming = true;
    flushSync();
    field?.focus();
  }

  function named(typed: string): void {
    // It went away with the sheet, so nothing was meant by it.
    if (!naming) return;
    naming = false;
    if (typed.trim()) file?.(sameFolder(typed, folders));
  }
</script>

{#snippet row({ id, label, values }: Choice)}
  <div class="choice">
    <span id="choice-{id}">{label}</span>
    <Values name={id} labelledby="choice-{id}" {values} {touch} />
  </div>
{/snippet}

<Dialog.Root bind:open>
  <Dialog.Portal>
    <Dialog.Overlay class="sheet-scrim" />
    <Dialog.Content
      class="sheet"
      bind:ref={sheet}
      tabindex={-1}
      aria-describedby={undefined}
      onOpenAutoFocus={(event) => {
        // Nothing in it is chosen yet.
        event.preventDefault();
        sheet?.focus({ preventScroll: true });
      }}
    >
      <Dialog.Close class="grip" aria-label="Close" />
      <Dialog.Title class="visually-hidden">This text</Dialog.Title>
      {#if about}
        <div class="list">
          {#if about.acts.length > 0}
            <div class="acts">
              {#each about.acts as act (act.id)}
                <button
                  type="button"
                  class={act.apart ? "apart" : "ink"}
                  onclick={() => choose(act)}>{act.label}</button
                >
              {/each}
            </div>
          {/if}
          {#if about.note}<p class="quietly">{about.note}</p>{/if}
          {#if file}
            <div class="choice">
              <span id="choice-folder">Folder</span>
              {#if naming}
                <input
                  type="text"
                  enterkeyhint="done"
                  autocapitalize="sentences"
                  autocorrect="off"
                  autocomplete="off"
                  maxlength="80"
                  dir="auto"
                  placeholder="Name"
                  aria-label="New folder"
                  bind:this={field}
                  onkeydown={(event) => {
                    if (event.key === "Enter") field?.blur();
                  }}
                  onblur={({ currentTarget }) => named(currentTarget.value)}
                />
              {:else}
                <button type="button" class="ink" aria-label="New folder" onclick={name}>New</button
                >
              {/if}
              {#if folders.length > 0}
                <Values name="folder" labelledby="choice-folder" values={places} sideways {touch} />
              {/if}
            </div>
          {/if}
          {#if about.versions}{@render row(about.versions)}{/if}
          <hr />
          {#each about.look as choice (choice.id)}{@render row(choice)}{/each}
        </div>
      {/if}
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
