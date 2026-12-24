#!/usr/bin/env bash
# Copy the app's real screens into the site (src/assets/screens/): the stills of
# scripts/site-demos.ts in the repository root (target/site/, the desktop app at 2×, in a
# wide window and a narrow one), and the stick's setup screen from scripts/site-setup.ts.
# The README's pictures (.github/readme/) are some of the same, smaller. Run it again when
# the app's look changes. The copies are committed, because the site builds from web/ alone.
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
# The letter as the page first shows it, on white: before a word of it, and with its first line.
# When the light goes out, it is as long as where the first recording in the tour begins.
for name in {,narrow/}letter; do
  for still in first still; do
    cp "$site/$name/$still.png" "$out/${name/\//-}-$still.png"
  done
done
cp "$site/writing/first.png" "$out/writing-first.png"
cp "$site/setup-passphrase.png" "$out/"
# On a phone only the form's upper half, large enough to read.
magick "$site/setup-passphrase.png" -crop 828x1100+1026+40 +repage -strip "$out/narrow-setup-passphrase.png"
echo "copied $(ls "$out" | wc -l) screens to $out/"
for name in readme:page zuhd:zuhd arabic:arabic files:search suggestions:spelling; do
  magick "$site/${name%:*}/still.png" -resize 1920x1200 -strip "../.github/readme/${name#*:}.png"
done
