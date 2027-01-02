#!/usr/bin/env python3
"""Fail on an en-dash under the given directory (papers/RULES.md); em-dash and emoji are the root guard's job."""

from __future__ import annotations

import sys
from pathlib import Path

SKIP_SUFFIX = {
    ".lock",
    ".pdf",
    ".png",
    ".jpg",
    ".jpeg",
    ".gif",
    ".ico",
    ".woff",
    ".woff2",
    ".zip",
    ".bib",
}
PRUNE = {"node_modules", ".venv", "__pycache__", "build", "dist", "target"}


def scan(root: Path) -> tuple[int, list[str]]:
    """(files read, offending lines) under `root`."""
    count, bad = 0, []
    for path in sorted(root.rglob("*")):
        if (
            not path.is_file()
            or path.suffix.lower() in SKIP_SUFFIX
            or PRUNE & set(path.relative_to(root).parts)
        ):
            continue
        try:
            text = path.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        count += 1
        bad += [
            f"{path}:{n}: en-dash (U+2013); use a plain ASCII hyphen"
            for n, line in enumerate(text.splitlines(), 1)
            if "\u2013" in line
        ]
    return count, bad


def main(argv: list[str]) -> int:
    if len(argv) != 1:
        print("usage: check_en_dash.py <directory>", file=sys.stderr)
        return 2
    count, bad = scan(Path(argv[0]))
    print(
        *(f"::error::{m}" for m in bad),
        f"en-dash: scanned {count} files, {len(bad)} violations",
        sep="\n",
    )
    return 1 if bad or not count else 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
