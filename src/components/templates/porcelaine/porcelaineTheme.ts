// Porcelaine — blue-and-white porcelain stationery: cobalt brushwork on glazed white,
// with a fine gilt hairline used sparingly.
export { seeded, useBoxSize } from "../envelope/envelopeTheme";

export const PORCELAIN = "#fbfbf9"; // the page: glazed white
export const GLAZE = "#f1f5fa"; // pale blue-white bands
export const MIST = "#dfe7f2";
export const COBALT = "#1f4f8f";
export const COBALT_DEEP = "#14325c";
export const COBALT_SOFT = "#6587ba";
export const INK = "#1c2636";
export const MUTED = "#667287";
export const GILT = "#b39a66";
export const ON_COBALT = "#f3f6fb";
export const ON_COBALT_MUTED = "#c6d3e6";

/** Cool paper grain (a blue-grey tint) as a tiling background image. */
export const glazeGrain = (alpha = 0.3) => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'>
<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/>
<feColorMatrix values='0 0 0 0 0.2  0 0 0 0 0.28  0 0 0 0 0.42  0 0 0 ${alpha} 0'/></filter>
<rect width='160' height='160' filter='url(#n)'/></svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
};

/** A soft glazed-ceramic sheen for plates and tiles. */
export const GLOSS = "radial-gradient(circle at 34% 28%, #ffffff 0%, #f8fafd 42%, #e9eff7 100%)";
