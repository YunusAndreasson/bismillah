#!/usr/bin/env bash
# Copy the app's real screens into the site (src/assets/screens/): the stills of
# scripts/site-demos.ts in the repository root (target/site/, the desktop app at 2×, in a
# wide window and a narrow one),
# and the stick's setup screen from `pnpm os:shots`. Run it again when the app's look
# changes. The copies are committed, because the site builds from web/ alone.
set -euo pipefail
cd "$(dirname "$0")/.."
site=../target/site
out=src/assets/screens
mkdir -p "$out"
for name in {,narrow/}{writing,zuhd,arabic,essays,suggestions,files}; do
  [ -f "$site/$name/still.png" ] || {
    echo "no $site/$name: run scripts/headless.sh node scripts/site-demos.ts in the root" >&2
    exit 1
  }
  cp "$site/$name/still.png" "$out/${name/\//-}.png"
done
# The letter on her laptop, before she types and after.
for shape in hero narrow/hero; do
  name=hero$([[ "$shape" == narrow/* ]] && echo -phone || true)
  cp "$site/$shape/first.png" "$out/$name.png"
  cp "$site/$shape/still.png" "$out/$name-last.png"
done
cp ../os/out/shots/setup-passphrase.png "$out/setup-passphrase.png"
echo "copied $(ls "$out" | wc -l) screens to $out/"
