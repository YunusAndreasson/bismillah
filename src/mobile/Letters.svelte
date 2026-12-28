<script lang="ts">
  import { leaveKeyboard } from "./keyboard.ts";
  import { LETTERS } from "./letters.ts";

  /** The letters of transliteration, over the phone's own keyboard (ADR-0031). */
  interface Props {
    put: (letter: string) => void;
  }
  let { put }: Props = $props();
</script>

<div class="letters" role="group" aria-label="Transliteration" {@attach leaveKeyboard}>
  {#each LETTERS as letter (letter)}
    <button type="button" onclick={() => put(letter)}>{letter}</button>
  {/each}
</div>
