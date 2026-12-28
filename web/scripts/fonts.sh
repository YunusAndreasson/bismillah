#!/usr/bin/env bash
# Regenerate the website's self-hosted fonts. The pinned tools live in fonts.py.
set -euo pipefail
cd "$(dirname "$0")/.."
exec uv run --no-project scripts/fonts.py
