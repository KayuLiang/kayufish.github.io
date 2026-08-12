#!/usr/bin/env python3
"""Lint a governed image prompt for non-pixel workflow and reference metadata."""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

BUILT_IN_PATTERNS = {
    "WORKFLOW_METADATA": re.compile(r"\b(?:visual product contract|governance profile|gate\s*[ab]|style[_ -]?memory|audit run|approval state|handoff status|reviewer)\b", re.I),
    "IDENTIFIER_METADATA": re.compile(r"\b(?:contract|style|metric|trait|evidence|source|review|audit|prompt constraint)[_ -]?id\b|\bREF-[A-Z0-9-]+\b", re.I),
    "PRIORITY_METADATA": re.compile(r"\bP[0-4](?:-[A-Z0-9-]+)?\b", re.I),
    "REFERENCE_INSTRUCTION": re.compile(r"\b(?:reference image|reference\s*#?\d+|based on (?:the )?reference|inspired by)\b|参考图|参考\s*[一二三四五六七八九十0-9]+", re.I),
    "PATH_OR_URL": re.compile(r"(?:https?://|file://|[A-Za-z]:[\\/])", re.I),
    "DIGEST_METADATA": re.compile(r"\bsha-?256\b|\b[a-f0-9]{40,64}\b", re.I),
}


def lint(prompt: str, forbidden: list[str], max_chars: int = 1600, paragraphs: int = 4) -> dict:
    errors: list[dict] = []
    compact = prompt.strip()
    blocks = [part.strip() for part in re.split(r"\r?\n\s*\r?\n", compact) if part.strip()]
    if not compact:
        errors.append({"code": "PROMPT_EMPTY"})
    if len(compact) > max_chars:
        errors.append({"code": "PROMPT_TOO_LONG", "observed": len(compact), "maximum": max_chars})
    if paragraphs and len(blocks) != paragraphs:
        errors.append({"code": "PARAGRAPH_COUNT", "observed": len(blocks), "expected": paragraphs})
    for code, pattern in BUILT_IN_PATTERNS.items():
        matches = sorted({match.group(0) for match in pattern.finditer(compact)})
        if matches:
            errors.append({"code": code, "matches": matches})
    folded = compact.casefold()
    for term in forbidden:
        normalized = term.strip()
        if normalized and normalized.casefold() in folded:
            errors.append({"code": "PROJECT_METADATA_TERM", "term": normalized})
    return {"valid": not errors, "character_count": len(compact), "paragraph_count": len(blocks), "errors": errors}


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("prompt", type=Path)
    parser.add_argument("--forbid", action="append", default=[])
    parser.add_argument("--max-chars", type=int, default=1600)
    parser.add_argument("--paragraphs", type=int, default=4)
    args = parser.parse_args()
    try:
        prompt = args.prompt.read_text(encoding="utf-8")
    except OSError as exc:
        print(json.dumps({"valid": False, "errors": [{"code": "PROMPT_READ_FAILED", "detail": str(exc)}]}, ensure_ascii=False, indent=2))
        return 2
    report = lint(prompt, args.forbid, args.max_chars, args.paragraphs)
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if report["valid"] else 1


if __name__ == "__main__":
    sys.exit(main())
