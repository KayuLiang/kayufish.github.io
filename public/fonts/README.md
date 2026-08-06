# Local font assets

This folder is reserved for font files selected from `src/data/font-catalog.ts`.

Before adding a font:

1. Verify its current web/self-hosting license at the original source.
2. Keep only the required scripts, styles and weights; prefer WOFF2.
3. Add the license or attribution file beside the font files.
4. Declare it with `@font-face` in `src/styles/global.css` and update one of
   the existing `--font-*` role variables.

The catalog is a reference index only. No third-party font software is bundled
in the repository yet.
