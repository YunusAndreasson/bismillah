<script lang="ts">
  import { Dialog } from "bits-ui";
  import { onBack } from "./back.ts";
  import type { PairingKey } from "./bridge.ts";
  import { pullAway } from "./pull.ts";

  /** The key to type into the stick, while it's on the screen (ADR-0023). */
  interface Props {
    shown: PairingKey | null;
    touch: (what: "loose") => void;
  }
  let { shown = $bindable(), touch }: Props = $props();

  let sheet = $state<HTMLElement | null>(null);
  const close = (): void => void (shown = null);
  $effect(() => (shown ? onBack(close) : undefined));
  $effect(() =>
    sheet ? pullAway(sheet, { loose: () => touch("loose"), away: close }) : undefined,
  );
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
      <Dialog.Close class="grip" aria-label="Close" />
      <div class="list">
        <Dialog.Title class="title">Pair with the ink stick</Dialog.Title>
        {#if shown}
          <p id="pairing-how">On the stick, choose Pair with phone and type this key.</p>
          <p class="key" dir="ltr">{shown.key}</p>
          <p>If it then shows these four words, only this phone can read what it prints.</p>
          <p class="words-to-match" dir="ltr">{shown.words}</p>
        {/if}
      </div>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
