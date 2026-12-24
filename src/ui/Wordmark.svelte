<script lang="ts">
  import { WORDMARK } from "./wordmark.ts";

  /**
   * The name with its three ink dots, e·mo·tion·al: how the word is said (DESIGN.md §7).
   * It is drawn, not set, because no bundled font has this face; it takes its size from
   * the text around it and stands on the same line. The heading carries the name for
   * assistive technology, so the drawing is hidden.
   */
  const em = (length: number) => `${String(length)}em`;
</script>

<svg
  aria-hidden="true"
  viewBox={WORDMARK.viewBox}
  width={em(WORDMARK.width)}
  height={em(WORDMARK.height)}
  style:vertical-align={em(-WORDMARK.depth)}
>
  <path d={WORDMARK.letters} />
  <path class="dots" d={WORDMARK.dots.join("")} />
</svg>

<style>
  svg {
    fill: currentColor;
  }
  .dots {
    fill: var(--accent);
  }
</style>
