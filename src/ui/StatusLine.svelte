<script lang="ts">
  import { DropdownMenu } from "bits-ui";
  import { ariaShortcut } from "../core/commands.ts";
  import { copy } from "../core/copy.ts";
  import { GUIDE_NAME } from "../core/guide.ts";
  import type { Battery } from "../core/ipc.ts";
  import type { SaveState } from "../core/session.svelte.ts";
  import { readingMinutes } from "../editor/wordCount.ts";
  import { shortcuts } from "../core/keybindings.svelte.ts";
  import type { Scope } from "../core/panels.ts";

  /**
   * The status line (DESIGN.md §12): Search and its scopes at the start, file name ·
   * save state · reading time at the end, both in faint text so they stay out of
   * the writing's way. Quiet parts may fade while the writer types; a failure, anything
   * with focus and the transliteration indicator never do. Routine saves are not
   * announced to screen readers; failures are, by their notice.
   */
  interface Props {
    name: string | null;
    state: SaveState | null;
    words: number;
    transliteration: boolean;
    /** A passing message ("No spelling or grammar issues."). */
    note: string | null;
    faded: boolean;
    /** Search's scope while it is open. */
    panel: Scope | null;
    /** Opens Search in the chosen scope. */
    openSearch: (scope: Scope) => void;
    /** The bismillah stick's clock ("15:04") and battery, at the very end; null on the
     * desktop, and without a battery. */
    clock?: string | null;
    battery?: Battery | null;
  }
  let {
    name,
    state: saveState,
    words,
    transliteration,
    note,
    faded,
    panel,
    openSearch,
    clock = null,
    battery = null,
  }: Props = $props();

  const failed = $derived(saveState?.kind === "failed");
  const saveText = $derived.by(() => {
    switch (saveState?.kind) {
      case undefined:
        return "";
      case "saved":
        return copy.status.saved;
      case "saving":
        return copy.status.saving;
      case "failed":
        return copy.status.notSaved(saveState.error);
      case "sample":
        return name === GUIDE_NAME ? copy.status.guide : copy.status.sample;
      case "read_only":
        return copy.status.readOnly;
    }
  });
  const minutes = $derived(readingMinutes(words));
  // The name is isolated without its ending, so an Arabic name reads "سلام.md" in the
  // interface's direction rather than "md.سلام".
  const match = $derived(name === null ? null : /\.(md|markdown)$/i.exec(name));
  const stem = $derived(name === null || !match ? (name ?? "") : name.slice(0, match.index));
  const ending = $derived(match?.[0] ?? "");
  const entries = [
    { scope: "all", id: "app.findAnything", label: copy.panels.names.all },
    { scope: "files", id: "file.quickOpen", label: copy.panels.scopes.files },
    { scope: "commands", id: "app.commandPalette", label: copy.panels.scopes.commands },
    { scope: "settings", id: "app.settings", label: copy.panels.scopes.settings },
  ] as const;
  let width = $state(0);
  let moreOpen = $state(false);
  let pending: Scope | null = null;
  const available = $derived(width - (clock ? 144 : 0) - (transliteration ? 120 : 0));
  const visible = $derived(failed || available < 590 ? 1 : available < 730 ? 2 : 4);
  function openMore(event: Event) {
    const scope = pending;
    if (!scope) return;
    pending = null;
    event.preventDefault();
    document.querySelector<HTMLElement>(".status .panel-toggle")?.focus();
    openSearch(scope);
  }
</script>

<footer bind:clientWidth={width} class="status" aria-label={copy.status.region}>
  <div class={["quiet start", { faded: faded && !failed && !moreOpen }]}>
    {#each entries.slice(0, visible) as entry (entry.scope)}
      {const key = $derived(shortcuts.label(entry.id))}
      <button
        type="button"
        class="panel-toggle"
        aria-label={entry.label}
        aria-haspopup="dialog"
        aria-expanded={panel === entry.scope}
        aria-keyshortcuts={ariaShortcut(key).replaceAll("Ctrl+", "Control+") || undefined}
        onclick={() => openSearch(entry.scope)}
      >
        {entry.label}{#if key}<span class="key" aria-hidden="true">{key}</span>{/if}
      </button>
    {/each}
    {#if visible < entries.length}
      <DropdownMenu.Root bind:open={moreOpen}>
        <DropdownMenu.Trigger class="panel-toggle">{copy.panels.more}</DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            class="menu"
            side="top"
            align="start"
            sideOffset={4}
            onCloseAutoFocus={openMore}
          >
            {#each entries.slice(visible) as entry (entry.scope)}
              <DropdownMenu.Item
                class="menu-item"
                onSelect={() => {
                  pending = entry.scope;
                }}
              >
                {entry.label}<kbd>{shortcuts.label(entry.id)}</kbd>
              </DropdownMenu.Item>
            {/each}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    {/if}
  </div>
  {#if name !== null && saveState !== null}
    <div class={["quiet info", { faded: faded && !failed }]}>
      <span class="name" title={name}><bdi>{stem}</bdi>{ending}</span>
      <span class="sep" aria-hidden="true">·</span>
      <span
        class={[
          "save",
          { routine: saveState.kind === "saved" || saveState.kind === "saving", error: failed },
        ]}
      >
        {saveText}
      </span>
      {#if minutes > 0}
        <span class="sep count-sep" aria-hidden="true">·</span>
        <span class="count">{copy.status.minutes(minutes)}</span>
      {/if}
    </div>
  {/if}
  <!-- Always present, so a screen reader announces each new message. Drawn before the
       file's details, so they never shift when a message comes and goes. -->
  <span class="note" role="status">{note ?? ""}</span>
  {#if transliteration}
    <span class="mode" role="status">{copy.status.transliteration}</span>
  {/if}
  {#if clock !== null}
    <div class={["quiet stick", { faded }]}>
      {#if battery}
        <span class="battery" title={copy.stick.batteryTitle(battery.percent, battery.charging)}>
          {copy.stick.battery(battery.percent, battery.charging)}
        </span>
        <span class="sep" aria-hidden="true">·</span>
      {/if}
      <time class="clock">{clock}</time>
    </div>
  {/if}
</footer>

<style>
  .status {
    display: flex;
    align-items: baseline;
    gap: var(--space-4);
    padding: var(--space-2) var(--space-4);
    color: var(--text-faint);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .quiet {
    display: flex;
    gap: var(--space-2);
    min-width: 0;
    transition: opacity var(--motion-slow) ease-out;
  }
  .quiet.faded:not(:focus-within, :hover) {
    opacity: 0;
  }
  .start {
    flex-shrink: 0;
  }
  .info {
    order: 2;
    align-items: baseline;
  }
  .save.routine {
    /* Durable save acknowledgement must not move the filename on every edit. */
    inline-size: 9ch;
    flex-shrink: 0;
  }
  .count {
    /* The room kept for another digit falls at the window's edge, not after the dot. */
    min-inline-size: 11ch;
    flex-shrink: 0;
  }
  /* Shortcut hints float above their buttons without moving the writing surface. */
  .start :global(.panel-toggle) {
    position: relative;
    font: inherit;
    color: var(--text-faint);
    background: none;
    border: none;
    border-radius: 4px;
    margin-inline-start: calc(-1 * var(--space-2));
    padding: 0 var(--space-2);
    cursor: pointer;
  }
  .panel-toggle .key {
    display: none;
    position: absolute;
    inset-block-end: 100%;
    inset-inline-start: 0;
    padding: var(--space-1) var(--space-2);
    font-size: var(--ui-caption);
    color: var(--text-primary);
    background: var(--surface-panel);
    border: 1px solid var(--border-subtle);
    border-radius: 4px;
    z-index: var(--layer-popover);
  }
  .panel-toggle:is(:hover, :focus-visible) .key {
    display: block;
  }
  @media (max-width: 760px) {
    .count,
    .count-sep {
      display: none;
    }
    .status {
      gap: var(--space-2);
    }
  }
  /* Bring the whole group into reading contrast as the writer explores it.
     Neither keyboard navigation nor pointing changes the line's geometry. */
  .start:where(:hover, :focus-within) :global(.panel-toggle),
  .info:hover {
    color: var(--text-secondary);
  }
  .start :global(.panel-toggle:hover) {
    color: var(--text-primary);
    background: var(--surface-panel);
  }
  .start :global(.panel-toggle:focus-visible) {
    color: var(--text-primary);
    outline: 2px solid var(--focus-ring);
    outline-offset: 1px;
  }
  .name {
    min-inline-size: 0;
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .error {
    overflow-wrap: anywhere;
    white-space: normal;
    color: var(--status-error);
  }
  /* The message takes the space between, flush against the file's details. */
  .note {
    order: 1;
    flex: 1 1 0;
    min-width: 0;
    text-align: end;
    color: var(--text-primary);
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .mode {
    order: 3;
    color: var(--accent);
  }
  .stick {
    order: 4;
    flex-shrink: 0;
  }
</style>
