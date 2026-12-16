import { useId, useMemo } from "react";
import {
  GOLD,
  GOLD_LIGHT,
  LINEN,
  PAPER,
  WINE,
  archPath,
  paperGrain,
  seeded,
} from "./envelopeTheme";

/**
 * Original ornaments for the Envelope Ivory template: torn-paper and lace edges,
 * the eyelet-lace arch frame, a gold filigree rule, hand-drawn line icons and
 * pencil-style sketches. All are plain SVG drawn in code.
 */

/**
 * A torn-paper edge: the `paper` colour tears into the `band` colour with a pale fibre line.
 * Set `flip` for the bottom edge of a band (the paper below tears upward into it).
 */
export const TornEdge = ({ paper, band, flip = false, seed = 7 }: { paper: string; band: string; flip?: boolean; seed?: number }) => {
  const { edge, fibre } = useMemo(() => {
    const rand = seeded(seed);
    const pts: Array<[number, number]> = [];
    let x = 0;
    while (x <= 400) {
      const y = 13 + Math.sin(x / 37 + seed) * 3.4 + Math.sin(x / 11 + seed * 2) * 1.4 + (rand() - 0.5) * 3.2;
      pts.push([x, y]);
      x += 2.5 + rand() * 4.5;
    }
    pts.push([400, pts[pts.length - 1][1]]);
    // Both outlines run along the top, then back along the torn line from right to left.
    const back = [...pts].reverse();
    const line = back.map(([px, py]) => `L${px.toFixed(1)} ${py.toFixed(1)}`).join(" ");
    const fibreLine = back.map(([px, py]) => `L${px.toFixed(1)} ${(py + 1.4 + rand() * 1.8).toFixed(1)}`).join(" ");
    return { edge: `M0 0 H400 ${line} Z`, fibre: `M0 0 H400 ${fibreLine} Z` };
  }, [seed]);
  return (
    <svg
      aria-hidden
      viewBox="0 0 400 26"
      preserveAspectRatio="none"
      width="100%"
      height="26"
      style={{ display: "block", background: band, transform: flip ? "scaleY(-1)" : undefined, marginBottom: -1, marginTop: -1 }}
    >
      <path d={fibre} fill="#fffaf4" opacity="0.9" />
      <path d={edge} fill={paper} />
    </svg>
  );
};

/** A scalloped lace trim with eyelets, used where linen sections meet the ivory page. */
export const LaceTrim = ({ lace, band, thread = GOLD, flip = false }: { lace: string; band: string; thread?: string; flip?: boolean }) => {
  const id = `env-lace-${useId().replace(/:/g, "")}`;
  return (
    <svg
      aria-hidden
      width="100%"
      height="16"
      style={{ display: "block", background: band, transform: flip ? "scaleY(-1)" : undefined, marginBottom: -1 }}
      preserveAspectRatio="none"
    >
      <defs>
        <pattern id={id} width="22" height="16" patternUnits="userSpaceOnUse">
          <path d="M0 0 H22 V4 A11 9 0 0 1 0 4 Z" fill={lace} />
          <path d="M22 4 A11 9 0 0 1 0 4" fill="none" stroke={thread} strokeWidth="0.7" opacity="0.75" />
          <circle cx="11" cy="6.4" r="1.5" fill={band} stroke={thread} strokeWidth="0.5" opacity="0.9" />
          <circle cx="0" cy="11.5" r="0.9" fill={thread} opacity="0.55" />
          <circle cx="22" cy="11.5" r="0.9" fill={thread} opacity="0.55" />
        </pattern>
      </defs>
      <rect width="100%" height="16" fill={`url(#${id})`} />
    </svg>
  );
};

/** Evenly spaced points around the arch, pushed outward by `off`. */
const archPoints = (w: number, h: number, off: number, step: number) => {
  const r = w / 2;
  const R = r + off;
  const side = Math.max(0, h - r);
  const segs: Array<{ len: number; at: (t: number) => [number, number] }> = [
    { len: side, at: (t) => [-off, h - t] },
    { len: Math.PI * R, at: (t) => { const a = Math.PI + t / R; return [r + R * Math.cos(a), r + R * Math.sin(a)]; } },
    { len: side, at: (t) => [w + off, r + t] },
    { len: w + 2 * off, at: (t) => [w + off - t, h + off] },
  ];
  const total = segs.reduce((s, g) => s + g.len, 0);
  const count = Math.max(12, Math.round(total / step));
  const gap = total / count;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < count; i++) {
    let t = i * gap;
    for (const g of segs) {
      if (t <= g.len) { pts.push(g.at(t)); break; }
      t -= g.len;
    }
  }
  return pts;
};

/**
 * The invitation card: an ivory arch with an eyelet-lace scalloped edge
 * and a double gold rule inside. Sized to its parent.
 */
export const LaceArch = ({ w, h, shown = true }: { w: number; h: number; shown?: boolean }) => {
  const pts = useMemo(() => (w > 0 && h > 0 ? archPoints(w, h, 3.4, 12.5) : []), [w, h]);
  if (!w || !h) return null;
  const pad = 16;
  return (
    <svg
      aria-hidden
      width={w + pad * 2}
      height={h + pad * 2}
      viewBox={`${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2}`}
      style={{
        position: "absolute",
        left: -pad,
        top: -pad,
        overflow: "visible",
        filter: "drop-shadow(0 26px 34px rgba(74,19,32,.16)) drop-shadow(0 2px 4px rgba(74,19,32,.08))",
        opacity: shown ? 1 : 0,
        transition: "opacity 1.2s ease",
      }}
    >
      {pts.map(([x, y], i) => (
        <circle key={`o${i}`} cx={x} cy={y} r={7.2} fill="none" stroke={GOLD} strokeWidth={0.8} strokeOpacity={0.7} />
      ))}
      {pts.map(([x, y], i) => (
        <circle key={`f${i}`} cx={x} cy={y} r={6.8} fill={PAPER} />
      ))}
      <path d={archPath(w, h, 0)} fill={PAPER} />
      {pts.map(([x, y], i) => (
        <circle key={`e${i}`} cx={x} cy={y} r={1.5} fill={LINEN} stroke={GOLD} strokeWidth={0.5} strokeOpacity={0.8} />
      ))}
      <path d={archPath(w, h, 13)} fill="none" stroke={GOLD} strokeWidth={1} strokeOpacity={0.85} />
      <path d={archPath(w, h, 17.5)} fill="none" stroke={GOLD} strokeWidth={0.5} strokeOpacity={0.7} />
    </svg>
  );
};

/** A gold filigree rule: scrolls and leaves either side of a small diamond. */
export const Filigree = ({ color = GOLD, width = 260 }: { color?: string; width?: number }) => {
  const half = (
    <>
      <path d="M143 16 C 136 16, 133 9.5, 126 9.5 C 120.5 9.5, 118.5 15, 122 17.5 C 124.6 19.3, 128 17, 126.4 14.4" />
      <path d="M143 16 C 136 16, 133 22.5, 126 22.5 C 120.5 22.5, 118.5 17, 122 14.5" opacity="0.8" />
      <path d="M118 16 H 34" strokeWidth="0.7" />
      <path d="M104 16 C 100 11, 93 9.6, 88 11.6 C 92.5 14.4, 98 15.6, 104 16 Z" fill={color} fillOpacity="0.2" />
      <path d="M104 16 C 100 21, 93 22.4, 88 20.4 C 92.5 17.6, 98 16.4, 104 16 Z" fill={color} fillOpacity="0.2" />
      <circle cx="66" cy="16" r="1.4" fill={color} stroke="none" />
      <circle cx="46" cy="16" r="1" fill={color} stroke="none" opacity="0.7" />
      <circle cx="30" cy="16" r="0.8" fill={color} stroke="none" opacity="0.5" />
    </>
  );
  return (
    <svg aria-hidden width={width} height={width * (32 / 300)} viewBox="0 0 300 32" fill="none" stroke={color} strokeWidth="0.9" strokeLinecap="round">
      <g>{half}</g>
      <g transform="translate(300 0) scale(-1 1)">{half}</g>
      <path d="M150 8.5 L155.5 16 L150 23.5 L144.5 16 Z" />
      <circle cx="150" cy="16" r="1.5" fill={color} stroke="none" />
    </svg>
  );
};

/** A small filled heart. */
export const Heart = ({ size = 14, color = WINE, style }: { size?: number; color?: string; style?: React.CSSProperties }) => (
  <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" style={style}>
    <path
      d="M12 21s-7.6-4.7-9.6-9.3C1.1 8.5 3 5 6.6 5c2.1 0 3.7 1.2 5.4 3.3C13.8 6.2 15.3 5 17.4 5 21 5 22.9 8.5 21.6 11.7 19.6 16.3 12 21 12 21z"
      fill={color}
    />
  </svg>
);

/** A hand-drawn curved arrow pointing down and in. */
export const CurvedArrow = ({ color = GOLD, mirror = false }: { color?: string; mirror?: boolean }) => (
  <svg
    aria-hidden
    width="46"
    height="40"
    viewBox="0 0 46 40"
    fill="none"
    stroke={color}
    strokeWidth="1.1"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ transform: mirror ? "scaleX(-1)" : undefined, display: "block" }}
  >
    <path d="M38 4 C 40 18, 30 30, 12 33" />
    <path d="M18 27.5 L 11.5 33.2 L 18.8 37.4" />
  </svg>
);

/** A sealed envelope with a heart, drawn in one fine line. */
export const EnvelopeMark = ({ color = GOLD_LIGHT }: { color?: string }) => (
  <svg aria-hidden width="64" height="52" viewBox="0 0 64 52" fill="none" stroke={color} strokeWidth="1.1" strokeLinejoin="round">
    <path pathLength={1} d="M6 14 H58 V46 H6 Z" />
    <path pathLength={1} d="M6 14 L32 33 L58 14" />
    <path pathLength={1} d="M6 46 L25 28 M58 46 L39 28" opacity="0.6" />
    <path pathLength={1} d="M32 10 C 29.5 5.5, 23.5 6.5, 24.5 11.2 C 25.3 14.6, 32 18.5, 32 18.5 C 32 18.5, 38.7 14.6, 39.5 11.2 C 40.5 6.5, 34.5 5.5, 32 10 Z" />
  </svg>
);

// ---------- Hand-drawn event icons (used when the couple did not pick one) ----------
const iconProps = {
  width: 34,
  height: 34,
  viewBox: "0 0 40 40",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.3,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export const RingsIcon = () => (
  <svg aria-hidden {...iconProps}>
    <circle cx="15" cy="24" r="9" />
    <circle cx="25" cy="22" r="9" />
    <path d="M22 10 L25 6.5 L28 10 L25 13 Z" />
  </svg>
);

export const ToastIcon = () => (
  <svg aria-hidden {...iconProps}>
    <path d="M9 7 H17 L16 17 C 15.6 20, 10.4 20, 10 17 Z" />
    <path d="M13 19.5 V31 M9.5 31 H16.5" />
    <path d="M23 9 H31 L30 19 C 29.6 22, 24.4 22, 24 19 Z" transform="rotate(14 27 15)" />
    <path d="M28.5 21.5 L 25.8 32.6 M22.8 31.6 L 29.6 33.4" />
    <path d="M19.5 5 L20 2 M23 6 L25 3.6 M16.4 5.6 L15 3" opacity="0.7" />
  </svg>
);

export const DinnerIcon = () => (
  <svg aria-hidden {...iconProps}>
    <circle cx="20" cy="21" r="9" />
    <circle cx="20" cy="21" r="5.5" opacity="0.6" />
    <path d="M6 9 V16 M4 9 V14 C 4 16, 8 16, 8 14 V9 M6 16 V33" />
    <path d="M34 9 C 31 11, 31 18, 34 19 V33" />
  </svg>
);

export const MusicIcon = () => (
  <svg aria-hidden {...iconProps}>
    <path d="M15 28 V10 L31 6 V24" />
    <path d="M15 14 L31 10" opacity="0.6" />
    <ellipse cx="11.5" cy="28.5" rx="3.8" ry="3" />
    <ellipse cx="27.5" cy="24.5" rx="3.8" ry="3" />
  </svg>
);

export const HeartIcon = () => (
  <svg aria-hidden {...iconProps}>
    <path d="M20 33 C 20 33, 7 25, 6 16.5 C 5.3 10.5, 12.5 7.5, 16.5 11 C 18 12.3, 20 15, 20 15 C 20 15, 22 12.3, 23.5 11 C 27.5 7.5, 34.7 10.5, 34 16.5 C 33 25, 20 33, 20 33 Z" />
  </svg>
);

/** Gift box with a bow. */
export const GiftMark = ({ color = WINE }: { color?: string }) => (
  <svg aria-hidden width="58" height="54" viewBox="0 0 58 54" fill="none" stroke={color} strokeWidth="1.1" strokeLinejoin="round" strokeLinecap="round">
    <path pathLength={1} d="M9 22 H49 V48 H9 Z" />
    <path pathLength={1} d="M6 15 H52 V22 H6 Z" />
    <path pathLength={1} d="M29 15 V48" />
    <path pathLength={1} d="M29 15 C 22 4, 12 8, 17 13 C 19.5 15.5, 29 15, 29 15 C 29 15, 38.5 15.5, 41 13 C 46 8, 36 4, 29 15 Z" />
  </svg>
);

// ---------- Pencil-style sketches for the venue cards ----------
const sketch = { fill: "none", stroke: "currentColor", strokeWidth: 1, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/** A small chapel with a bell tower (ceremony). */
export const ChapelSketch = () => (
  <svg aria-hidden width="168" height="124" viewBox="0 0 160 118" {...sketch}>
    <path pathLength={1} d="M8 110 H152" />
    <path pathLength={1} d="M40 110 V64 L80 38 L120 64 V110" />
    <path pathLength={1} d="M34 68 L80 34 L126 68" opacity="0.7" />
    <path pathLength={1} d="M71 41 V22 M89 41 V22 M69 22 H91" />
    <path pathLength={1} d="M70 22 L80 9 L90 22" />
    <path pathLength={1} d="M80 9 V1.5 M76.8 4.6 H83.2" />
    <path pathLength={1} d="M76.5 34 V28.5 Q80 24 83.5 28.5 V34" opacity="0.8" />
    <circle pathLength={1} cx="80" cy="62" r="7" />
    <path pathLength={1} d="M80 55 V69 M73 62 H87" opacity="0.6" />
    <path pathLength={1} d="M71 110 V91 Q80 80 89 91 V110 M80 110 V83.5" />
    <path pathLength={1} d="M51 98 V82 Q55.5 76 60 82 V98 M100 98 V82 Q104.5 76 109 82 V98" opacity="0.8" />
    <path pathLength={1} d="M16 110 C 13 100, 23 95, 27 101 C 31 96, 40 102, 35 110" opacity="0.7" />
    <path pathLength={1} d="M125 110 C 122 102, 129 97, 133 102 C 137 97, 146 101, 143 110" opacity="0.7" />
    <path pathLength={1} d="M64 110 L62 116 H98 L96 110" opacity="0.5" />
  </svg>
);

/** A villa with three arches and cypress trees (reception). */
export const VillaSketch = () => (
  <svg aria-hidden width="168" height="124" viewBox="0 0 160 118" {...sketch}>
    <path pathLength={1} d="M6 110 H154" />
    <path pathLength={1} d="M28 110 V58 H132 V110" />
    <path pathLength={1} d="M22 58 H138 M26 58 L31 51 H129 L134 58" />
    <path pathLength={1} d="M60 51 L80 39 L100 51" />
    <circle pathLength={1} cx="80" cy="47" r="2.6" />
    <path pathLength={1} d="M42 110 V82 Q52 67 62 82 V110 M70 110 V82 Q80 67 90 82 V110 M98 110 V82 Q108 67 118 82 V110" />
    <path pathLength={1} d="M28 70 H132" opacity="0.35" />
    <path pathLength={1} d="M14 110 C 8 92, 11 74, 15.5 62 C 20 74, 23 92, 17 110" opacity="0.8" />
    <path pathLength={1} d="M145 110 C 139 92, 142 74, 146.5 62 C 151 74, 154 92, 148 110" opacity="0.8" />
    <path pathLength={1} d="M28 62 Q54 71 80 62 Q106 71 132 62" opacity="0.45" />
  </svg>
);

/** An oval photo in an ivory mount with a ring of pearls and a fine gold line. */
export const OvalPhoto = ({
  src,
  position = "50% 50%",
  width,
  height,
  alt = "",
}: {
  src: string;
  position?: string;
  width: number | string;
  height: number | string;
  alt?: string;
}) => (
  <div
    style={{
      position: "relative",
      width,
      height,
      borderRadius: "50%",
      background: `${paperGrain(0.22)}, linear-gradient(165deg, #fffdf8 0%, #f3e8da 100%)`,
      boxShadow: "0 22px 36px -16px rgba(74,19,32,.42), 0 2px 6px rgba(74,19,32,.12)",
    }}
  >
    <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}>
      <ellipse cx="50" cy="50" rx="45.5" ry="45.5" fill="none" stroke={GOLD} strokeWidth="2.4" strokeDasharray="0 5.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <ellipse cx="50" cy="50" rx="41" ry="41" fill="none" stroke={GOLD} strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
    </svg>
    <div style={{ position: "absolute", inset: "12.5%", borderRadius: "50%", overflow: "hidden", background: LINEN }}>
      <img src={src} alt={alt} draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: position, display: "block" }} />
    </div>
  </div>
);
