<script lang="ts">
  import { copy } from "../core/copy.ts";
  import { INK_DOTS } from "./inkDots.ts";

  /**
   * The name with its three ink dots, e·mo·tion·al: how the word is said (DESIGN.md §7).
   * The heading around it carries the name for assistive technology, so the parts are hidden.
   */
  const parts = copy.wordmark;
</script>

<span class="wordmark" aria-hidden="true"
  >{#each parts as part, i (i)}{part}{#if INK_DOTS[i]}<svg
        viewBox="0 0 100 100"
        width={`${String(INK_DOTS[i].size)}em`}
        height={`${String(INK_DOTS[i].size)}em`}><path d={INK_DOTS[i].d} /></svg
      >{/if}{/each}</span
>

<style>
  /* The typewriter face wherever it stands, as on the site and in the film. */
  .wordmark {
    font-family: "Bismillah Duo", ui-monospace, monospace;
    white-space: nowrap;
    letter-spacing: -0.06em;
  }
  /* A dot sits at half the height of the small letters, wherever its size puts its foot. */
  svg {
    display: inline-block;
    margin-inline: 0.085em 0.045em;
    vertical-align: middle;
    fill: var(--accent);
  }
</style>
