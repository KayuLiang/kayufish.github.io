"""Rebuild the reading-font subset used by photo-roll articles.

Usage:
    python scripts/subset-reading-font.py [source.ttf]

The site serves public/fonts/LXGWNeoZhiSong.woff2, a subset covering every
character used in src/content/blog plus common ASCII/CJK punctuation. Rerun
this after adding new characters to blog posts; the source TTF is only needed
for regenerating the subset (download LXGW Neo ZhiSong from its GitHub repo).
"""

import glob
import os
import sys

from fontTools import subset

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BLOG_GLOBS = (
    os.path.join(ROOT, "src/content/blog/*.md"),
    os.path.join(ROOT, "src/content/blog/*.mdx"),
)
OUTPUT = os.path.join(ROOT, "public/fonts/LXGWNeoZhiSong.woff2")


def collect_chars() -> str:
    chars = {chr(c) for c in range(0x20, 0x7F)}
    chars.update(chr(c) for c in range(0x2000, 0x2070))
    chars.update(chr(c) for c in range(0x3000, 0x3040))
    chars.update(chr(c) for c in range(0xFF00, 0xFFF0))
    for pattern in BLOG_GLOBS:
        for path in glob.glob(pattern):
            with open(path, encoding="utf-8") as source:
                chars.update(source.read())
    chars.difference_update("\n\r\t")
    return "".join(sorted(chars))


def main() -> None:
    source = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "LXGWNeoZhiSong.ttf")
    if not os.path.exists(source):
        raise SystemExit(f"Source font not found: {source}")
    subset.main([
        source,
        f"--text={collect_chars()}",
        f"--output-file={OUTPUT}",
        "--flavor=woff2",
        "--layout-features=*",
        "--no-hinting",
        "--desubroutinize",
    ])
    print(f"Wrote {OUTPUT} ({os.path.getsize(OUTPUT) // 1024} KB)")


if __name__ == "__main__":
    main()