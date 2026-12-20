// The same VM captures power the tour and the links beside the photographs.
// Centre is the horizontal point of interest when the full image is wider than the phone.
import type { ImageMetadata } from "astro";
import arabicDark from "./assets/screens/arabic-dark.png";
import arabic from "./assets/screens/arabic-light.png";
import filesDark from "./assets/screens/files-dark.png";
import files from "./assets/screens/files-light.png";
import pageDark from "./assets/screens/page-dark.png";
import page from "./assets/screens/page-light.png";
import suggestionDark from "./assets/screens/suggestion-dark.png";
import suggestion from "./assets/screens/suggestion-light.png";
import zuhdDark from "./assets/screens/zuhd-dark.png";
import zuhd from "./assets/screens/zuhd-light.png";
import { copy } from "./copy";

type Example = keyof typeof copy.tour.states;

export const screens = {
  writing: { image: page, dark: pageDark, centre: 0.42 },
  zuhd: { image: zuhd, dark: zuhdDark, centre: 0.5 },
  arabic: { image: arabic, dark: arabicDark, centre: 0.625 },
  suggestions: { image: suggestion, dark: suggestionDark, centre: 0.69 },
  files: { image: files, dark: filesDark, centre: 0.18 },
} satisfies Record<Example, { image: ImageMetadata; dark: ImageMetadata; centre: number }>;

export const captures = (Object.keys(screens) as Example[]).map((id) => ({
  id,
  ...screens[id],
  ...copy.tour.states[id],
}));
