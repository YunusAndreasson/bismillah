// The app's real screens (scripts/screens.sh), each with its recording (scripts/media.sh
// demos). A phone gets the same screen from a narrow window, where the text is readable.
import type { ImageMetadata } from "astro";
import { copy } from "./copy";

const files = import.meta.glob<ImageMetadata>("./assets/screens/*.png", {
  eager: true,
  import: "default",
});
const screen = (name: string) => {
  const image = files[`./assets/screens/${name}.png`];
  if (!image) throw new Error(`captures.ts: there is no screen called ${name}`);
  return image;
};

/** Where the first of them begins, for whoever has just seen her write its first line (Sheet.astro). */
export const begins = screen("writing-first");

/** In the order the tour names them. */
export const captures = Object.entries(copy.tour.states).map(([id, state]) => ({
  id,
  image: screen(id),
  narrow: screen(`narrow-${id}`),
  ...state,
}));
