<script lang="ts">
  /** A folder's name, typed where it will stand. iOS brings its keyboard up only within the tap that
   * asked for it, so this has to be on the page before that tap is over (`flushSync`). */
  interface Props {
    label: string;
    /** What it's called so far. */
    name?: string;
    /** The return key was pressed, or something else was tapped. */
    named: (typed: string) => void;
  }
  let { label, name = "", named }: Props = $props();

  function begin(field: HTMLInputElement): void {
    field.focus({ preventScroll: true });
    field.setSelectionRange(name.length, name.length);
    field.scrollIntoView({ inline: "nearest", block: "nearest" });
  }
</script>

<input
  type="text"
  enterkeyhint="done"
  autocapitalize="sentences"
  autocorrect="off"
  autocomplete="off"
  maxlength="80"
  dir="auto"
  placeholder="Name"
  aria-label={label}
  value={name}
  {@attach begin}
  onkeydown={({ key, currentTarget }) => {
    if (key === "Enter") currentTarget.blur();
  }}
  onblur={({ currentTarget }) => named(currentTarget.value)}
/>
