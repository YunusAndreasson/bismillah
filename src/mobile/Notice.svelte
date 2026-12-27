<script lang="ts">
  import { leaveKeyboard } from "./keyboard.ts";
  import type { Line } from "./phone.svelte.ts";

  /** What the app has to say (ADR-0030). Mostly that's nothing, because a text that is saved goes
   * without saying, and then there's nothing here. */
  interface Props {
    line: Line;
    /** The foot of the screen has something on it, so it stands above that. */
    lifted: boolean;
  }
  let { line, lifted }: Props = $props();

  const says = $derived(line.text !== "");
</script>

<div class={["notice", { says, lifted }]} data-tone={line.tone} {@attach leaveKeyboard}>
  <!-- Always there, or a screen reader wouldn't hear the first thing in it. -->
  <p id="status" role="status">
    {line.text}{#if line.name}<bdi>{line.name}</bdi>{/if}
  </p>
  {#if says && line.act}
    <button type="button" class="ink" onclick={line.act.run}>{line.act.label}</button>
  {/if}
</div>
