<script lang="ts">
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
    /** Tells the finger. */
    touch: (what: "chosen") => void;
  }
  let { name, label, labelledby, values, sideways = false, touch }: Props = $props();

  const inSight = (word: HTMLElement): void =>
    void word.scrollIntoView({ inline: "nearest", block: "nearest" });
</script>

<div
  class={["values", { sideways }]}
  role="radiogroup"
  aria-label={label}
  aria-labelledby={labelledby}
>
  <!-- By their place, because two versions can have come in the same minute. -->
  {#each values as { label: word, on, choose }, at (at)}
    <label {@attach sideways && on && inSight}>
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
