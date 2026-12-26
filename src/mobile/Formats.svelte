<script lang="ts">
  import Icon from "./Icon.svelte";
  import type { Format, Formats } from "./marks.ts";

  /** What a line is and how its words look, over the phone's own keyboard (ADR-0033). The words are
   * the ones that a phone has for them, and so are the signs. */
  interface Props {
    formats: Formats;
    put: (format: Format) => void;
  }
  let { formats, put }: Props = $props();

  const ROW: readonly { format: Format; name: string; letter?: string }[] = [
    { format: "h1", name: "Title", letter: "Title" },
    { format: "h2", name: "Heading", letter: "Heading" },
    { format: "bold", name: "Bold", letter: "B" },
    { format: "italic", name: "Italic", letter: "I" },
    { format: "bullet", name: "List" },
    { format: "numbered", name: "Numbered list" },
    { format: "quote", name: "Quote" },
  ];
</script>

<!-- A press would take the keyboard from the page before it's a tap. -->
<div id="formats" class="formats" role="group" aria-label="Format">
  {#each ROW as { format, name, letter } (format)}
    <button
      type="button"
      class={format}
      aria-label={name}
      aria-pressed={formats[format] === true}
      disabled={formats[format] === null}
      onmousedown={(event) => event.preventDefault()}
      onclick={() => put(format)}
    >
      <span>
        {#if letter}{letter}{:else if format === "bullet" || format === "numbered" || format === "quote"}
          <Icon name={format} />
        {/if}
      </span>
    </button>
  {/each}
</div>
