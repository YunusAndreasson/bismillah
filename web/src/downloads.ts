// The app's packages. A writer can have one when it is in this list, and until then the page says
// that there is none (Opening.astro, Download.astro). For example:
// { text: "Download for Mac", href: "/app/1.0.0/emotional.dmg" }
// The stick has its own switch (stick.ts).
export const downloads: readonly { text: string; href: string }[] = [];
export const published = downloads.length > 0;
