# /// script
# requires-python = ">=3.11"
# dependencies = ["fonttools==4.67.0", "brotli==1.2.0"]
# ///
"""Run with uv after changing the master fonts or adding Arabic to src/copy.ts.

The WOFF2s are committed. A normal Astro build never needs Python or the app.
"""

from pathlib import Path

from fontTools import subset
from fontTools.colorLib.builder import buildCOLR, buildCPAL
from fontTools.otlLib.builder import PairPosBuilder, buildValue
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables import otTables
from fontTools.varLib.instancer import instantiateVariableFont

WEB = Path(__file__).resolve().parents[1]
FONTS = WEB.parent / "fonts"
OUT = WEB / "src/assets/fonts"
LATIN = subset.parse_unicodes(
    "U+0020-007E,U+00A0-017F,U+0300-036F,U+02BE-02BF,U+02BC,U+1E00-1EFF,"
    "U+2000-206F,U+20AC,U+2122,U+2212"
)
# Prose, literal keys and the app's complete IJMES set, including combining marks.
IJMES = set(map(ord, "āīūḥṣḍṭẓĀĪŪḤṢḌṬẒʿʾ\u0323"))
PROSE = IJMES.union(subset.parse_unicodes(
    "U+0020-007E,U+00A0,U+00A9,U+00AB,U+00B7,U+00BB,U+00D7,U+0300-036F,U+02BC,"
    "U+2000-206F,U+20AC,U+2122,U+2212"
))
COPY = (WEB / "src/copy.ts").read_text(encoding="utf-8")
ARABIC = {ord(c) for c in COPY if "\u0600" <= c <= "\u06ff"}


def kern_punctuation(font):
    """Close the holes a fixed pitch leaves beside a comma, full stop or apostrophe.

    Only the headlines ask for it (font-kerning in Base.astro). In the app, and in the
    sample of it on the page, every mark keeps its full width, so the caret steps evenly.
    """
    cmap = font.getBestCmap()
    letters = [cmap[ord(c)] for c in map(chr, cmap) if c.isalpha() and c.isascii()]
    builder = PairPosBuilder(font, None)

    def pair(left, right, x):
        builder.addGlyphPair(None, left, buildValue({"XAdvance": x}), right, None)

    stop, comma, quote, space = (cmap[ord(c)] for c in ".,’ ")
    for letter in letters:
        pair(letter, stop, -120)
        pair(letter, comma, -100)
        pair(letter, quote, -110)
        pair(quote, letter, -100)
    for mark in (stop, comma):
        pair(mark, space, -110)
    gpos = font["GPOS"].table
    gpos.LookupList.Lookup.append(builder.build())
    gpos.LookupList.LookupCount = len(gpos.LookupList.Lookup)
    record = otTables.FeatureRecord()
    record.FeatureTag = "kern"
    record.Feature = otTables.Feature()
    record.Feature.FeatureParams = None
    record.Feature.LookupListIndex = [gpos.LookupList.LookupCount - 1]
    record.Feature.LookupCount = 1
    # Last in the list, so the indices already there still hold.
    gpos.FeatureList.FeatureRecord.append(record)
    gpos.FeatureList.FeatureCount = len(gpos.FeatureList.FeatureRecord)
    for script in gpos.ScriptList.ScriptRecord:
        systems = [script.Script.DefaultLangSys, *(r.LangSys for r in script.Script.LangSysRecord)]
        for system in filter(None, systems):
            system.FeatureIndex.append(gpos.FeatureList.FeatureCount - 1)
            system.FeatureCount = len(system.FeatureIndex)


def colour_marks(font):
    """Give the vowel marks a colour of their own, as scribes did, set by CSS
    (@font-palette-values). The letters keep the colour of the text."""
    marks = [g for g, kind in font["GDEF"].table.GlyphClassDef.classDefs.items() if kind == 3]
    glyf = font["glyf"]
    marks = [g for g in marks if g in glyf.glyphs and glyf[g].numberOfContours != 0]
    if not marks:
        raise ValueError("Amiri has no marks to colour")
    font["COLR"] = buildCOLR({g: [(g, 0)] for g in marks}, version=0)
    font["CPAL"] = buildCPAL([[(1, 1, 1, 1)]])


def webfont(source, target, chars, axes):
    font = TTFont(FONTS / source, recalcTimestamp=False)
    serif = target.startswith("BismillahSerif")
    options = subset.Options()
    options.name_IDs = ["*"]  # Keep the copyright, trademark and licence records.
    options.hinting = False
    if serif:
        # The text features we use: small capitals and old-style figures for USB and
        # AES-256 (Line.astro). Skip fractions and ornaments.
        options.layout_features = [
            "ccmp", "kern", "liga", "mark", "mkmk", "locl", "onum", "pnum", "smcp", "c2sc",
        ]
    else:
        options.layout_features = ["*"]
    cutter = subset.Subsetter(options=options)
    cutter.populate(unicodes=chars)
    cutter.subset(font)
    if axes:
        # Preserve the masters’ exact interpolation at intermediate weights.
        # Re-optimising the deltas after pinning SPCG moves the ʿ and ʾ outlines.
        instantiateVariableFont(font, axes, inplace=True, optimize=serif)
    if serif:
        # Adobe reserves “Source” for unmodified fonts. Rename the family,
        # PostScript names and named optical instances, retaining attribution.
        for record in font["name"].names:
            if record.nameID in (1, 3, 4, 6, 16, 21, 25) or record.nameID >= 256:
                name = record.toUnicode().replace("Source Serif 4", "Bismillah Serif")
                name = name.replace("SourceSerif4", "BismillahSerif")
                record.string = name.encode(record.getEncoding())
    if target.startswith("BismillahDuo"):
        kern_punctuation(font)
    if target == "Amiri":
        colour_marks(font)
    required = ARABIC if target == "Amiri" else IJMES
    if missing := required - font.getBestCmap().keys():
        raise ValueError(f"{target} is missing {sorted(missing)}")
    font.flavor = "woff2"
    path = OUT / f"{target}.woff2"
    font.save(path)
    print(f"{path.name}: {path.stat().st_size:,} bytes")


OUT.mkdir(parents=True, exist_ok=True)
for style in ("Regular", "Italic"):
    duo = f"BismillahDuo-{style}"
    webfont(f"build/{duo}.ttf", duo, LATIN, {"SPCG": 0})
    face = "Roman" if style == "Regular" else style
    # Every optical size, from caption to display. The small ones are drawn sturdier, so
    # navigation and controls need no second weight.
    webfont(
        f"source/source-serif-4/SourceSerif4Variable-{face}.ttf",
        f"BismillahSerif-{style}",
        PROSE,
        {"wght": 400},
    )
webfont("build/BismillahMono-Regular.ttf", "BismillahMono", PROSE, {"SPCG": 0})
if not ARABIC:
    raise ValueError("Missing Arabic type sample in src/copy.ts")
webfont("source/amiri/Amiri-Regular.ttf", "Amiri", ARABIC | set(map(ord, " Amiri")), {})
