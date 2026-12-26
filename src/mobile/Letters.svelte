<script lang="ts">
  import { LETTERS } from "./letters.ts";

  /** The letters of transliteration, over the phone's own keyboard (ADR-0031). */
  interface Props {
    put: (letter: string) => void;
  }
  let { put }: Props = $props();
</script>

<!-- A press would take the keyboard from the page before it's a tap. -->
<div class="letters" role="group" aria-label="Transliteration">
  {#each LETTERS as letter (letter)}
    <button
      type="button"
      onmousedown={(event) => event.preventDefault()}
      onclick={() => put(letter)}>{letter}</button
    >
  {/each}
</div>
