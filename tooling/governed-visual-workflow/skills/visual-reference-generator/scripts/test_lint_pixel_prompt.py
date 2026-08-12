#!/usr/bin/env python3

from lint_pixel_prompt import lint

GOOD = """16:9 desktop canvas, warm white field, three aligned columns, generous outer margins.

Shallow rectangular panels with small corner radii; one strong title block anchors the upper left.

Dark navy structure, restrained orange accents, cream surfaces, sparse yellow and red status dots.

Flat even light, crisp edges, no heavy shadows, no excessive dark area, no ornamental clutter."""


def main():
    assert lint(GOOD, ["LayoutLab", "gc-sample"])["valid"]
    assert not lint(GOOD + "\n\nUse reference 3.", [])["valid"]
    assert not lint(GOOD.replace("three aligned columns", "Visual Product Contract three columns"), [])["valid"]
    assert not lint(GOOD.replace("warm white field", "LayoutLab warm white field"), ["LayoutLab"])["valid"]
    assert not lint("x" * 1601, [], paragraphs=0)["valid"]
    assert not lint("one paragraph", [])["valid"]
    print("6 pixel-prompt lint tests passed")


if __name__ == "__main__":
    main()
