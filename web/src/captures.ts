// The app's real screens (scripts/screens.sh), each with its recording (scripts/media.sh
// demos). A phone gets the same screen from a narrow window, where the text is readable.
import type { ImageMetadata } from "astro";
import arabic from "./assets/screens/arabic.png";
import essays from "./assets/screens/essays.png";
import files from "./assets/screens/files.png";
import narrowArabic from "./assets/screens/narrow-arabic.png";
import narrowEssays from "./assets/screens/narrow-essays.png";
import narrowFiles from "./assets/screens/narrow-files.png";
import narrowSuggestions from "./assets/screens/narrow-suggestions.png";
import narrowWriting from "./assets/screens/narrow-writing.png";
import narrowZuhd from "./assets/screens/narrow-zuhd.png";
import suggestions from "./assets/screens/suggestions.png";
import writing from "./assets/screens/writing.png";
import zuhd from "./assets/screens/zuhd.png";
import { copy } from "./copy";

type Example = keyof typeof copy.tour.states;

const screens = {
  writing: { image: writing, narrow: narrowWriting },
  zuhd: { image: zuhd, narrow: narrowZuhd },
  arabic: { image: arabic, narrow: narrowArabic },
  essays: { image: essays, narrow: narrowEssays },
  suggestions: { image: suggestions, narrow: narrowSuggestions },
  files: { image: files, narrow: narrowFiles },
} satisfies Record<Example, { image: ImageMetadata; narrow: ImageMetadata }>;

/** In the order the tour names them. */
export const captures = (Object.keys(copy.tour.states) as Example[]).map((id) => ({
  id,
  ...screens[id],
  ...copy.tour.states[id],
}));
