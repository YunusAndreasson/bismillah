// The published stick's version, read at build time from public/stick/current ("none" until
// an image is published). The stick's section and the steps after the story say whether it can
// be had.
import { readFile } from "node:fs/promises";

const version = (await readFile("public/stick/current", "utf8")).trim();
export const available = version !== "none" && /^[a-zA-Z0-9-][a-zA-Z0-9.-]*$/.test(version);
