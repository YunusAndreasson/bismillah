<script lang="ts">
  import { arabicRuns } from "../editor/scriptRuns.ts";

  /** What a text goes by, set as on the page. That's its writer's, and so it's in parts: Arabic has a
   * font and a size of its own. */
  let { words }: { words: string } = $props();

  const parts = $derived.by(() => {
    const parts: { words: string; lang?: "ar" }[] = [];
    let at = 0;
    for (const { from, to } of arabicRuns(words)) {
      if (from > at) parts.push({ words: words.slice(at, from) });
      parts.push({ words: words.slice(from, to), lang: "ar" });
      at = to;
    }
    if (at < words.length) parts.push({ words: words.slice(at) });
    return parts;
  });
</script>

<span class="words" dir="auto"
  >{#each parts as { words, lang }, at (at)}<span {lang}>{words}</span>{/each}</span
>
