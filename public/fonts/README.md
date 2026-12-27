# Local font assets

The homepage and navigation wordmarks use [Jost ExtraBold](https://github.com/indestructible-type/Jost) by Owen Earl and the Jost Project Authors. The Latin 800 normal [WOFF2 from Fontsource](https://cdn.jsdelivr.net/npm/@fontsource/jost@5/files/jost-latin-800-normal.woff2) ships with its [SIL Open Font License 1.1](./jost/OFL.txt).

Project captions and the blog heading use [Barlow Condensed ExtraBold](https://github.com/jpt/barlow) by Jeremy Tribby and the Barlow Project Authors. The Latin 800 normal WOFF2 comes from [Fontsource](https://fontsource.org/fonts/barlow-condensed) and ships with its [SIL Open Font License 1.1](./barlow-condensed/OFL.txt). Chinese captions use the site’s bold system sans serif.

Before adding a font:

1. Verify its current web/self-hosting license at the original source.
2. Keep only the required scripts, styles and weights; prefer WOFF2.
3. Add the license or attribution file beside the font files.
4. Declare it with `@font-face` in `src/styles/global.css` and update one of
   the existing `--font-*` role variables.

The separate `src/data/font-catalog.ts` lists design references. Inclusion in that catalog does not imply that a font is installed.

The illustrated Blog posts use the unmodified font files from the 2026 annual draft.

- [Newsreader](https://fontsource.org/fonts/newsreader) is distributed with [SIL OFL 1.1](./newsreader-license.txt).
- [LXGW Neo ZhiSong v1.071](https://github.com/lxgw/LxgwNeoZhiSong/releases/tag/v1.071) is distributed with the [IPA Font License 1.0](./LXGWNeoZhiSong-LICENSE.md).
  To restore the original font, install [IPAmj Mincho](https://moji.or.jp/mojikiban/font/) or [IPAex Mincho](https://moji.or.jp/ipafont/) locally and reload the page. The stylesheet checks these local fonts first.
