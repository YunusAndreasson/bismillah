<script lang="ts">
  import type { Snippet } from "svelte";
  import { hold } from "./hold.ts";
  import type { Value } from "./rows.ts";

  /** One of these, all of them as words in a line. Where there may be any number of them the line
   * runs on sideways, and begins with the chosen one in sight. */
  interface Props {
    name: string;
    /** What it is that has these values, or the ID of the word beside them that says it. */
    label?: string;
    labelledby?: string;
    values: readonly Value[];
    sideways?: boolean;
    /** What stands at the end of a line that runs on. */
    children?: Snippet;
    /** Tells the finger. */
    touch: (what: "chosen") => void;
  }
  let { name, label, labelledby, values, sideways = false, children, touch }: Props = $props();

  const inSight = (word: HTMLElement): void =>
    void word.scrollIntoView({ inline: "nearest", block: "nearest" });

  const held = (more: () => void) => (word: HTMLElement) =>
    hold(word, () => {
      more();
      return true;
    });
</script>

{#snippet group()}
  <div class="values" role="radiogroup" aria-label={label} aria-labelledby={labelledby}>
    <!-- By their place, because two versions can have come in the same minute. -->
    {#each values as { label: word, on, choose, more, held: shown }, at (at)}
      <label
        class={{ held: shown }}
        {@attach sideways && on && inSight}
        {@attach more && held(more)}
      >
        <input
          type="radio"
          class="visually-hidden"
          {name}
          checked={on}
          onchange={() => {
            touch("chosen");
            choose();
          }}
        />
        <bdi>{word}</bdi>
      </label>
    {/each}
  </div>
{/snippet}

{#if sideways}
  <div class="sideways">
    {#if values.length > 0}{@render group()}{/if}
    {@render children?.()}
  </div>
{:else}
  {@render group()}
{/if}
