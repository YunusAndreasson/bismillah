#!/usr/bin/env python3
"""Draw the ink: the app's icon, and the wordmark e·mo·tion·al with its three drops.

A dot is a drop of blue ink that fell on paper: flat, never quite round, and in the icon
with the one speck it threw (ADR-0026, DESIGN.md §7). No two are alike. They are drawn
from fixed seeds, so every size and place shows the same dots.

The wordmark is a dictionary's headword: the word in a light book face, divided as it is
said. Its letters are outlines of Source Serif 4, at a weight and optical size that no
bundled font has, so the app, the site and the film draw one and the same word.

Writes:

- src-tauri/icons/source.svg: one dot on a paper tile, the scalable icon Linux installs
  and the source of the PNG and ICO sizes.
- src-tauri/icons/macos.svg: the same on Apple's icon grid (an 824 px tile with a 100 px
  margin in 1024), so it sits with the other icons in the Dock and Finder.
- src/ui/wordmark.ts: the wordmark for the app (src/ui/Wordmark.svelte), and its drops alone.
- web/src/ink.ts: the same for the site, and one drop alone, its full stop.
- web/public/favicon.svg: the icon, for the site.
- mobile/src-tauri/gen/android/app/src/main/res/drawable/ic_launcher_foreground.xml: the drop
  alone. Android cuts the paper around it in the shape that the phone's maker chose.

Then make the other sizes:

    pnpm exec tauri icon src-tauri/icons/source.svg -o target/scratch/icons
    cp target/scratch/icons/{32x32,64x64,128x128,128x128@2x,icon}.png \
       target/scratch/icons/icon.ico src-tauri/icons/
    pnpm exec tauri icon src-tauri/icons/macos.svg -o target/scratch/icons-mac
    cp target/scratch/icons-mac/icon.icns src-tauri/icons/
    pnpm exec tauri icon src-tauri/icons/source.svg -o target/scratch/icons-ios --ios-color '#F7F6F2'
    magick mogrify -background '#F7F6F2' -alpha remove -alpha off -strip -define png:color-type=2 \
       target/scratch/icons-ios/ios/*.png
    cp target/scratch/icons-ios/ios/*.png mobile/src-tauri/gen/apple/Assets.xcassets/AppIcon.appiconset/
    for d in hdpi mdpi xhdpi xxhdpi xxxhdpi; do
      cp target/scratch/icons/android/mipmap-$d/ic_launcher.png \
         mobile/src-tauri/gen/android/app/src/main/res/mipmap-$d/
    done

(iOS rounds the corners itself, so its icon is paper to the edge, and Apple refuses one with an
alpha channel. Android 7 can't cut one, and shows those last five.)

Run: uv run --no-project --with fonttools python -I fonts/tools/build_ink.py
"""

from __future__ import annotations

import math
import random
from collections.abc import Callable
from pathlib import Path

from fontTools.misc.transform import Transform
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[2]
ICONS = ROOT / "src-tauri/icons"
ANDROID = ROOT / "mobile/src-tauri/gen/android/app/src/main/res"

CANVAS = 1024
PAPER = "#F7F6F2"  # surface-editor, light (DESIGN.md §9.2)
INK = "#24468F"  # accent, light (DESIGN.md §9.2)
# The icon's drop and its speck: seed, how far from round, centre and radius, in
# thousandths of the tile. The drop sits off centre by the speck's weight.
ICON = ((4, 0.014, 484, 516, 223), (9, 0.03, 727, 299, 21.5))
# The wordmark, in thousandths of its size: the parts of the word, the face they are cut
# from, the space added after each letter and the clear space on each side of a drop. Then
# each drop's seed and diameter, in reading order. No two fell from the same height.
PARTS = ("e", "mo", "tion", "al")
FACE = (ROOT / "fonts/source/source-serif-4/SourceSerif4Variable-Roman.ttf", {"wght": 350, "opsz": 40})
SPACING, CLEAR = 3, 55
DROPS = ((3, 114), (8, 100), (24, 125))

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


def icon_drops(size: float, offset: float) -> str:
    """The icon's drop and its speck, on a tile of this size."""
    return "".join(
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


def tile(size: float, radius: float) -> str:
    offset = (CANVAS - size) / 2
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {CANVAS} {CANVAS}">\n'
        "  <!-- A drop of blue ink on paper. fonts/tools/build_ink.py -->\n"
        f'  <rect x="{offset:g}" y="{offset:g}" width="{size:g}" height="{size:g}" '
        f'rx="{radius:g}" fill="{PAPER}"/>\n'
        f'  <path fill="{INK}" d="{icon_drops(size, offset)}"/>\n'
        "</svg>\n"
    )


def layer() -> str:
    """The drop for Android, which shows the middle 72 of a layer's 108 and moves the rest."""
    whole = CANVAS * 108 / 72
    return (
        '<vector xmlns:android="http://schemas.android.com/apk/res/android"\n'
        '    android:width="108dp"\n'
        '    android:height="108dp"\n'
        f'    android:viewportWidth="{whole:g}"\n'
        f'    android:viewportHeight="{whole:g}">\n'
        "    <!-- A drop of blue ink. fonts/tools/build_ink.py -->\n"
        "    <path\n"
        f'        android:fillColor="{INK}"\n'
        f'        android:pathData="{icon_drops(CANVAS, (whole - CANVAS) / 2)}" />\n'
        "</vector>\n"
    )


def wordmark() -> str:
    """The word and its drops as outlines, on a baseline at 0."""
    path_to, axes = FACE
    font = instantiateVariableFont(TTFont(path_to), axes)
    glyphs, names = font.getGlyphSet(), font.getBestCmap()
    unit = 1000 / font["head"].unitsPerEm
    middle = font["OS/2"].sxHeight * unit / 2
    word = SVGPathPen(glyphs, ntos=lambda v: f"{v:.0f}")
    drops: list[str] = []
    pen, right, top, foot = 0.0, 0.0, 0.0, 0.0
    for i, part in enumerate(PARTS):
        for j, letter in enumerate(part):
            glyph = glyphs[names[ord(letter)]]
            bounds = BoundsPen(glyphs)
            glyph.draw(bounds)
            x0, y0, x1, y1 = (v * unit for v in bounds.bounds)
            if j == 0:
                # From the drop's edge, or the edge of the drawing, to the letter's own.
                if i:
                    seed, size = DROPS[i - 1]
                    centre = right + CLEAR + size / 2
                    drops.append(path(drop(seed, 0.04), 18, centre, -middle, size / 2, 1))
                    right = centre + size / 2 + CLEAR
                pen = right - x0
            glyph.draw(TransformPen(word, Transform(unit, 0, 0, -unit, pen, 0)))
            right, top, foot = pen + x1, max(top, y1), min(foot, y0)
            pen += glyph.width * unit + SPACING
    width, height, depth = math.ceil(right), math.ceil(top) + math.ceil(-foot), math.ceil(-foot)
    lines = "\n".join(f'    "{d}",' for d in drops)
    return (
        "/** The wordmark e·mo·tion·al: its letters, and three drops of blue ink, no two alike.\n"
        " * Drawn in thousandths of its size with the baseline at 0, and measured in em. Written\n"
        " * by fonts/tools/build_ink.py; change it there. */\n"
        "export const WORDMARK = {\n"
        f'  viewBox: "0 {depth - height} {width} {height}",\n'
        f"  width: {width / 1000:g},\n  height: {height / 1000:g},\n"
        f"  /** How far it reaches below the line. */\n  depth: {depth / 1000:g},\n"
        f'  letters:\n    "{word.getCommands()}",\n'
        f"  dots: [\n{lines}\n  ],\n}} as const;\n"
    )


def row() -> str:
    """The wordmark's three drops side by side, for the phone."""
    foot = max(size for _, size in DROPS)
    drops: list[str] = []
    right = 0
    for seed, size in DROPS:
        drops.append(path(drop(seed, 0.04), 18, right + size / 2, foot / 2, size / 2, 1))
        right += size + 2 * CLEAR
    return (
        "\n/** The same three side by side: on the phone, what can be done with a text. */\n"
        "export const DROPS = {\n"
        f'  viewBox: "0 0 {right - 2 * CLEAR} {foot}",\n'
        f'  d: "{"".join(drops)}",\n'
        "} as const;\n"
    )


def full_stop() -> str:
    """One drop alone, for the site."""
    return (
        "\n/** One drop alone, in a 100 × 100 box: a full stop in ink. */\n"
        f'export const DROP =\n  "{path(drop(DROPS[0][0], 0.04), 18, 50, 50, 44, 1)}";\n'
    )


def main() -> None:
    icon = tile(CANVAS, 224)
    (ICONS / "source.svg").write_text(icon, encoding="utf-8")
    (ROOT / "web/public/favicon.svg").write_text(icon, encoding="utf-8")
    # Apple's grid: 824 in 1024, corner radius about 22.5% of the tile.
    (ICONS / "macos.svg").write_text(tile(824, 185.4), encoding="utf-8")
    (ANDROID / "drawable/ic_launcher_foreground.xml").write_text(layer(), encoding="utf-8")
    word = wordmark()
    (ROOT / "src/ui/wordmark.ts").write_text(word + row(), encoding="utf-8")
    (ROOT / "web/src/ink.ts").write_text(word + full_stop(), encoding="utf-8")


if __name__ == "__main__":
    main()
