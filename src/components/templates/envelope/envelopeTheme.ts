import { useEffect, useRef, useState } from "react";

/** Colours and small helpers shared by the Envelope Ivory template's pieces. */

// ---------- Palette ----------
export const IVORY = "#fbf7f1";
export const PAPER = "#fffdf9";
export const LINEN = "#f4ece2";
export const WINE = "#6b1e2b";
export const WINE_DEEP = "#4a1320";
export const WINE_SOFT = "#8c3a47";
export const BLUSH = "#ecd8d0";
export const GOLD = "#b8976a";
export const GOLD_LIGHT = "#e6d2ab";
export const INK = "#3b2a2a";
export const MUTED = "#7f6e69";
export const ON_WINE = "#f6ebe3";
export const ON_WINE_MUTED = "#e2c9bf";

/** Measures an element (width and height), updating on resize. */
export function useBoxSize<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

/** Small seeded random numbers, so the torn edges look the same on every render. */
export const seeded = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Fine paper grain as a tiling background image. */
export const paperGrain = (alpha = 0.35) => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'>
<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/>
<feColorMatrix values='0 0 0 0 0.42  0 0 0 0 0.3  0 0 0 0 0.26  0 0 0 ${alpha} 0'/></filter>
<rect width='160' height='160' filter='url(#n)'/></svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
};

/** The envelope liner: small gold four-petal flowers on a lattice. */
export const linerPattern = () => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='26' height='26' viewBox='0 0 26 26'>
<g fill='none' stroke='%23e6d2ab' stroke-opacity='0.42' stroke-width='0.7'>
<path d='M13 9.2c1.4 1.6 1.4 2.2 0 3.8c-1.4-1.6-1.4-2.2 0-3.8zM13 13c1.4 1.6 1.4 2.2 0 3.8c-1.4-1.6-1.4-2.2 0-3.8zM9.2 13c1.6-1.4 2.2-1.4 3.8 0c-1.6 1.4-2.2 1.4-3.8 0zM13 13c1.6-1.4 2.2-1.4 3.8 0c-1.6 1.4-2.2 1.4-3.8 0z'/>
<path d='M0 0l26 26M26 0L0 26' stroke-opacity='0.16'/>
</g></svg>`;
  return `url("data:image/svg+xml;utf8,${svg.replace(/\n/g, "")}")`;
};

/** Outline of the arched card, inset by d (the top is a half circle). */
export const archPath = (w: number, h: number, d: number) => {
  const r = w / 2;
  return `M${d} ${h - d} V${r} A${r - d} ${r - d} 0 0 1 ${w - d} ${r} V${h - d} Z`;
};

