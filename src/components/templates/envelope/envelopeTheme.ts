import { useEffect, useRef, useState } from "react";

/** Colours and small helpers shared by the Envelope Ivory template's pieces. */

// ---------- Palette: olive grove on handmade ivory paper ----------
export const IVORY = "#faf7ef";
export const PAPER = "#fffdf7";
export const LINEN = "#f0ede0";
export const OLIVE = "#566033";
export const OLIVE_DEEP = "#3f4626";
export const OLIVE_SOFT = "#7b8452";
export const SAGE = "#a9ad88";
export const SAGE_LIGHT = "#e3e4d1";
export const GOLD = "#b39461";
export const GOLD_LIGHT = "#e3d3a8";
/** Gold dark enough to read as small text on ivory. */
export const GOLD_INK = "#846a3a";
export const INK = "#33362a";
export const MUTED = "#6b6c5f";
export const ON_OLIVE = "#f4f1e4";
export const ON_OLIVE_MUTED = "#e2e0cc";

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

/** Small seeded random numbers, so hand-made edges look the same on every render. */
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
<feColorMatrix values='0 0 0 0 0.33  0 0 0 0 0.35  0 0 0 0 0.24  0 0 0 ${alpha} 0'/></filter>
<rect width='160' height='160' filter='url(#n)'/></svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
};

/** The envelope liner: small gold olive leaves scattered on olive. */
export const linerPattern = () => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='34' height='34' viewBox='0 0 34 34'>
<g fill='%23e3d3a8' fill-opacity='0.34'>
<path d='M8 10c3-4 7-5 10-4c-2 3-6 5-10 4z'/>
<path d='M25 27c-3 1-6 0-8-3c3-1 6 0 8 3z'/>
</g>
<g fill='none' stroke='%23e3d3a8' stroke-opacity='0.3' stroke-width='0.6'><path d='M7 11c4-1 8-3 11-5M17 24c3 0 6 1 8 3'/></g>
<circle cx='27' cy='9' r='1' fill='%23e3d3a8' fill-opacity='0.4'/>
<circle cx='9' cy='26' r='0.8' fill='%23e3d3a8' fill-opacity='0.3'/>
</svg>`;
  return `url("data:image/svg+xml;utf8,${svg.replace(/\n/g, "")}")`;
};

/**
 * A rectangle with a rough, hand-torn deckle edge (as on cotton paper), as an SVG path.
 * `w` and `h` are in px; `rough` is how far the edge wanders.
 */
export const decklePath = (w: number, h: number, seed = 5, rough = 1.6) => {
  const rand = seeded(seed);
  const edge = (len: number, at: (t: number, off: number) => [number, number]) => {
    const pts: string[] = [];
    let t = 0;
    while (t < len) {
      const off = (rand() - 0.5) * rough * 2 + Math.sin(t / 23 + seed) * rough * 0.6;
      const [x, y] = at(t, off);
      pts.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
      t += 3 + rand() * 4;
    }
    return pts;
  };
  const top = edge(w, (t, o) => [t, o + rough]);
  const right = edge(h, (t, o) => [w - rough + o, t]);
  const bottom = edge(w, (t, o) => [w - t, h - rough + o]);
  const left = edge(h, (t, o) => [rough + o, h - t]);
  return `M${[...top, ...right, ...bottom, ...left].join(" L")} Z`;
};

/** Writes a date out in words, as on formal stationery (English only). */
const ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty"];
const ORD: Record<string, string> = { one: "first", two: "second", three: "third", five: "fifth", eight: "eighth", nine: "ninth", twelve: "twelfth", twenty: "twentieth", thirty: "thirtieth" };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const words = (n: number): string => {
  if (n < 20) return ONES[n];
  const t = TENS[Math.floor(n / 10)];
  return n % 10 ? `${t}-${ONES[n % 10]}` : t;
};
const ordinal = (n: number) => {
  const w = words(n);
  const parts = w.split("-");
  const last = parts.pop() as string;
  const ord = ORD[last] || (last.endsWith("y") ? `${last.slice(0, -1)}ieth` : `${last}th`);
  return [...parts, ord].join("-");
};
const yearWords = (y: number) => {
  const rest = y % 1000;
  const thousands = Math.floor(y / 1000);
  if (y >= 2000 && y < 2100) return `two thousand${rest ? ` ${words(rest)}` : ""}`;
  return `${words(thousands)} thousand ${words(rest)}`.trim();
};

export const spelledDate = (date: Date, time?: string | null) => {
  const day = `${WEEKDAYS[date.getDay()]}, the ${ordinal(date.getDate())} of ${MONTHS[date.getMonth()]}`;
  const year = yearWords(date.getFullYear());
  let at = "";
  const m = /^(\d{1,2}):(\d{2})/.exec(time || "");
  if (m) {
    const hh = Number(m[1]);
    const mm = Number(m[2]);
    if (hh === 0 && mm === 0) at = "at midnight";
    else if (hh === 12 && mm === 0) at = "at twelve noon";
    else {
      const period = hh < 12 ? (hh < 5 ? "at night" : "in the morning") : hh < 17 ? "in the afternoon" : hh < 21 ? "in the evening" : "at night";
      const h12 = (h: number) => (h % 12 === 0 ? 12 : h % 12);
      let clock: string;
      if (mm === 0) clock = `${words(h12(hh))} o'clock`;
      else if (mm === 30) clock = `half past ${words(h12(hh))}`;
      else if (mm === 15) clock = `a quarter past ${words(h12(hh))}`;
      else if (mm === 45) clock = `a quarter to ${words(h12(hh + 1))}`;
      else clock = `${words(h12(hh))} ${mm < 10 ? `o'${words(mm)}` : words(mm)}`;
      at = `at ${clock} ${period}`;
    }
  }
  return { day, year, at };
};
