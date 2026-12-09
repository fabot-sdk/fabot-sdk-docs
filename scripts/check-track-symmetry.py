#!/usr/bin/env python3
"""Assert that the python and cpp documentation tracks are path-symmetric.

The site ships two parallel trees per locale:

    docs/<lang>/python/...   and   docs/<lang>/cpp/...

Every page slot must exist in both, or the language switcher cannot map a page
one-to-one. This script compares the page sets and fails on any asymmetry.

Usage:
    python3 scripts/check-track-symmetry.py [--lang zh|en|all]

Exit 1 and list the differences when the tracks diverge.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
TRACKS = ("python", "cpp")
PAGE_SUFFIXES = {".md", ".mdx"}


def page_set(lang: str, track: str) -> set[str]:
    root = REPO / "docs" / lang / track
    if not root.is_dir():
        return set()
    return {
        p.relative_to(root).as_posix()
        for p in root.rglob("*")
        if p.is_file() and p.suffix in PAGE_SUFFIXES
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--lang", default="all", choices=("zh", "en", "all"))
    args = parser.parse_args()

    langs = ("zh", "en") if args.lang == "all" else (args.lang,)
    problems: list[str] = []

    for lang in langs:
        python_pages = page_set(lang, "python")
        cpp_pages = page_set(lang, "cpp")

        if not python_pages and not cpp_pages:
            problems.append(f"[{lang}] neither track exists")
            continue

        for missing in sorted(python_pages - cpp_pages):
            problems.append(f"[{lang}] cpp is missing a counterpart for: {missing}")
        for extra in sorted(cpp_pages - python_pages):
            problems.append(f"[{lang}] cpp has no python counterpart for: {extra}")

        if python_pages == cpp_pages:
            print(f"[{lang}] tracks are symmetric ({len(python_pages)} pages each)")

    if problems:
        print(f"{len(problems)} asymmetry problem(s):")
        for item in problems:
            print("  " + item)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
