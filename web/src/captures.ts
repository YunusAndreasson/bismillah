// The same VM captures power the tour and the links beside the photographs.
// Centre is the horizontal point of interest when the full image is wider than the phone.
import type { ImageMetadata } from "astro";
import arabic from "./assets/screens/arabic-light.png";
import files from "./assets/screens/files-light.png";
import page from "./assets/screens/page-light.png";
import suggestion from "./assets/screens/suggestion-light.png";
import zuhd from "./assets/screens/zuhd-light.png";
import { copy } from "./copy";

type Example = keyof typeof copy.tour.states;

export const screens = {
  writing: { image: page, centre: 0.42 },
  zuhd: { image: zuhd, centre: 0.5 },
  arabic: { image: arabic, centre: 0.625 },
  suggestions: { image: suggestion, centre: 0.69 },
  files: { image: files, centre: 0.18 },
} satisfies Record<Example, { image: ImageMetadata; centre: number }>;

export const captures = (Object.keys(screens) as Example[]).map((id) => ({
  id,
  ...screens[id],
  ...copy.tour.states[id],
}));
