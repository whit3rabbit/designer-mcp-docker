#!/usr/bin/env python3
"""Compute WCAG 2.2 contrast ratios for a color pair or an Apple-style web stylesheet. Stdlib only.

  contrast.py --fg "#999999" --bg "#ffffff"
  contrast.py --fg "rgba(60,60,67,0.6)" --bg "rgba(255,255,255,0.55)" --over "#f2f2f7"
  contrast.py --css page.css [--tokens references/web-tokens.md]

Semi-transparent colors are blended before measuring. `--css` checks the text pairs that
assets/apple-web.css relies on, in light and dark, so it needs that file's token names.
Exit 0: every pair passes. Exit 1: a pair or token fails. Exit 2: bad input.
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

from design_md_audit import composite_over, contrast_ratio, parse_color_rgba

Color = tuple[int, int, int, float]
DARK_MEDIA = "@media (prefers-color-scheme: dark)"

# (label, text, layers from top to bottom, minimum ratio)
CSS_PAIRS = [
    ("primary text / grouped page", "--label", ["--bg-grouped"], 4.5),
    ("secondary text / cell", "--label-2", ["--bg-cell"], 4.5),
    ("secondary text / grouped page", "--label-2", ["--bg-grouped"], 4.5),
    ("placeholder / field on page", "--placeholder", ["--fill-2", "--bg-grouped"], 4.5),
    ("placeholder / field on cell", "--placeholder", ["--fill-2", "--bg-cell"], 4.5),
    ("accent text / cell", "--accent-text", ["--bg-cell"], 4.5),
    ("accent text / tinted button on page", "--accent-text", ["--fill-2", "--bg-grouped"], 4.5),
    ("accent text / tinted button on cell", "--accent-text", ["--fill-2", "--bg-cell"], 4.5),
    ("accent text / current sidebar row", "--accent-text", ["--fill-2", "--glass-bg", "--bg-grouped"], 4.5),
    ("tab label / glass over page", "--label-2", ["--glass-bg", "--bg-grouped"], 4.5),
    ("white / prominent button", "#ffffff", ["--accent-fill"], 4.5),
    ("white / destructive button", "#ffffff", ["--red-fill"], 4.5),
    ("focus ring / grouped page", "--accent", ["--bg-grouped"], 3.0),
    ("focus ring / cell", "--accent", ["--bg-cell"], 3.0),
]


def color(value: str) -> Color:
    parsed = parse_color_rgba(value)
    if parsed is None:
        raise ValueError(f"not a hex, rgb(), or rgba() color: {value!r}")
    return parsed


def flatten(layers: list[Color]) -> Color:
    """Blend layers, listed top to bottom, into one opaque color. The last layer must be opaque."""
    base = layers[-1]
    if base[3] < 0.999:
        raise ValueError("the background is semi-transparent: pass the opaque color beneath it with --over")
    for layer in reversed(layers[:-1]):
        base = (*composite_over(layer, base), 1.0)
    return base


def read_blocks(css: str) -> list[tuple[str, str, dict[str, str]]]:
    """(enclosing at-rule, selector, custom properties) for each rule. Covers flat rules and one @media level."""
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    blocks: list[tuple[str, str, dict[str, str]]] = []
    stack: list[str] = []
    buf = ""
    for ch in css:
        if ch == "{":
            stack.append(" ".join(buf.split()))
            buf = ""
        elif ch == "}":
            if not stack:
                raise ValueError("unbalanced braces in the stylesheet")
            selector = stack.pop()
            props = dict(re.findall(r"(--[\w-]+)\s*:\s*([^;]+?)\s*(?:;|$)", buf))
            blocks.append((" ".join(stack), selector, props))
            buf = ""
        else:
            buf += ch
    return blocks


def themes(css: str) -> dict[str, dict[str, str]]:
    light: dict[str, str] = {}
    auto: dict[str, str] = {}
    manual: dict[str, str] = {}
    for context, selector, props in read_blocks(css):
        if not context and selector == ":root":
            light.update(props)
        elif context == DARK_MEDIA and selector.startswith(":root"):
            auto.update(props)
        elif not context and selector == ':root[data-theme="dark"]':
            manual.update(props)
    out = {"light": light, "dark": {**light, **auto}}
    if manual:
        out["dark (data-theme)"] = {**light, **manual}
    return out


def check_css(css: str) -> int:
    failures = 0
    for mode, props in themes(css).items():
        print(f"\n{mode}")
        for label, fg, layers, minimum in CSS_PAIRS:
            missing = [n for n in (fg, *layers) if n.startswith("--") and n not in props]
            if missing:
                raise ValueError(f"{mode}: the stylesheet does not define {', '.join(missing)}")
            ratio = contrast_ratio(color(props.get(fg, fg)), flatten([color(props[n]) for n in layers]))
            ok = ratio >= minimum
            failures += not ok
            print(f"  {'ok  ' if ok else 'FAIL'} {ratio:5.2f}:1 (min {minimum}:1)  {label}")
    return failures


def check_tokens(css: str, table: str) -> int:
    """Every color in the stylesheet is in the table, and every value in the table matches the stylesheet."""
    modes = themes(css)
    rows = {
        m[0]: {"light": m[1], "dark": m[2]}
        for m in re.findall(r"^\|\s*`(--[\w-]+)`\s*\|\s*`([^`]+)`\s*\|\s*`([^`]+)`", table, re.M)
    }
    colors = {n for n, v in modes["light"].items() if parse_color_rgba(v)}
    problems = [f"{n}: in the stylesheet, not in the table" for n in sorted(colors - set(rows))]
    problems += [f"{n}: in the table, not in the stylesheet" for n in sorted(set(rows) - colors)]
    for name in sorted(colors & set(rows)):
        for mode, props in modes.items():
            want = rows[name]["light" if mode == "light" else "dark"]
            if color(want) != color(props[name]):
                problems.append(f"{name} ({mode}): table says {want}, stylesheet says {props[name]}")
    print(f"\ntokens: {len(rows)} rows, {len(problems)} mismatches")
    for p in problems:
        print(f"  FAIL {p}")
    return len(problems)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="WCAG 2.2 contrast for a color pair or an Apple-style web stylesheet.")
    parser.add_argument("--fg", help="Text color: hex, rgb(), or rgba().")
    parser.add_argument("--bg", help="Background color.")
    parser.add_argument("--over", help="Opaque color beneath a semi-transparent --bg.")
    parser.add_argument("--min", type=float, default=4.5, help="Minimum ratio for --fg/--bg (default 4.5; 3 for 18 pt+ or bold text).")
    parser.add_argument("--css", type=Path, help="Stylesheet using the token names in assets/apple-web.css.")
    parser.add_argument("--tokens", type=Path, help="With --css: Markdown token table to compare with it.")
    args = parser.parse_args(argv)
    if bool(args.fg) != bool(args.bg):
        parser.error("--fg and --bg go together")
    if not args.fg and not args.css:
        parser.error("give --fg and --bg, or --css")
    if args.tokens and not args.css:
        parser.error("--tokens needs --css")
    if args.over and not args.bg:
        parser.error("--over needs --bg")

    failures = 0
    try:
        if args.fg:
            layers = [color(args.bg)] + ([color(args.over)] if args.over else [])
            ratio = contrast_ratio(color(args.fg), flatten(layers))
            ok = ratio >= args.min
            failures += not ok
            on = f"{args.bg} over {args.over}" if args.over else args.bg
            # Two decimals can round a failing 4.497 up to 4.50, so the verdict uses the full value.
            print(f"{'ok  ' if ok else 'FAIL'} {ratio:.2f}:1 (min {args.min}:1)  {args.fg} on {on}")
        if args.css:
            css = args.css.read_text(encoding="utf-8")
            failures += check_css(css)
            if args.tokens:
                failures += check_tokens(css, args.tokens.read_text(encoding="utf-8"))
    except (ValueError, OSError) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 2
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
