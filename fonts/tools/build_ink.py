#!/usr/bin/env python3
"""Draw the ink dots: the app's icon and the three dots of the wordmark e·mo·tion·al.

A dot is a drop of blue ink that fell on paper: flat, never quite round, and in the icon
with the one speck it threw (ADR-0026, DESIGN.md §7). No two are alike. They are drawn
from fixed seeds, so every size and place shows the same dots.

Writes:

- src-tauri/icons/source.svg: one dot on a paper tile, the scalable icon Linux installs
  and the source of the PNG and ICO sizes.
- src-tauri/icons/macos.svg: the same on Apple's icon grid (an 824 px tile with a 100 px
  margin in 1024), so it sits with the other icons in the Dock and Finder.
- src/ui/inkDots.ts: the wordmark's dots for the app (src/ui/Wordmark.svelte).
- web/src/ink.ts: the same dots for the site.
- web/public/favicon.svg: the icon, for the site.

Then make the other sizes:

    pnpm exec tauri icon src-tauri/icons/source.svg -o target/scratch/icons
    cp target/scratch/icons/{32x32,64x64,128x128,128x128@2x,icon}.png \
       target/scratch/icons/icon.ico src-tauri/icons/
    pnpm exec tauri icon src-tauri/icons/macos.svg -o target/scratch/icons-mac
    cp target/scratch/icons-mac/icon.icns src-tauri/icons/
    pnpm exec tauri icon src-tauri/icons/source.svg -o target/scratch/icons-ios --ios-color '#F7F6F2'
    cp target/scratch/icons-ios/ios/*.png mobile/src-tauri/gen/apple/Assets.xcassets/AppIcon.appiconset/

(iOS rounds the corners itself, so its icon is paper to the edge.)

Run: python3 -I fonts/tools/build_ink.py
"""

from __future__ import annotations

import math
import random
from collections.abc import Callable
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ICONS = ROOT / "src-tauri/icons"

CANVAS = 1024
PAPER = "#F7F6F2"  # surface-editor, light (DESIGN.md §9.2)
INK = "#24468F"  # accent, light (DESIGN.md §9.2)
# The icon's drop and its speck: seed, how far from round, centre and radius, in
# thousandths of the tile. The drop sits off centre by the speck's weight.
ICON = ((4, 0.014, 484, 516, 223), (9, 0.03, 727, 299, 21.5))
# The wordmark's dots, in reading order: seed and size in em. No two fell from the same
# height.
WORDMARK = ((3, 0.26), (8, 0.2), (24, 0.3))

Point = tuple[float, float]
Radius = Callable[[float], float]


def drop(seed: int, rough: float) -> Radius:
    """How far the ink reached, by angle: round, but never quite."""
    rng = random.Random(seed)
    waves = [
        (k, rough * rng.uniform(0.5, 1.0) / (k - 1) ** 0.9, rng.uniform(0, math.tau))
        for k in range(2, 10)
    ]
    return lambda angle: 1 + sum(amp * math.cos(k * angle + phase) for k, amp, phase in waves)


def path(radius: Radius, points: int, cx: float, cy: float, r: float, places: int) -> str:
    """The outline as one closed path of cubic curves (Catmull-Rom)."""
    at: list[Point] = []
    for i in range(points):
        angle = math.tau * i / points
        reach = r * radius(angle)
        at.append((cx + reach * math.cos(angle), cy + reach * math.sin(angle)))

    def f(value: float) -> str:
        text = f"{value:.{places}f}"
        return text.rstrip("0").rstrip(".") if places else text

    d = [f"M{f(at[0][0])} {f(at[0][1])}"]
    for i in range(points):
        p0, p1, p2, p3 = (at[(i + j) % points] for j in (-1, 0, 1, 2))
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d.append("C" + " ".join(f(v) for v in (*c1, *c2, *p2)))
    return "".join(d) + "Z"


def tile(size: float, radius: float) -> str:
    offset = (CANVAS - size) / 2
    drops = "".join(
        path(
            drop(seed, rough),
            36 if r > 100 else 16,
            offset + x * size / 1000,
            offset + y * size / 1000,
            r * size / 1000,
            1,
        )
        for seed, rough, x, y, r in ICON
    )
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {CANVAS} {CANVAS}">\n'
        "  <!-- A drop of blue ink on paper. fonts/tools/build_ink.py -->\n"
        f'  <rect x="{offset:g}" y="{offset:g}" width="{size:g}" height="{size:g}" '
        f'rx="{radius:g}" fill="{PAPER}"/>\n'
        f'  <path fill="{INK}" d="{drops}"/>\n'
        "</svg>\n"
    )


def wordmark() -> str:
    """The three dots, each filling a 100-unit box around its centre."""
    lines = "\n".join(
        f'  {{\n    size: {size},\n    d: "{path(drop(seed, 0.085), 18, 50, 50, 44, 1)}",\n  }},'
        for seed, size in WORDMARK
    )
    return (
        "/** The three dots of e·mo·tion·al, each in a 100 × 100 box, and its size in em: blue\n"
        " * ink, no two alike. Written by fonts/tools/build_ink.py; change them there. */\n"
        f"export const INK_DOTS = [\n{lines}\n] as const;\n"
    )


def main() -> None:
    icon = tile(CANVAS, 224)
    (ICONS / "source.svg").write_text(icon, encoding="utf-8")
    (ROOT / "web/public/favicon.svg").write_text(icon, encoding="utf-8")
    # Apple's grid: 824 in 1024, corner radius about 22.5% of the tile.
    (ICONS / "macos.svg").write_text(tile(824, 185.4), encoding="utf-8")
    for path in ("src/ui/inkDots.ts", "web/src/ink.ts"):
        (ROOT / path).write_text(wordmark(), encoding="utf-8")


if __name__ == "__main__":
    main()
