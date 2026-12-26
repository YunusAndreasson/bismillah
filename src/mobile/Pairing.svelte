<script lang="ts">
  import { Dialog } from "bits-ui";
  import { onBack } from "./back.ts";
  import type { PairingKey } from "./bridge.ts";
  import { pullAway } from "./pull.ts";

  /** The key to type into the stick, while it's on the screen (ADR-0023). */
  let { shown = $bindable() }: { shown: PairingKey | null } = $props();

  let sheet = $state<HTMLElement | null>(null);
  const close = (): void => void (shown = null);
  $effect(() => (shown ? onBack(close) : undefined));
  $effect(() => (sheet ? pullAway(sheet, close) : undefined));
</script>

<Dialog.Root
  open={shown !== null}
  onOpenChange={(open) => {
    if (!open) close();
  }}
>
  <Dialog.Portal>
    <Dialog.Overlay class="sheet-scrim" />
    <Dialog.Content class="sheet pairing" bind:ref={sheet} aria-describedby="pairing-how">
      <div class="list">
        <Dialog.Title class="title">Pair with a stick</Dialog.Title>
        {#if shown}
          <p id="pairing-how">
            On the stick, choose Pair with phone and type this key. You only do it once.
          </p>
          <p class="key" dir="ltr">{shown.key}</p>
          <p>
            The stick then shows these four words. If they match, only this phone can read what it
            prints.
          </p>
          <p class="words-to-match" dir="ltr">{shown.words}</p>
        {/if}
      </div>
      <div class="bar"><Dialog.Close>Close</Dialog.Close></div>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
