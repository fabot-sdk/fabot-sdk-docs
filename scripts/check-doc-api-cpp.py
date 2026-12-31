#!/usr/bin/env python3
"""Smoke-check that names used in the C++ docs exist in the generated headers.

Usage:
    python3 scripts/check-doc-api-cpp.py [--headers PATH]

With no --headers every path below that exists is indexed. Skills, services,
and the robot config types ship in the installed prefix and are absent from
the public capability facade, so both roots are required:
  1. ../fabot_system/build/amd64/colcon/fabot_sdk_cpp/generated/public/include/fabot
  2. ../fabot_system/build/amd64/cpp-sdk/prefix/include/fabot_sdk_cpp/fabot

Checks every C++ reference page under docs/cpp/<lang>/reference/:
  - `### name` headings must be a callable or a type declared in the headers;
  - `robot.<slot>().<method>(` and `robot.<entry>().<name>()` calls must exist.

The whole header tree is indexed once, so a page may reference any module.
Exit code 1 when something is missing. Intentionally permissive: it proves a
name exists, not that the arguments are right.
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent

CANDIDATE_ROOTS = [
    REPO.parent / "fabot_system/build/amd64/colcon/fabot_sdk_cpp/generated/public/include/fabot",
    REPO.parent / "fabot_system/build/amd64/cpp-sdk/prefix/include/fabot_sdk_cpp/fabot",
]

# Shared client types (Result, RobotState, FrameSystem, TF types) live in the
# client library and the TF schema, not in the generated facade headers.
SUPPORT_ROOTS = [
    REPO.parent / "fabot_system/src/client/fabot_client_cpp/include/fabot_client_cpp",
    REPO.parent / "fabot_system/src/schemas/tf/fabot",
]

HEADING = re.compile(r"^#{3,4} ([A-Za-z_][A-Za-z0-9_]*)$", re.M)
ROBOT_SLOT_CALL = re.compile(r"robot\.([a-z_][a-z0-9_]*)\(\)\s*\.([a-z_][a-z0-9_]*)\s*\(")
ROBOT_ENTRY_CALL = re.compile(
    r"robot\.(?:skills|strategies|services|environments)\(\)\s*\.([a-z_][a-z0-9_]*)\s*\("
)
# `robot._client().resolve(` and similar direct client calls.
ROBOT_CLIENT_CALL = re.compile(r"_client\(\)\s*\.([a-z_][a-z0-9_]*)\s*\(")

# Headings that are concepts or table shorthand rather than a single identifier.
ALLOWED_HEADINGS = {
    "estop", "logs", "metrics", "obs", "events", "configuration", "connection",
    "frames", "services", "environments", "skills", "strategies",
}


def resolve_headers(explicit: str | None) -> list[Path]:
    if explicit:
        return [Path(explicit)]
    return [candidate for candidate in CANDIDATE_ROOTS if candidate.is_dir()]


def index_headers(roots: list[Path]) -> tuple[set[str], set[str]]:
    """Return (callables, type names) harvested from every header under the roots."""
    callables: set[str] = set()
    types: set[str] = set()
    for root in roots:
        if not root.is_dir():
            continue
        for path in root.rglob("*.h*"):
            if path.suffix not in {".hpp", ".h", ".in"}:
                continue
            text = path.read_text(encoding="utf-8", errors="replace")
            callables.update(re.findall(r"([A-Za-z_][A-Za-z0-9_]*)\s*\(", text))
            types.update(
                re.findall(
                    r"\b(?:struct|class|enum class)\s+(?:\[\[[^\]]*\]\]\s*)*"
                    r"([A-Za-z_][A-Za-z0-9_]*)",
                    text,
                )
            )
            types.update(re.findall(r"\busing\s+([A-Za-z_][A-Za-z0-9_]*)\s*=", text))
            # Public data members declared as `type name` or `type name{...}`.
            callables.update(
                re.findall(
                    r"^\s{4}(?:std::[A-Za-z_:<>,\s]+|[A-Za-z_][\w:<>]*)\s+([a-z_][A-Za-z0-9_]*)\s*[{;]",
                    text,
                    re.M,
                )
            )
    return callables, types


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--headers", default=None, help="fabot header root")
    args = parser.parse_args()

    roots = resolve_headers(args.headers)
    if not roots:
        print(
            "cannot find generated C++ headers; pass --headers or build the SDK first",
            file=sys.stderr,
        )
        return 2

    callables, types = index_headers([*roots, *SUPPORT_ROOTS])
    known = callables | types | ALLOWED_HEADINGS

    problems: list[str] = []
    checked = 0
    for lang_dir in sorted((REPO / "docs" / "cpp").iterdir()):
        page_dir = lang_dir / "reference"
        if not page_dir.is_dir():
            continue
        pages = sorted(
            p for p in page_dir.rglob("*") if p.is_file() and p.suffix in {".md", ".mdx"}
        )
        for page in pages:
            text = page.read_text(encoding="utf-8")
            rel = f"{lang_dir.name}/{page.name}"

            for heading in HEADING.findall(text):
                checked += 1
                if heading not in known:
                    problems.append(f"[{rel}] heading '{heading}' not in headers")

            for pattern in (ROBOT_SLOT_CALL, ROBOT_ENTRY_CALL, ROBOT_CLIENT_CALL):
                for match in pattern.finditer(text):
                    name = match.group(match.lastindex)
                    checked += 1
                    if name not in known:
                        problems.append(f"[{rel}] call '{name}()' not in headers")

    if problems:
        print(f"{len(problems)} unresolved C++ API references:")
        for item in problems:
            print("  " + item)
        return 1
    print(f"all {checked} documented C++ API references resolve")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
