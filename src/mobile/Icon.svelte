<script lang="ts">
  import { DROPS } from "../ui/wordmark.ts";

  /** The signs that a phone already has everywhere: the way back, the pen, what empties a field and
   * what more there is. The last is drawn with the drops of the app's own name (ADR-0030). A button
   * says in words what its sign is, so the drawing is hidden from assistive technology. */
  let { name }: { name: "back" | "pen" | "clear" | "more" } = $props();
</script>

{#if name === "more"}
  <svg aria-hidden="true" class="icon drops" viewBox={DROPS.viewBox}><path d={DROPS.d} /></svg>
{:else}
  <svg aria-hidden="true" class="icon" viewBox="0 0 24 24">
    {#if name === "back"}
      <path d="M14.5 5 7.5 12l7 7" />
    {:else if name === "clear"}
      <path d="m7.5 7.5 9 9m0-9-9 9" />
    {:else}
      <path
        d="M12.5 4.5H7A2.5 2.5 0 0 0 4.5 7v10A2.5 2.5 0 0 0 7 19.5h10a2.5 2.5 0 0 0 2.5-2.5v-5.5"
      />
      <path d="m18.6 3.2 2.2 2.2-9 9-3 .8.8-3z" />
    {/if}
  </svg>
{/if}
