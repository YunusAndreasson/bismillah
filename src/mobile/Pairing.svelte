<script lang="ts">
  import { Dialog } from "bits-ui";
  import type { PairingKey } from "./bridge.ts";

  /** The key to type into the stick, while it's on the screen (ADR-0023). */
  let { shown = $bindable() }: { shown: PairingKey | null } = $props();
</script>

<Dialog.Root
  open={shown !== null}
  onOpenChange={(open) => {
    if (!open) shown = null;
  }}
>
  <Dialog.Portal>
    <Dialog.Overlay class="sheet-scrim" />
    <Dialog.Content class="sheet pairing" aria-describedby="pairing-how">
      <div class="field">
        <Dialog.Title class="pairing-title">Pair with a stick</Dialog.Title>
        <Dialog.Close class="close">Close</Dialog.Close>
      </div>
      {#if shown}
        <p id="pairing-how">
          On the stick, choose Pair with phone and type this key. You only do it once.
        </p>
        <p class="key" dir="ltr">{shown.key}</p>
        <p>
          The stick then shows these four words. If they match, only this phone can read what it
          prints.
        </p>
        <p class="words" dir="ltr">{shown.words}</p>
      {/if}
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
