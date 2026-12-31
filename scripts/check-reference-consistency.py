#!/usr/bin/env python3
"""Check structural consistency across all Reference docs (Python & C++, zh & en).

Validates:
  1. Frontmatter completeness (title, status, description, owner, updated) and title == H1.
  2. Track title parity between python and cpp for every reference page in the same locale.
  3. Entity .mdx page skeleton: required ApiHeader + Mermaid diagram, canonical H2 names/order,
     and canonical 5-column API Quick Index headers.
  4. _meta.json parity and coverage for reference/, reference/skills/, and reference/services/.
  5. Relative links inside reference/ resolve in the assembled docs tree and never self-link.

Usage:
    python3 -I scripts/check-reference-consistency.py
"""

from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
TRACKS = ("python", "cpp")
LANGS = ("zh", "en")
PAGE_SUFFIXES = {".md", ".mdx"}
REQUIRED_FM = ("title", "status", "description", "owner", "updated")
MIGRATION_EXEMPT = {"teleop.mdx", "services/orbbec_sdk_ros2.mdx"}

CANONICAL_H2 = {
    "zh": {
        "without_props": [
            "核心概念与工作模型",
            "快速上手",
            "API 速查索引",
            "方法",
            "数据通道",
            "事件",
            "数据类型与枚举",
            "状态、故障与资源并发",
            "相关",
        ],
        "with_props": [
            "核心概念与工作模型",
            "快速上手",
            "API 速查索引",
            "代理属性",
            "方法",
            "数据通道",
            "事件",
            "数据类型与枚举",
            "状态、故障与资源并发",
            "相关",
        ],
    },
    "en": {
        "without_props": [
            "Core Concepts & Working Model",
            "Quick Start",
            "API Quick Index",
            "Methods",
            "Channels",
            "Events",
            "Types & Enums",
            "Status, Faults & Resources",
            "See Also",
        ],
        "with_props": [
            "Core Concepts & Working Model",
            "Quick Start",
            "API Quick Index",
            "Proxy Properties",
            "Methods",
            "Channels",
            "Events",
            "Types & Enums",
            "Status, Faults & Resources",
            "See Also",
        ],
    },
}

CANONICAL_INDEX_HEADER = {
    "zh": "入口 | 类型 | 默认超时 | 资源锁 | 说明",
    "en": "Entry | Kind | Default Timeout | Resource | Description",
}


def parse_doc(path: Path) -> dict:
    text = path.read_text(encoding="utf-8")
    lines = text.splitlines()
    fm: dict[str, str] = {}
    body_start = 0
    if lines and lines[0].strip() == "---":
        for i in range(1, len(lines)):
            if lines[i].strip() == "---":
                body_start = i + 1
                break
            if ":" in lines[i]:
                k, v = lines[i].split(":", 1)
                fm[k.strip()] = v.strip().strip('"').strip("'")
    body_lines = lines[body_start:]
    in_code = False
    h1: list[str] = []
    h2: list[str] = []
    for line in body_lines:
        s = line.strip()
        if s.startswith("```"):
            in_code = not in_code
            continue
        if in_code:
            continue
        if line.startswith("# "):
            h1.append(line[2:].strip())
        elif line.startswith("## "):
            h2.append(line[3:].strip())
    return {
        "text": text,
        "body": "\n".join(body_lines),
        "fm": fm,
        "h1": h1,
        "h2": h2,
    }


def resolve_assembled_target(track: str, lang: str, rel_page: str, url: str) -> Path | None:
    """Resolve a relative markdown link as if inside .docs-root/<lang>/<track>/reference/..."""
    clean = url.split("#", 1)[0].split("?", 1)[0]
    if not clean or clean.startswith(("http://", "https://", "mailto:", "/")):
        return None
    # Virtual path under <lang>/
    virt_dir = Path(track) / "reference" / Path(rel_page).parent
    norm = Path(os.path.normpath(str(virt_dir / clean)))
    parts = norm.parts
    if not parts:
        return None
    if parts[0] in ("python", "cpp"):
        target_base = REPO / "docs" / parts[0] / lang / Path(*parts[1:])
    else:
        # Shared common tree (e.g. robot-system/..., getting-started/...)
        target_base = REPO / "docs" / "common" / lang / norm
    return target_base


def target_exists(target_base: Path) -> bool:
    if target_base.is_file():
        return True
    if target_base.suffix == ".md" and target_base.with_suffix(".mdx").is_file():
        return True
    if target_base.suffix == "" and (
        target_base.with_suffix(".md").is_file()
        or target_base.with_suffix(".mdx").is_file()
        or (target_base / "index.md").is_file()
        or (target_base / "index.mdx").is_file()
    ):
        return True
    return False


def meta_entries(meta_path: Path) -> tuple[list[str], list[str], list[str]]:
    data = json.loads(meta_path.read_text(encoding="utf-8"))
    files: list[str] = []
    dirs: list[str] = []
    headers: list[str] = []
    for item in data:
        if isinstance(item, str):
            files.append(item)
        elif isinstance(item, dict):
            t = item.get("type")
            if t == "dir":
                dirs.append(item["name"])
            elif t == "section-header":
                headers.append(item["label"])
            elif t == "file":
                files.append(item["name"])
    return files, dirs, headers


def main() -> int:
    problems: list[str] = []
    titles_by_lang: dict[str, dict[str, dict[str, str]]] = {
        lang: {"python": {}, "cpp": {}} for lang in LANGS
    }
    page_count = 0

    for lang in LANGS:
        for track in TRACKS:
            ref_dir = REPO / "docs" / track / lang / "reference"
            for path in sorted(ref_dir.rglob("*")):
                if not path.is_file() or path.suffix not in PAGE_SUFFIXES:
                    continue
                page_count += 1
                rel = path.relative_to(ref_dir).as_posix()
                tag = f"{track}/{lang}/reference/{rel}"
                doc = parse_doc(path)
                fm = doc["fm"]

                # 1. Frontmatter completeness + title == H1
                for key in REQUIRED_FM:
                    if not fm.get(key):
                        problems.append(f"[{tag}] missing frontmatter field '{key}'")
                if len(doc["h1"]) != 1:
                    problems.append(f"[{tag}] expected 1 H1 heading, found {len(doc['h1'])}")
                elif fm.get("title") and fm["title"] != doc["h1"][0]:
                    problems.append(
                        f"[{tag}] frontmatter title {fm['title']!r} != H1 {doc['h1'][0]!r}"
                    )
                if fm.get("title"):
                    titles_by_lang[lang][track][rel] = fm["title"]

                # 2. Entity .mdx skeleton checks
                if path.suffix == ".mdx" and rel not in MIGRATION_EXEMPT:
                    allowed = CANONICAL_H2[lang].values()
                    if doc["h2"] not in allowed:
                        problems.append(f"[{tag}] non-canonical H2 structure: {doc['h2']}")
                    if "<ApiHeader" not in doc["body"]:
                        problems.append(f"[{tag}] missing <ApiHeader />")
                    if "```mermaid" not in doc["body"]:
                        problems.append(f"[{tag}] missing mermaid flowchart")
                    idx_h = "API 速查索引" if lang == "zh" else "API Quick Index"
                    m = re.search(
                        rf"^## {re.escape(idx_h)}\n([\s\S]*?)(?=^## |\Z)",
                        doc["body"],
                        re.M,
                    )
                    if m:
                        for hdr in re.findall(r"^\|(.+)\|\n\|[-| :]+\|", m.group(1), re.M):
                            if hdr.strip() != CANONICAL_INDEX_HEADER[lang]:
                                problems.append(
                                    f"[{tag}] non-canonical API index header: | {hdr.strip()} |"
                                )

                # 3. Relative links & self-link check
                self_virtual = REPO / "docs" / track / lang / "reference" / rel
                in_code = False
                for line in doc["body"].splitlines():
                    if line.lstrip().startswith("```"):
                        in_code = not in_code
                        continue
                    if in_code:
                        continue
                    for m in re.finditer(r"\[[^\]]+\]\(([^)]+)\)", line):
                        url = m.group(1).strip()
                        if url.startswith("#"):
                            continue
                        target = resolve_assembled_target(track, lang, rel, url)
                        if target is None:
                            continue
                        if not target_exists(target):
                            problems.append(f"[{tag}] broken relative link: {url}")
                        elif "#" not in url and (
                            target == self_virtual
                            or (
                                target.suffix == ".md"
                                and target.with_suffix(".mdx") == self_virtual
                            )
                        ):
                            problems.append(f"[{tag}] self-referential link: {url}")

        # 4. Track title parity (python vs cpp in same locale)
        for rel in sorted(titles_by_lang[lang]["python"]):
            pt = titles_by_lang[lang]["python"].get(rel)
            ct = titles_by_lang[lang]["cpp"].get(rel)
            if pt != ct:
                problems.append(
                    f"[{lang}] title mismatch on reference/{rel}: python={pt!r} vs cpp={ct!r}"
                )

        # 5. _meta.json parity & directory coverage
        for subdir in ("", "skills", "services"):
            py_meta = REPO / "docs/python" / lang / "reference" / subdir / "_meta.json"
            cpp_meta = REPO / "docs/cpp" / lang / "reference" / subdir / "_meta.json"
            if py_meta.read_text(encoding="utf-8") != cpp_meta.read_text(encoding="utf-8"):
                problems.append(
                    f"[{lang}] _meta.json differs between python and cpp in reference/{subdir}"
                )
            for track in TRACKS:
                d = REPO / "docs" / track / lang / "reference" / subdir
                files, dirs, _ = meta_entries(d / "_meta.json")
                actual_files = sorted(
                    p.stem for p in d.iterdir() if p.is_file() and p.suffix in PAGE_SUFFIXES
                )
                actual_dirs = sorted(p.name for p in d.iterdir() if p.is_dir())
                if sorted(files) != actual_files:
                    problems.append(
                        f"[{track}/{lang}/reference/{subdir}] _meta.json files {sorted(files)} "
                        f"!= disk {actual_files}"
                    )
                if sorted(dirs) != actual_dirs:
                    problems.append(
                        f"[{track}/{lang}/reference/{subdir}] _meta.json dirs {sorted(dirs)} "
                        f"!= disk {actual_dirs}"
                    )

    # 6. zh vs en _meta.json structural parity (same file/dir sequence and header count)
    for subdir in ("", "skills", "services"):
        zh_f, zh_d, zh_h = meta_entries(REPO / "docs/python/zh/reference" / subdir / "_meta.json")
        en_f, en_d, en_h = meta_entries(REPO / "docs/python/en/reference" / subdir / "_meta.json")
        if zh_f != en_f or zh_d != en_d or len(zh_h) != len(en_h):
            problems.append(
                f"[zh vs en] _meta.json order/structure mismatch in reference/{subdir}"
            )

    if problems:
        print(f"{len(problems)} reference consistency problem(s):")
        for item in problems:
            print("  " + item)
        return 1

    print(f"all {page_count} reference pages pass consistency checks")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
