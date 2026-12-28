<script lang="ts">
  import { Dialog } from "bits-ui";
  import { flushSync } from "svelte";
  import { onBack } from "./back.ts";
  import { sameFolder } from "./contents.ts";
  import NameField from "./NameField.svelte";
  import { pullAway } from "./pull.ts";
  import type { About, Act, Choice, Value } from "./rows.ts";
  import Values from "./Values.svelte";
  import Words from "./Words.svelte";

  /** What can be done with the text on the page, and how a page looks (ADR-0030), or what can be done
   * with something in the contents. It's small, and what it's about stays in sight over it. */
  interface Props {
    open: boolean;
    /** What it holds, while it's open. */
    about: About | null;
    /** Tells the finger. */
    touch: (what: "chosen" | "loose") => void;
    self: HTMLElement | null;
  }
  let { open = $bindable(), about, touch, self = $bindable() }: Props = $props();

  /** What's being given a name: a new folder for this text, or what the sheet is about. */
  let naming = $state<"folder" | "title" | null>(null);

  $effect(() => {
    if (!open) naming = null;
  });
  $effect(() => (open ? onBack(() => (open = false)) : undefined));
  $effect(() =>
    self
      ? pullAway(self, {
          loose: () => touch("loose"),
          away: () => {
            // The keyboard is on top, so it goes first.
            const { activeElement } = document;
            if (activeElement instanceof HTMLInputElement && activeElement.type === "text")
              activeElement.blur();
            else open = false;
          },
        })
      : undefined,
  );

  const places = $derived.by<Value[]>(() => {
    const folder = about?.folder;
    if (!folder || folder.all.length === 0) return [];
    return [null, ...folder.all].map((name) => ({
      label: name ?? "None",
      on: name === folder.name,
      choose: () => folder.file(name),
    }));
  });

  /** The sheet is gone before the act, or it would take the page's keyboard back. */
  function choose(act: Act): void {
    if (!act.stays) {
      open = false;
      flushSync();
    }
    act.run();
  }

  function name(what: "folder" | "title"): void {
    naming = what;
    flushSync();
  }

  function named(typed: string): void {
    const [what, name] = [naming, typed.trim()];
    // It went away with the sheet, so nothing was meant by it.
    if (what === null || !about) return;
    const { folder, rename, title } = about;
    naming = null;
    if (what === "title") open = false;
    if (name === "" || name === title) return;
    if (what === "title") rename?.(name);
    else folder?.file(sameFolder(name, folder.all));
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
      bind:ref={self}
      tabindex={-1}
      aria-describedby={undefined}
      onOpenAutoFocus={(event) => {
        // Nothing in it is chosen yet.
        event.preventDefault();
        self?.focus({ preventScroll: true });
      }}
    >
      <Dialog.Close class="grip" aria-label="Close" />
      <Dialog.Title class={about?.title && naming !== "title" ? "title" : "visually-hidden"}>
        {#if about?.written}<Words words={about.title} />
        {:else}<bdi>{about?.title || "This text"}</bdi>{/if}
      </Dialog.Title>
      {#if about && naming === "title"}
        <div class="renaming"><NameField label="Folder" name={about.title} {named} /></div>
      {:else if about}
        <div class="list">
          {#if about.acts.length > 0}
            <div class="acts">
              {#if about.rename}
                <button type="button" class="ink" onclick={() => name("title")}>Rename</button>
              {/if}
              {#each about.acts as act (act.id)}
                <button
                  type="button"
                  class={act.apart ? "apart" : "ink"}
                  onclick={() => choose(act)}
                >
                  {act.label}
                </button>
              {/each}
            </div>
          {/if}
          {#if about.note}<p class="quietly">{about.note}</p>{/if}
          {#if about.folder}
            <div class="choice">
              <span id="choice-folder">Folder</span>
              {#if naming === "folder"}
                <NameField label="New folder" {named} />
              {:else}
                <button
                  type="button"
                  class="ink"
                  aria-label="New folder"
                  onclick={() => name("folder")}
                >
                  New
                </button>
              {/if}
              {#if places.length > 0}
                <Values name="folder" labelledby="choice-folder" values={places} sideways {touch} />
              {/if}
            </div>
          {/if}
          {#if about.versions}{@render row(about.versions)}{/if}
          {#if about.look.length > 0}<hr />{/if}
          {#each about.look as choice (choice.id)}{@render row(choice)}{/each}
        </div>
      {/if}
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
