<script lang="ts">
  import { DROPS } from "../ui/wordmark.ts";

  /** The signs that a phone already has everywhere: the way back, the pen, what empties a field, a
   * list or a quotation, and what more there is. The last is drawn with the drops of the app's own
   * name (ADR-0030). A button says in words what its sign is, so the drawing is hidden from assistive
   * technology. */
  interface Props {
    name: "back" | "pen" | "clear" | "more" | "bullet" | "numbered" | "quote";
  }
  let { name }: Props = $props();
</script>

{#if name === "more"}
  <svg aria-hidden="true" class="icon drops" viewBox={DROPS.viewBox}><path d={DROPS.d} /></svg>
{:else}
  <svg aria-hidden="true" class="icon" viewBox="0 0 24 24">
    {#if name === "back"}
      <path d="M14.5 5 7.5 12l7 7" />
    {:else if name === "clear"}
      <path d="m7.5 7.5 9 9m0-9-9 9" />
    {:else if name === "bullet"}
      <path d="M9.5 6.5H20m-10.5 5.5H20m-10.5 5.5H20M4.8 6.5h.01m-.01 5.5h.01m-.01 5.5h.01" />
    {:else if name === "numbered"}
      <path d="M9.5 6.5H20m-10.5 5.5H20m-10.5 5.5H20" />
      <path
        class="thin"
        d="m3.9 5.2 1.3-.7v4.2m-1.5 6.9c.4-1.1 2.3-.9 2.2.3 0 .9-1.5 1.7-2.2 2.8h2.4"
      />
    {:else if name === "quote"}
      <path d="M9.5 6.5H20m-10.5 5.5H20m-10.5 5.5h7M5 5.5v13" />
    {:else}
      <path
        d="M12.5 4.5H7A2.5 2.5 0 0 0 4.5 7v10A2.5 2.5 0 0 0 7 19.5h10a2.5 2.5 0 0 0 2.5-2.5v-5.5"
      />
      <path d="m18.6 3.2 2.2 2.2-9 9-3 .8.8-3z" />
    {/if}
  </svg>
{/if}
