#!/usr/bin/env bash
# After a deploy (`pnpm ship` runs it last): the home page serves the site with its
# Content-Security-Policy, the film serves with its media types, and an
# unknown path is a real 404, not a 200. Retries while the deploy reaches every edge.
#
#   scripts/smoke-test.sh <base-url>
set -euo pipefail

base="${1:?usage: smoke-test.sh <base-url>}"
base="${base%/}"
opts=(--silent --show-error --max-time 20 --retry 6 --retry-delay 5 --retry-all-errors)

home="$(curl "${opts[@]}" --fail "$base/")"
if [[ "$home" != *"<title>emotional: "* ]]; then
  echo "$base/ served something other than the site" >&2
  exit 1
fi
# In the static HTML the app and its privacy come before the film, the download before making a stick,
# and the questions last.
if [[ "$home" != *'id="app"'*'id="privacy"'*'id="film"'*'id="download"'*'id="make"'*'id="questions"'* ||
      "$home" == *' autoplay'* ]]; then
  echo "Missing or misordered sections, or unexpected autoplay" >&2
  exit 1
fi
# Every quotation has its original under it.
quotes="$(grep -o '<blockquote' <<<"$home" | wc -l)"
arabic="$(grep -o 'lang="ar" dir="rtl"' <<<"$home" | wc -l)"
if [[ "$quotes" -lt 5 || "$arabic" -ne "$quotes" ]]; then
  echo "$quotes quotations, $arabic of them with their Arabic" >&2
  exit 1
fi
for screen in {,narrow-}{writing,zuhd,arabic,essays,suggestions,files} setup-passphrase; do
  if [[ "$home" != *"/_astro/$screen."* ]]; then
    echo "Missing $screen capture" >&2
    exit 1
  fi
done
if [[ "$home" != *'<footer'*'/docs/guide.md'*'/PRIVACY.md'* ]]; then
  echo "Missing the footer's links" >&2
  exit 1
fi
echo "ok  $base/"

status="$(curl "${opts[@]}" --output /dev/null --write-out '%{http_code}' "$base/smoke-test-no-such-page")"
if [[ "$status" != 404 ]]; then
  echo "an unknown path answered $status, not 404" >&2
  exit 1
fi
echo "ok  $base/smoke-test-no-such-page → 404"

# A missing file is never cached: it can be there a second later, when the deploy has spread.
for path in _astro/no-such-file.js media/no-such-file.mp4; do
  head="$(curl "${opts[@]}" --head "$base/$path" | tr -d '\r')"
  if [[ "$head" != *" 404"* || "$head" != *[Cc]ache-[Cc]ontrol:\ no-store* ]]; then
    echo "$base/$path isn't an uncached 404" >&2
    exit 1
  fi
  echo "ok  $base/$path → 404, not cached"
done

csp="$(curl "${opts[@]}" --head "$base/" | tr -d '\r' | grep -i '^content-security-policy:' || true)"
if [[ "$csp" != *"default-src 'self'"* ]]; then
  echo "$base/ has no same-origin Content-Security-Policy" >&2
  exit 1
fi
echo "ok  $base/ has its Content-Security-Policy"

# The film's first files and a recording of the app, as Safari, Chrome and Firefox ask for them.
for check in \
  "media/film/cut-v36/hls/master.m3u8 mpegurl" \
  "media/film/cut-v36/hls/1080p/init_0.mp4 video/mp4" \
  "media/film/cut-v36/hls/1080p/000.m4s video/" \
  "media/film/cut-v36/film-av1.mp4 video/mp4" \
  "media/captions/cut-v36.en.vtt text/vtt" \
  "media/demos/v3/writing/index.m3u8 mpegurl" \
  "media/demos/v3/narrow/writing/h264.mp4 video/mp4" \
  "media/pen/v2/index.m3u8 mpegurl" \
  "media/letter/v2/h264.mp4 video/mp4"; do
  read -r path type <<<"$check"
  got="$(curl "${opts[@]}" --fail --head "$base/$path" | tr -d '\r' | grep -i '^content-type:' || true)"
  if [[ "$got" != *"$type"* ]]; then
    echo "$base/$path answered '${got:-no content type}', not $type" >&2
    exit 1
  fi
  echo "ok  $base/$path ($type)"
done

# The install commands' scripts, as text (`irm … | iex` runs only text), whole (their
# last line calls what they define), and the stick's `current`, never cached.
for check in "install.sh main \"\$@\"" "install.ps1 }" "stick/current"; do
  read -r path last <<<"$check"
  head="$(curl "${opts[@]}" --fail --head "$base/$path" | tr -d '\r')"
  if [[ "$head" != *[Cc]ontent-[Tt]ype:\ text/plain* || "$head" != *[Cc]ache-[Cc]ontrol:\ no-cache* ]]; then
    echo "$base/$path isn't served as uncached text" >&2
    exit 1
  fi
  body="$(curl "${opts[@]}" --fail "$base/$path")"
  if [[ -n "$last" && "$(tail -n 1 <<<"$body")" != "$last" ]]; then
    echo "$base/$path doesn't end as the script does" >&2
    exit 1
  fi
  echo "ok  $base/$path"
done

# The last response above is the public release marker. Never advertise an
# install that would immediately fail, or leave out either command on release.
if [[ "$body" == none ]]; then
  if [[ "$home" == *'data-command'* ]]; then
    echo "Install commands shown before publication" >&2
    exit 1
  fi
elif [[ "$home" != *'install.sh'* || "$home" != *'install.ps1'* ]]; then
  echo "Published stick missing an install command" >&2
  exit 1
fi
echo "ok  stick availability"
