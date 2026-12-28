#!/usr/bin/env bash
# Refuses an iPhone build that could open a connection: mobile/refuse-network.sh <the app's binary>
#
# Android withholds the network from an app that doesn't ask for it. iOS has no such switch, so
# the app mustn't hold the code (mobile/PLAN.md, M6). Tauri brings an HTTP client into the phone's
# dependencies for its development server. A release doesn't use it, and so doesn't hold it.
set -euo pipefail

binary=${1:?usage: mobile/refuse-network.sh <binary>}
# Apple's nm reads Apple's binaries, and so does LLVM's, on Linux.
nm=$(command -v llvm-nm || command -v nm)
imports=$("$nm" -u "$binary" | awk '{print $NF}')
strings=$(strings -a "$binary")

# What is certainly there has to be found, or a file that couldn't be read would pass.
if ! grep -qx '_open' <<<"$imports" || ! grep -q '/tauri-[0-9]' <<<"$strings"; then
  echo "can't tell what $binary holds" >&2
  exit 1
fi

# Sockets and name lookups. Then Apple's own clients: Swift imports their classes, and Rust asks
# for them by name. Then the crates that do either, which panics name by their paths.
calls='_(socket|connectx?|getaddrinfo|gethostbyname2?|res_n?(query|search)|nw_.*|DNSService.*|CF(Socket|Host|HTTP|URLConnection|StreamCreatePairWith).*)'
clients='NSURL(Session|Connection|Download)|NW(Browser|Connection|Listener)'
crates='/(reqwest|hyper|h[23]|quinn|rustls|native-tls|openssl|curl|ureq|isahc|surf|attohttpc|tungstenite|tokio-tungstenite)(-[a-z]+)*-[0-9][^/]*/src/'
found=$({
  grep -xE "$calls" <<<"$imports"
  grep -ohE "$clients" - <<<"$imports"$'\n'"$strings"
  grep -oE "$crates" <<<"$strings"
} | sort -u || true)
if [ -n "$found" ]; then
  printf '%s holds network code:\n%s\n' "$binary" "$found" >&2
  exit 1
fi
echo "no network code: $binary"
