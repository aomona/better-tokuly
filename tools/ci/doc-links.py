#!/usr/bin/env python3
"""Fails when a documentation link points at nothing.

In every tracked `*.md`: a relative link `[text](path#anchor)` resolves from the file it is in, and the
anchor is a heading of the target (GitHub's slug rules).

In every tracked text file, code comments and workflows included: a path to a Markdown file under `docs/`
(`docs/domains/chat.md#events`) exists, and so does its anchor.

Third-party text that must stay verbatim (licences, vendored fixtures) is skipped.

    tools/ci/doc-links.py
"""

import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SKIP = ("LICENSE", "NOTICE.md", "/fixtures/", "/wpt/", "activitystreams")
LINK = re.compile(r"(?<!!)\[[^\]]*\]\(([^)\s]+)\)")
DOC_PATH = re.compile(r"\bdocs/[\w./-]+?\.md(?:#[\w-]+)?")
FENCE = re.compile(r"^\s*(```|~~~)")
SCHEME = re.compile(r"[a-z][a-z0-9+.-]*:|//")


def tracked():
    out = subprocess.run(["git", "ls-files", "-z"], cwd=ROOT, capture_output=True, check=True).stdout
    return [Path(p) for p in out.decode().split("\0") if p and not any(s in p for s in SKIP)]


def read(path):
    try:
        return (ROOT / path).read_text(encoding="utf-8")
    except (UnicodeDecodeError, OSError):
        return None


def slug(heading):
    text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", heading.strip().lower()).replace("`", "")
    return re.sub(r"[^\w\- ]", "", text).replace(" ", "-")


_anchors = {}


def anchors(path):
    """The anchors of a Markdown file's headings (outside code fences)."""
    if path not in _anchors:
        found, seen, fenced = set(), {}, False
        for line in (read(path) or "").splitlines():
            if FENCE.match(line):
                fenced = not fenced
            m = None if fenced else re.match(r"#{1,6}\s+(.+?)\s*#*$", line)
            if m:
                s = slug(m.group(1))
                n = seen.get(s, 0)
                seen[s] = n + 1
                found.add(s if n == 0 else f"{s}-{n}")
        _anchors[path] = found
    return _anchors[path]


def problem(source, line_no, target, file, anchor):
    """What is wrong with a link to `file#anchor` (repo-relative), or None."""
    if not (ROOT / file).exists():
        return f"{source}:{line_no}: {target}: no such file"
    if anchor and file.suffix == ".md" and anchor not in anchors(file):
        return f"{source}:{line_no}: {target}: no heading #{anchor} in {file}"
    return None


def main():
    problems = []
    for path in tracked():
        text = read(path)
        if text is None:
            continue
        markdown = path.suffix == ".md"
        fenced = False
        for n, line in enumerate(text.splitlines(), 1):
            links = []
            if markdown:
                fenced ^= bool(FENCE.match(line))
                if not fenced:
                    links = [m.group(1) for m in LINK.finditer(line)]
            for target in links:
                if SCHEME.match(target):
                    continue
                file, _, anchor = target.partition("#")
                resolved = path if not file else (ROOT / path).parent / file
                try:
                    resolved = resolved.resolve().relative_to(ROOT)
                except ValueError:
                    problems.append(f"{path}:{n}: {target}: leaves the repository")
                    continue
                problems.append(problem(path, n, target, resolved, anchor))
            for m in DOC_PATH.finditer(line):
                if f"]({m.group(0)}" in line:
                    continue  # a link target: resolved from the file above
                file, _, anchor = m.group(0).partition("#")
                problems.append(problem(path, n, m.group(0), Path(file), anchor))
    problems = [p for p in problems if p]
    for p in problems:
        print(p, file=sys.stderr)
    if problems:
        print(f"\n{len(problems)} broken link(s)", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
