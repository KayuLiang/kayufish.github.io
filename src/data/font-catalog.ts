export const FONT_CATALOG_SOURCE = {
  name: "ignoredone Font Lab",
  url: "https://www.ignoredone.space/index.php/fontlab/",
  checkedAt: "2026-08-06",
} as const;

export const FONT_CATEGORY_LABELS = {
  "sans-serif-zh": "中文无衬线体",
  "serif-zh": "中文衬线体",
  pixel: "像素体",
  typewriter: "打字机体",
  script: "花体",
  handwritten: "英文手写体",
  "sans-serif-en": "英文无衬线体",
  "sans-serif-en-flat": "英文无衬线体－扁平",
  "sans-serif-en-condensed": "英文无衬线体－窄体",
  "serif-en": "英文衬线体",
  "serif-en-condensed": "英文衬线体－窄体",
} as const;

export type FontCategory = keyof typeof FONT_CATEGORY_LABELS;

export type FontCatalogEntry = {
  displayName: string;
  family: string;
  category: FontCategory;
  weights: readonly number[];
  source: string | null;
};

/**
 * A project-local index of ignoredone's Font Lab, not bundled font software.
 * Before use, verify the current license, available files, glyph coverage and
 * real weight names at `source`. A null source means the reference page did not
 * expose a working download link when checked.
 */
export const FONT_CATALOG = [
  { displayName: "Outfit", family: "Outfit", category: "sans-serif-en", weights: [300, 400, 600, 800], source: null },
  { displayName: "Satoshi", family: "Satoshi", category: "sans-serif-en", weights: [300, 400, 600, 800], source: "https://fontshare.com/fonts/satoshi" },
  { displayName: "Google Sans Flex", family: "Google Sans Flex", category: "sans-serif-en", weights: [300, 400, 600, 800], source: null },
  { displayName: "Cal Sans", family: "Cal Sans", category: "sans-serif-en", weights: [400], source: "https://fonts.google.com/specimen/Cal+Sans" },
  { displayName: "AlibabaPuHuiTi", family: "AlibabaPuHuiTi", category: "sans-serif-zh", weights: [300, 400, 600, 800], source: "https://www.alibabafonts.com/#/more" },
  { displayName: "AlimamaShuHeiTi", family: "AlimamaShuHeiTi", category: "sans-serif-zh", weights: [300, 400, 600, 800], source: "https://www.alibabafonts.com/#/more" },
  { displayName: "AlimamaFangYuanTi", family: "AlimamaFangYuanTi", category: "sans-serif-zh", weights: [300, 400, 600, 800], source: "https://www.alibabafonts.com/#/more" },
  { displayName: "MiSans", family: "MiSans", category: "sans-serif-zh", weights: [300, 400, 600, 800], source: "https://hyperos.mi.com/font/download" },
  { displayName: "HarmonyOS Sans", family: "HarmonyOS Sans", category: "sans-serif-zh", weights: [300, 400, 600, 800], source: "https://developer.huawei.com/consumer/cn/design/resource-V1/" },
  { displayName: "京華老宋体 v3.0", family: "京華老宋体v3.0", category: "serif-zh", weights: [], source: null },
  { displayName: "exmouth", family: "exmouth", category: "script", weights: [], source: "https://www.dafont.com/exmouth.font" },
  { displayName: "Pinyon Script", family: "Pinyon Script", category: "script", weights: [400], source: "https://fonts.google.com/specimen/Pinyon+Script" },
  { displayName: "Great Vibes", family: "Great Vibes", category: "script", weights: [400], source: "https://fonts.google.com/specimen/Great+Vibes" },
  { displayName: "Another Typewriter", family: "Another Typewriter", category: "typewriter", weights: [400], source: "https://www.dafont.com/another-typewriter.font" },
  { displayName: "Veteran Typewriter", family: "Veteran Typewriter", category: "typewriter", weights: [400], source: "https://www.dafont.com/veteran-typewriter.font" },
  { displayName: "Moms typewriter", family: "Moms typewriter", category: "typewriter", weights: [400], source: null },
  { displayName: "Underwood Champion", family: "Underwood Champion", category: "typewriter", weights: [400], source: "https://www.dafont.com/underwood-champion.font" },
  { displayName: "Vincente", family: "Vincente", category: "serif-en-condensed", weights: [300, 600, 800], source: "https://ci.maisfontes.com/vincente-bold.font" },
  { displayName: "Imbue", family: "Imbue", category: "serif-en-condensed", weights: [400], source: "https://fonts.google.com/specimen/Imbue" },
  { displayName: "Voga Medium", family: "Voga Medium", category: "serif-en-condensed", weights: [400], source: null },
  { displayName: "Abril Fatface", family: "Abril Fatface", category: "serif-en", weights: [400], source: "https://fonts.google.com/specimen/Abril+Fatface" },
  { displayName: "Playfair Display", family: "Playfair Display", category: "serif-en", weights: [], source: "https://fonts.google.com/specimen/Playfair+Display" },
  { displayName: "Gloock", family: "Gloock", category: "serif-en", weights: [400], source: "https://fonts.google.com/specimen/Gloock" },
  { displayName: "Libre Baskerville", family: "Libre Baskerville", category: "serif-en", weights: [400], source: "https://fonts.google.com/specimen/Libre+Baskerville" },
  { displayName: "Butler", family: "Butler", category: "serif-en", weights: [300, 400, 600, 800], source: "https://www.dafont.com/butler.font" },
  { displayName: "Bitcount Prop Single", family: "Bitcount Prop Single", category: "pixel", weights: [400], source: "https://fonts.google.com/specimen/Bitcount+Prop+Single" },
  { displayName: "Doto", family: "Doto", category: "pixel", weights: [400], source: "https://fonts.google.com/specimen/Doto" },
  { displayName: "Jersey 20", family: "Jersey 20", category: "pixel", weights: [400], source: "https://fonts.google.com/specimen/Jersey+20" },
  { displayName: "思源宋体", family: "Noto Serif SC", category: "serif-zh", weights: [400], source: null },
  { displayName: "Pixel Digivolve", family: "Pixel-Digivolve", category: "pixel", weights: [400], source: "https://www.dafont.com/pixel-digivolve.font" },
  { displayName: "Hanson Bold", family: "Hanson Bold", category: "sans-serif-en-flat", weights: [400], source: "https://www.behance.net/gallery/78164191/HANSON-BOLD-(FREE-FONT)" },
  { displayName: "Press Start 2P", family: "Press Start 2P", category: "pixel", weights: [300, 400, 600, 800], source: "https://www.dafont.com/press-start-2p.font" },
  { displayName: "Upheaval TT", family: "Upheaval TT", category: "pixel", weights: [300, 600, 800], source: "https://www.1001fonts.com/upheaval-tt-brk-font.html" },
  { displayName: "Ade Display", family: "Ade Display", category: "serif-en", weights: [300, 400, 600, 800], source: "https://fontesk.com/ade-display-font/" },
  { displayName: "Akira Expanded", family: "Akira Expanded", category: "sans-serif-en-flat", weights: [300, 400, 600, 800], source: "https://www.dafont.com/akira-expanded.font" },
  { displayName: "Clash Display", family: "Clash Display", category: "sans-serif-en-flat", weights: [300, 400, 600, 900], source: "https://fontshare.com/fonts/clash-display" },
  { displayName: "Bigger Display", family: "Bigger Display", category: "sans-serif-en-condensed", weights: [300, 400, 600, 800], source: "https://fontesk.com/bigger-display-font/" },
  { displayName: "Bebas Neue", family: "Bebas Neue", category: "sans-serif-en-condensed", weights: [400], source: null },
  { displayName: "Morganite", family: "Morganite", category: "sans-serif-en-condensed", weights: [300, 400, 600, 800], source: "https://www.behance.net/gallery/66748265/Morganite-Free-Typeface-18-Styles" },
] as const satisfies readonly FontCatalogEntry[];

export const FONT_ROLE_SHORTLIST = {
  uiChinese: ["MiSans", "HarmonyOS Sans", "AlibabaPuHuiTi"],
  displaySans: ["Satoshi", "Clash Display", "Outfit", "Cal Sans"],
  editorialSerif: ["Noto Serif SC", "Playfair Display", "Gloock", "Libre Baskerville"],
  condensed: ["Bebas Neue", "Morganite", "Bigger Display", "Imbue"],
  script: ["Pinyon Script", "Great Vibes", "exmouth"],
  pixel: ["Doto", "Jersey 20", "Press Start 2P", "Pixel-Digivolve"],
  typewriter: ["Another Typewriter", "Veteran Typewriter", "Underwood Champion"],
} as const;
