// The app's real screens (scripts/screens.sh), each with its recording (scripts/media.sh
// demos). A phone gets the same screen from a narrow window, where the text is readable.

import { getImage } from "astro:assets";
import type { ImageMetadata } from "astro";
import { copy } from "./copy";

const files = import.meta.glob<ImageMetadata>("./assets/screens/*.png", {
  eager: true,
  import: "default",
});
export const screen = async (name: string) => {
  const capture = files[`./assets/screens/${name}.png`];
  if (!capture) throw new Error(`captures.ts: there is no screen called ${name}`);
  const { src } = await getImage({ src: capture, format: "webp" });
  return { src, width: capture.width, height: capture.height };
};

/** Where the first of them begins, for whoever has just seen her write its first line (Sheet.astro). */
export const begins = await screen("writing-first");

/** In the order the tour names them. */
export const captures = await Promise.all(
  Object.entries(copy.tour.states).map(async ([id, state]) => ({
    id,
    image: await screen(id),
    narrow: await screen(`narrow-${id}`),
    ...state,
  })),
);
