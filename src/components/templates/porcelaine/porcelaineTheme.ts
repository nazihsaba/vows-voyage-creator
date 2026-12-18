// Porcelaine — celadon-glazed porcelain with gilt rims: warm ivory paper, sage brushwork,
// champagne gold used for rims, rules and ribbon, and one deep evergreen band.
export { seeded, useBoxSize } from "../envelope/envelopeTheme";

export const IVORY = "#fbf8f2"; // the page
export const PAPER = "#fffdf9"; // cards
export const CREAM = "#f5efe4"; // soft warm bands
export const SAGE_MIST = "#edefe6"; // a pale celadon wash
export const SAGE = "#5b7256"; // accents and small labels
export const SAGE_SOFT = "#a9b5a1"; // hairlines
export const EVERGREEN = "#2f4135"; // titles and the one deep band
export const EVERGREEN_DEEP = "#243329";
export const GOLD = "#b39460"; // rims, rules, ornaments
export const GOLD_DEEP = "#977741"; // gold that has to read as text
export const GOLD_LIGHT = "#e3d2a8";
export const INK = "#2f332d";
export const MUTED = "#7b7b6f";
export const ON_DARK = "#f7f2e8";
export const ON_DARK_MUTED = "#cdd3c3";

/** Champagne gold leaf, for fills and text clipped to it. */
export const GOLD_FOIL = "linear-gradient(105deg, #9a7a43 0%, #c9ab72 22%, #f1e2bb 40%, #cfb07a 55%, #a5854c 78%, #d8bf8b 100%)";

/** Warm paper grain as a tiling background image. */
export const glazeGrain = (alpha = 0.3) => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'>
<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/>
<feColorMatrix values='0 0 0 0 0.42  0 0 0 0 0.38  0 0 0 0 0.3  0 0 0 ${alpha} 0'/></filter>
<rect width='160' height='160' filter='url(#n)'/></svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
};

/** A soft glazed-ceramic sheen for plates and tiles. */
export const GLOSS = "radial-gradient(circle at 34% 28%, #ffffff 0%, #fcfaf5 44%, #efeadf 100%)";
