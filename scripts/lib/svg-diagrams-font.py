#!/usr/bin/env python3
"""svg-diagrams-font.py — read and rebuild the Inter faces a diagram embeds.

Each diagram embeds its own subset of Inter as base64 WOFF2, one face for the
regular weight and one for bold, holding only the glyphs that diagram's text
uses. A label reworded to use a character outside that subset renders in a
fallback font on any machine without Inter installed, so an edit that adds
characters has to rebuild the faces. This script does that from the full
fonts the layer keeps in data/svg-diagrams/fonts/.

    svg-diagrams-font.py repertoire FILE.woff2 [FILE.woff2 ...]
    svg-diagrams-font.py build --base DIR --text DIR --out DIR

  repertoire   prints, per file, the sorted code points that have a glyph
  build        reads regular.txt and bold.txt from --text (the diagram's text
               lines, one per line), subsets Inter-Regular.ttf and
               Inter-Bold.ttf from --base to the characters they use, and
               writes regular.woff2 and bold.woff2 into --out

Run it with `python3 -I`. It needs fontTools and brotli.
"""

import argparse
import json
import sys
from pathlib import Path


def repertoire(path):
    from fontTools.ttLib import TTFont

    return sorted(TTFont(str(path)).getBestCmap().keys())


def characters(path):
    """The code points a text file uses. Space is always kept."""
    text = Path(path).read_text(encoding="utf-8")
    return sorted({ord(c) for c in text if not c.isspace()} | {0x20})


def build(base, text_dir, out_dir):
    from fontTools import subset

    result = {}
    for name in ("regular", "bold"):
        codepoints = characters(text_dir / f"{name}.txt")
        options = subset.Options()
        # The same shape as the faces upstream embeds: no hinting, English
        # names only, and the default shaping features, so kerning and
        # contextual alternates keep every width as it is in the full font.
        options.flavor = "woff2"
        options.hinting = False
        options.notdef_outline = True
        options.recommended_glyphs = True
        options.name_IDs = [0, 1, 2, 3, 4, 5, 6]
        options.name_languages = [0x409]
        source = base / f"Inter-{name.capitalize()}.ttf"
        font = subset.load_font(str(source), options)
        have = set(font.getBestCmap().keys())
        missing = [f"U+{cp:04X} {chr(cp)}" for cp in codepoints if cp not in have]
        if missing:
            print(f"Inter has no glyph for {', '.join(missing)}", file=sys.stderr)
            return 3
        subsetter = subset.Subsetter(options)
        subsetter.populate(unicodes=codepoints)
        subsetter.subset(font)
        target = out_dir / f"{name}.woff2"
        subset.save_font(font, str(target), options)
        result[name] = {"characters": len(codepoints), "bytes": target.stat().st_size}
    print(json.dumps(result))
    return 0


def main():
    parser = argparse.ArgumentParser(description="Read and rebuild the Inter faces a diagram embeds.")
    commands = parser.add_subparsers(dest="command", required=True)
    read = commands.add_parser("repertoire", help="list the code points a font covers")
    read.add_argument("fonts", nargs="+")
    make = commands.add_parser("build", help="subset the full fonts to a diagram's text")
    make.add_argument("--base", required=True, help="directory holding Inter-Regular.ttf and Inter-Bold.ttf")
    make.add_argument("--text", required=True, help="directory holding regular.txt and bold.txt")
    make.add_argument("--out", required=True, help="directory to write regular.woff2 and bold.woff2 into")
    args = parser.parse_args()
    if args.command == "repertoire":
        print(json.dumps({Path(f).name: repertoire(f) for f in args.fonts}))
        return 0
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    return build(Path(args.base), Path(args.text), out_dir)


if __name__ == "__main__":
    try:
        sys.exit(main())
    except ImportError as error:
        print(f"this needs fontTools and brotli: {error}. Install them into a virtualenv (see edit-svg-diagrams.mjs).", file=sys.stderr)
        sys.exit(2)
