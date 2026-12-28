#!/usr/bin/env bash
# Builds the iPhone app and sends it to TestFlight, from any computer: mobile/testflight.sh
#
# Apple's tools run only on a Mac, so one of GitHub's does it (.github/workflows/mobile.yml).
# It works in a private copy of this repository, because this one is public and a build shouldn't
# have to publish anything. The copy gets what is committed here, without the history, the website
# or anything else that GitHub would run there.
set -euo pipefail
cd "$(dirname "$0")/.."

copy=YunusAndreasson/bismillah-build
url=https://github.com/$copy.git

if [ -n "$(git status --porcelain -- . ':!web')" ]; then
  echo "commit first: a build holds only what is committed" >&2
  exit 1
fi

scratch=$(mktemp -d)
trap 'rm -r "$scratch"' EXIT
tree=$(
  export GIT_INDEX_FILE=$scratch/index
  git read-tree HEAD
  git rm -rq --cached -- web .github ':!.github/workflows/mobile.yml'
  git write-tree
)
git fetch -q "$url" main
commit=$(git commit-tree "$tree" -p FETCH_HEAD -m "$(git log -1 --format='%h %s')")
git push -q "$url" "$commit:refs/heads/main"

run=$(gh workflow run mobile.yml -R "$copy")
echo "$run"
gh run watch "${run##*/}" -R "$copy" --exit-status --compact --interval 15
