import type { APIRoute } from "astro";
import { copy } from "../copy";

export const GET: APIRoute = ({ site }) => {
  if (!site) throw new Error("Set the site URL in the Astro configuration.");
  const text = `# ${copy.name}

> ${copy.description}

## ${copy.guide.overview}

- [${copy.name}](${site.href}): ${copy.guide.intro}
- [${copy.header.app}](${site.href}#app): ${copy.guide.features}
- [${copy.header.privacy}](${site.href}#privacy): ${copy.guide.privacy}
- [${copy.header.download}](${site.href}#download): ${copy.guide.download}
- [${copy.guide.faq}](${site.href}#questions): ${copy.guide.help}

## Optional

- [Sitemap](${site.href}sitemap.xml)
`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
