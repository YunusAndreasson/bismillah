---
name: see-site
description: Build the website of emotional and look at it as a visitor would, served by workerd with the production headers and 404, and screenshotted headless in Chromium and Firefox at phone and desktop widths. Use after any change to pages, styles, images, fonts or headers, when asked to "look at", "screenshot" or "check" the site, and before calling site work done.
---

# See the site

`astro dev` skips what Cloudflare does: `_headers`, the 404 status and flat-file
URLs. Look at the built site served by workerd instead, the way production serves it.
Work from `web/`. Screenshots go in the session's scratchpad, never the repo.

## 1. Build and serve

```bash
pnpm verify    # or `pnpm build` when only looking
WRANGLER_SEND_METRICS=false pnpm exec wrangler dev --experimental-new-config --assets ./dist --port 8787 --ip 127.0.0.1   # in the background
```

Wait until `curl -s -o /dev/null http://127.0.0.1:8787/` succeeds. Then check the
responses before the pictures:

```bash
scripts/smoke-test.sh http://127.0.0.1:8787    # the site serves; an unknown path is a 404
curl -sI http://127.0.0.1:8787/                # the headers from public/_headers
```

## 2. Screenshot in both engines

Check both engines every time: Gecko refuses things in the headers and the styles that
Chromium lets through. Each command captures the viewport at `--window-size`.

```bash
S=<scratchpad>
chromium --headless=new --hide-scrollbars \
  --window-size=390,844 --screenshot="$S/chromium-390.png" http://127.0.0.1:8787/<path>
# Playwright's Firefox, with a throwaway profile. Its errors about juggler mean nothing.
firefox=$(ls -d ~/.cache/ms-playwright/firefox-*/firefox/firefox | tail -n 1)
mkdir -p "$S/firefox-profile"
"$firefox" --headless --no-remote --profile "$S/firefox-profile" \
  --window-size=390,844 --screenshot "$S/firefox-390.png" http://127.0.0.1:8787/<path>
```

Take 390×844 (phone) and 1440×900 (desktop) for every change. Add 1920 and 2560 wide
when the layout changes. These show the top of the page. For what is further down, scroll
with `playwright-core` (any project that has it), wait two seconds for the pictures, and
take the window as a visitor passes it: a picture of the whole page at once shows the
photographs that follow the scroll in the wrong state.

Read every PNG and look at it against GUIDELINES.md: ink and night, the
palette's places, one thought per line, nothing that shouts. Say what you saw, including what
is wrong.

## 3. Stop the server

Stop the background `wrangler dev` when you are done.

## Limits

- Headless shows layout, type and colour. It doesn't show motion or sound, nor Safari, whose
  engine isn't here.
- Never open a window or a tab on the author's desktop unless they ask.
