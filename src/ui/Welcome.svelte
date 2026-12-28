<script lang="ts">
  import { commandById, type CommandId } from "../core/commands.ts";
  import { shortcuts } from "../core/keybindings.svelte.ts";
  import { copy } from "../core/copy.ts";
  import Wordmark from "./Wordmark.svelte";

  /**
   * The first screen when nothing is open (DESIGN.md §15): a simple choice, nothing
   * else. Labels and shortcuts come from the command registry.
   */
  let { run, stick = false }: { run: (id: CommandId) => void; stick?: boolean } = $props();

  // Only the commands this place has: on the stick the library is always ~/Texts.
  const actions = [
    { id: "library.openFolder" as const, label: copy.welcome.openFolder },
    { id: "file.open" as const, label: copy.welcome.open },
    { id: "file.new" as const, label: copy.welcome.create },
  ].filter((action) => commandById(action.id));
</script>

<div class="welcome">
  <h1 class="title" aria-label={copy.welcome.title}><Wordmark /></h1>
  <div class="actions">
    {#each actions as action (action.id)}
      <button type="button" onclick={() => run(action.id)}>
        <span>{action.label}</span>
        <kbd>{shortcuts.label(action.id)}</kbd>
      </button>
    {/each}
  </div>
  <button type="button" class="guide" onclick={() => run("app.guide")}>
    <span>{copy.welcome.guide}</span><kbd>{shortcuts.label("app.guide")}</kbd>
  </button>
  {#if !stick}<p class="hint">{copy.welcome.drop}</p>{/if}
</div>

<style>
  .welcome {
    box-sizing: border-box;
    height: 100%;
    display: grid;
    grid-template-columns: min(100%, 20rem);
    place-content: safe center;
    overflow: auto;
    gap: var(--space-2);
    padding: var(--space-4);
    color: var(--text-primary);
  }
  /* The wordmark, about as wide as the ﷽ above a page (DESIGN.md §7), as in About. */
  .title {
    margin: 0 var(--space-3) var(--space-4);
    font-size: 3rem;
    line-height: 1;
  }
  .actions {
    display: grid;
    gap: var(--space-1);
  }
  button {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-4);
    font: inherit;
    color: var(--text-primary);
    background: var(--surface-panel);
    border: 0;
    border-radius: 6px;
    padding: var(--space-2) var(--space-3);
    cursor: pointer;
  }
  .guide {
    background: transparent;
    color: var(--accent);
  }
  button:hover,
  button:focus-visible {
    background: var(--surface-selected);
    color: var(--text-primary);
  }
  button:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 1px;
  }
  kbd,
  .hint {
    font: inherit;
    font-size: var(--ui-detail);
    color: var(--text-secondary);
  }
  .hint {
    margin: 0;
    border-block-start: 1px solid var(--border-subtle);
    padding: var(--space-3) var(--space-3) 0;
  }
</style>
