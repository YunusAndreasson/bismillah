// What every current browser has and TypeScript's own DOM types don't yet.
interface Element {
  /** Has a screen reader say it, without an element made for it to watch. */
  ariaNotify(announcement: string): void;
}
