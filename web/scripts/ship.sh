#!/usr/bin/env bash
# Ship the site to production from this machine, the only deploy path. CI verifies
# every push but never deploys, so no Cloudflare credential lives in GitHub. Uses
# your logged-in cf (OAuth, see `pnpm exec cf auth whoami`).
#
# Refuses unless web/ matches a commit on main, so every live version maps to a
# commit (its message is the deploy message in the dashboard). Uncommitted work in
# the app, elsewhere in the repo, doesn't block it: the site builds from web/ alone.
set -euo pipefail
cd "$(dirname "$0")/.."

DOMAIN="bismillah.ink"
URL="https://$DOMAIN"

# The domain has to be in this Cloudflare account, and the contact address the site names
# (src/copy.ts) has to take mail. cf uploads the site before it attaches a domain, so
# without the zone a deploy would fail halfway, with this site on the Worker's old address.
if ! node --input-type=module -e '
  import { resolveMx, resolveNs } from "node:dns/promises";
  const domain = process.argv[1];
  const ask = (lookup) => lookup(domain).catch(() => []);
  if (!(await ask(resolveNs)).some((server) => server.endsWith(".ns.cloudflare.com"))) {
    console.error(`${domain} is not on Cloudflare yet.`);
    process.exit(1);
  }
  if (!(await ask(resolveMx)).some((mail) => mail.exchange)) {
    console.error(`contact@${domain} takes no mail yet.`);
    process.exit(1);
  }
' "$DOMAIN" >&2; then
  echo "Not shipping until $DOMAIN is ready." >&2
  exit 1
fi

if [[ -n "$(git status --porcelain -- .)" ]]; then
  echo "Uncommitted changes in web/: commit or stash them before shipping." >&2
  exit 1
fi
branch="$(git rev-parse --abbrev-ref HEAD)"
if [[ "$branch" != "main" ]]; then
  echo "On '$branch': ship from main." >&2
  exit 1
fi

# The last commit that changed the site, not HEAD, which may be an app commit.
commit="$(git log -1 --format='%h %s' -- .)"
if git fetch --quiet origin main 2>/dev/null && [[ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]]; then
  echo "Note: main is not what origin/main points at. Push after shipping."
fi

pnpm verify
# The folder `pnpm verify` just built, bundled with the Worker. A bare `cf deploy` would run
# `astro build` again and leave the Worker out.
pnpm exec cf-wrangler build
pnpm exec cf deploy --prebuilt --message "$commit"
scripts/smoke-test.sh "$URL"
echo "Shipped ${commit%% *} to $URL"
