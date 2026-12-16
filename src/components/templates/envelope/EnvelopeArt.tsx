import { useId, useMemo } from "react";
import { GOLD, GOLD_LIGHT, OLIVE, OLIVE_DEEP, PAPER, SAGE_LIGHT, decklePath, useBoxSize } from "./envelopeTheme";

/**
 * Auréa's own ornaments for the Envelope Ivory template, all drawn in code:
 * postage-stamp perforations and frames, a postmark, stitched linen hems, a deckle-edged
 * card, olive-leaf rules and marks, hand-drawn line icons and pencil-style venue sketches.
 */

const SHADOW = "rgba(44,50,24,";

/**
 * A postage-stamp perforated edge: the `band` colour gets a row of round bites from the
 * `paper` colour above it. Set `flip` for the bottom edge of a band.
 */
export const StampEdge = ({ paper, band, flip = false, size = 7 }: { paper: string; band: string; flip?: boolean; size?: number }) => {
  const id = `ev-perf-${useId().replace(/:/g, "")}`;
  const step = size * 2.6;
  return (
    <svg
      aria-hidden
      width="100%"
      height={size + 3}
      style={{ display: "block", background: band, transform: flip ? "scaleY(-1)" : undefined, marginBottom: -1, marginTop: -1 }}
    >
      <defs>
        <pattern id={id} width={step} height={size + 3} patternUnits="userSpaceOnUse">
          <rect width={step} height={1.2} fill={paper} />
          <circle cx={step / 2} cy={0.6} r={size * 0.72} fill={paper} />
        </pattern>
      </defs>
      <rect width="100%" height={size + 3} fill={`url(#${id})`} />
    </svg>
  );
};

/** A stitched linen hem: a straight edge with a running gold stitch just inside it. */
export const StitchEdge = ({ band, thread = GOLD, flip = false }: { band: string; thread?: string; flip?: boolean }) => (
  <svg aria-hidden width="100%" height="18" style={{ display: "block", background: band, transform: flip ? "scaleY(-1)" : undefined, marginBottom: -1 }}>
    <rect width="100%" height="1" fill={`${SHADOW}.08)`} />
    <line x1="0" y1="10" x2="100%" y2="10" stroke={thread} strokeWidth="1.1" strokeDasharray="7 5" strokeLinecap="round" opacity="0.75" />
  </svg>
);

/** A leaf shape pointing along +x from the origin. */
const leafD = (len: number, wide = 0.24) =>
  `M0 0 C ${len * 0.28} ${-len * wide}, ${len * 0.72} ${-len * wide}, ${len} 0 C ${len * 0.72} ${len * wide}, ${len * 0.28} ${len * wide}, 0 0 Z`;

/** A gold rule with a small olive sprig at its centre. */
export const OliveRule = ({ color = GOLD, width = 260 }: { color?: string; width?: number }) => (
  <svg aria-hidden width={width} height={width * (32 / 300)} viewBox="0 0 300 32" fill="none" stroke={color} strokeWidth="0.9" strokeLinecap="round">
    <path d="M18 16 H118 M182 16 H282" strokeWidth="0.7" />
    <circle cx="12" cy="16" r="1.3" fill={color} stroke="none" />
    <circle cx="288" cy="16" r="1.3" fill={color} stroke="none" />
    <path d="M124 17 C 136 14, 164 14, 176 17" />
    {[
      [134, 16, -148],
      [142, 15.2, 150],
      [158, 15.2, 30],
      [166, 16, -32],
      [128, 16.6, 168],
      [172, 16.6, 12],
    ].map(([x, y, a], i) => (
      <path key={i} d={leafD(i > 3 ? 9 : 12)} transform={`translate(${x} ${y}) rotate(${a})`} fill={color} fillOpacity="0.22" />
    ))}
    <ellipse cx="150" cy="16.6" rx="3.6" ry="2.7" fill={color} stroke="none" />
  </svg>
);

/** A small filled olive leaf with its midrib. */
export const Leaf = ({ size = 14, color = OLIVE, style }: { size?: number; color?: string; style?: React.CSSProperties }) => (
  <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" style={style}>
    <g transform="translate(3 19) rotate(-42)">
      <path d={leafD(22, 0.27)} fill={color} />
      <path d="M1 0 H19" stroke="#fff" strokeOpacity="0.45" strokeWidth="0.7" />
    </g>
  </svg>
);

/** Two leaves sprouting from the timeline's stem. */
export const SpineLeaves = ({ color = GOLD, mirror = false }: { color?: string; mirror?: boolean }) => (
  <svg aria-hidden width="30" height="30" viewBox="0 0 30 30" style={{ display: "block", transform: mirror ? "scaleX(-1)" : undefined }}>
    <path d={leafD(13, 0.26)} transform="translate(15 17) rotate(-38)" fill={color} fillOpacity="0.32" stroke={color} strokeWidth="0.6" />
    <path d={leafD(10, 0.26)} transform="translate(15 22) rotate(-148)" fill={color} fillOpacity="0.22" stroke={color} strokeWidth="0.6" />
  </svg>
);

/** A sealed envelope with an olive-leaf seal, drawn in one fine line. */
export const EnvelopeMark = ({ color = GOLD_LIGHT }: { color?: string }) => (
  <svg aria-hidden width="66" height="50" viewBox="0 0 66 50" fill="none" stroke={color} strokeWidth="1.1" strokeLinejoin="round" strokeLinecap="round">
    <path pathLength={1} d="M5 9 H61 V45 H5 Z" />
    <path pathLength={1} d="M5 9 L33 31 L61 9" />
    <path pathLength={1} d="M5 45 L26 26 M61 45 L40 26" opacity="0.6" />
    <circle pathLength={1} cx="33" cy="31" r="6.5" />
    <path pathLength={1} d="M29.5 34.5 C 31 31, 33.5 29, 37 27.6 M31.5 31.6 C 30.4 29.6, 30.8 28, 32 27 M34 30 C 35.6 30.6, 36.4 31.8, 36.4 33.4" />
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

/** An olive sprig with one fruit. */
export const SprigIcon = () => (
  <svg aria-hidden {...iconProps}>
    <path d="M8 33 C 14 25, 22 16, 32 8" />
    <path d={leafD(10, 0.3)} transform="translate(13 27) rotate(-120)" />
    <path d={leafD(10, 0.3)} transform="translate(16 23.5) rotate(-12)" />
    <path d={leafD(9, 0.3)} transform="translate(22 17) rotate(-118)" />
    <path d={leafD(9, 0.3)} transform="translate(25 14) rotate(-10)" />
    <ellipse cx="20" cy="26" rx="3" ry="2.3" transform="rotate(-30 20 26)" />
  </svg>
);

/** Gift box with a bow. */
export const GiftMark = ({ color = OLIVE }: { color?: string }) => (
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

/** A villa with three arches, cypress trees and an olive tree (reception). */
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
    <path pathLength={1} d="M146 110 C 147 102, 145 96, 147 90 M147 92 C 138 92, 134 84, 139 79 C 140 72, 150 70, 153 76 C 160 78, 159 88, 152 91 C 150 92, 148 92, 147 92" opacity="0.8" />
    <path pathLength={1} d="M28 62 Q54 71 80 62 Q106 71 132 62" opacity="0.45" />
  </svg>
);

/**
 * A sheet of perforated stamp paper. Children fill the printed area (a plain rectangle
 * inside the perforations); `caption` sits in the wider bottom margin.
 */
export const StampFrame = ({
  width,
  ratio = 1.24,
  holes = 12,
  inset = 8,
  bottomInset,
  paper = PAPER,
  shadow = true,
  children,
  caption,
  style,
}: {
  width: number | string;
  ratio?: number;
  holes?: number;
  inset?: number;
  bottomInset?: number;
  paper?: string;
  shadow?: boolean;
  children?: React.ReactNode;
  caption?: React.ReactNode;
  style?: React.CSSProperties;
}) => {
  const id = `ev-stamp-${useId().replace(/:/g, "")}`;
  const W = 100;
  const H = W * ratio;
  const step = W / holes;
  const rows = Math.round(H / step);
  const stepY = H / rows;
  const r = step * 0.31;
  const bottom = bottomInset ?? inset;
  const circles: Array<[number, number]> = [];
  for (let i = 0; i < holes; i++) circles.push([(i + 0.5) * step, 0], [(i + 0.5) * step, H]);
  for (let j = 0; j < rows; j++) circles.push([0, (j + 0.5) * stepY], [W, (j + 0.5) * stepY]);
  return (
    <div
      style={{
        position: "relative",
        width,
        aspectRatio: `${W} / ${H}`,
        filter: shadow ? `drop-shadow(0 14px 16px ${SHADOW}.28)) drop-shadow(0 1px 2px ${SHADOW}.18))` : undefined,
        ...style,
      }}
    >
      <svg aria-hidden viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
        <defs>
          <mask id={id}>
            <rect width={W} height={H} fill="#fff" />
            {circles.map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} fill="#000" />
            ))}
          </mask>
        </defs>
        <rect width={W} height={H} fill={paper} mask={`url(#${id})`} />
      </svg>
      <div
        style={{
          position: "absolute",
          left: `${inset}%`,
          right: `${inset}%`,
          top: `${inset / ratio}%`,
          bottom: `${bottom / ratio}%`,
          overflow: "hidden",
          background: SAGE_LIGHT,
        }}
      >
        {children}
      </div>
      {caption && (
        <div
          className="flex items-center justify-center"
          style={{ position: "absolute", left: `${inset}%`, right: `${inset}%`, bottom: 0, height: `${bottom / ratio}%` }}
        >
          {caption}
        </div>
      )}
    </div>
  );
};

/** The couple's photo printed as a postage stamp. */
export const PhotoStamp = ({
  src,
  position = "50% 50%",
  width,
  caption,
  value,
  alt = "",
}: {
  src: string;
  position?: string;
  width: number | string;
  caption?: React.ReactNode;
  value?: string;
  alt?: string;
}) => (
  <StampFrame width={width} ratio={1.26} holes={12} inset={8} bottomInset={caption ? 21 : 8} caption={caption}>
    <img src={src} alt={alt} draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: position, display: "block" }} />
    <span aria-hidden style={{ position: "absolute", inset: 0, boxShadow: "inset 0 0 0 1px rgba(255,253,247,.55)" }} />
    {value && (
      <span
        aria-hidden
        dir="ltr"
        style={{
          position: "absolute",
          top: "4%",
          right: "5%",
          fontFamily: '"Cinzel", serif',
          fontSize: "0.72em",
          letterSpacing: "0.08em",
          color: "#fffdf7",
          textShadow: "0 1px 3px rgba(0,0,0,.45)",
        }}
      >
        {value}
      </span>
    )}
  </StampFrame>
);

/**
 * A round postmark: "AURÉA POST" around a double ring, the date in the middle and
 * wavy cancellation lines trailing to the left.
 */
export const Postmark = ({
  size = 96,
  top = "",
  bottom = "",
  color = OLIVE_DEEP,
  waves = true,
  ringText = "AURÉA POST ✦ SENT WITH LOVE ✦",
  style,
}: {
  size?: number;
  top?: string;
  bottom?: string;
  color?: string;
  waves?: boolean;
  ringText?: string;
  style?: React.CSSProperties;
}) => {
  const uid = useId().replace(/:/g, "");
  const ring = `ev-pm-ring-${uid}`;
  const ink = `ev-pm-ink-${uid}`;
  const vbX = waves ? -112 : 0;
  const vbW = waves ? 212 : 100;
  return (
    <svg
      aria-hidden
      width={(size * vbW) / 100}
      height={size}
      viewBox={`${vbX} 0 ${vbW} 100`}
      style={{ display: "block", overflow: "visible", ...style }}
    >
      <defs>
        <path id={ring} d="M50 50 m-38 0 a38 38 0 1 1 76 0 a38 38 0 1 1 -76 0" />
        <filter id={ink} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="3" />
          <feDisplacementMap in="SourceGraphic" scale="1.6" />
        </filter>
      </defs>
      <g fill="none" stroke={color} filter={`url(#${ink})`}>
        <circle cx="50" cy="50" r="46" strokeWidth="2" />
        <circle cx="50" cy="50" r="30" strokeWidth="1.1" />
        {waves &&
          [32, 44, 56, 68].map((y) => (
            <path
              key={y}
              strokeWidth="1.8"
              d={`M-110 ${y} q 6.5 -5.5 13 0 t 13 0 t 13 0 t 13 0 t 13 0 t 13 0 t 13 0 t 13 0`}
            />
          ))}
        <text fill={color} stroke="none" style={{ fontFamily: '"Cinzel", serif', fontSize: 8.6, letterSpacing: 1 }}>
          <textPath href={`#${ring}`} startOffset="0" textLength={232} lengthAdjust="spacing">
            {ringText}
          </textPath>
        </text>
        {top && (
          <text x="50" y="47" textAnchor="middle" fill={color} stroke="none" style={{ fontFamily: '"Cinzel", serif', fontSize: 11, letterSpacing: 0.6 }}>
            {top}
          </text>
        )}
        <path d="M30 52.5 H70" strokeWidth="0.8" />
        {bottom && (
          <text x="50" y="64" textAnchor="middle" fill={color} stroke="none" style={{ fontFamily: '"Cinzel", serif', fontSize: 10, letterSpacing: 1.4 }}>
            {bottom}
          </text>
        )}
      </g>
    </svg>
  );
};

/** A notched-corner gold frame drawn just inside its parent (which must be positioned). */
export const NotchedFrame = ({ inset = 10, notch = 12, color = GOLD }: { inset?: number; notch?: number; color?: string }) => {
  const [ref, { w, h }] = useBoxSize<HTMLDivElement>();
  const path = (d: number, n: number) =>
    `M${d + n} ${d} H${w - d - n} L${w - d} ${d + n} V${h - d - n} L${w - d - n} ${h - d} H${d + n} L${d} ${h - d - n} V${d + n} Z`;
  return (
    <div ref={ref} aria-hidden className="pointer-events-none" style={{ position: "absolute", inset: 0 }}>
      {w > 0 && h > 0 && (
        <svg width={w} height={h} style={{ position: "absolute", inset: 0 }} fill="none" stroke={color}>
          <path d={path(inset, notch)} strokeWidth="1" strokeOpacity="0.85" />
          <path d={path(inset + 4.5, notch - 1.5)} strokeWidth="0.5" strokeOpacity="0.6" />
          {[
            [inset + notch / 2, inset + notch / 2],
            [w - inset - notch / 2, inset + notch / 2],
            [inset + notch / 2, h - inset - notch / 2],
            [w - inset - notch / 2, h - inset - notch / 2],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="1.5" fill={color} stroke="none" opacity="0.8" />
          ))}
        </svg>
      )}
    </div>
  );
};

/**
 * The invitation card: deckle-edged ivory cotton paper with a notched gold rule,
 * laid over an olive enclosure card that peeks out behind it. Sized to its parent.
 */
export const DeckleCard = ({ w, h, shown = true }: { w: number; h: number; shown?: boolean }) => {
  const uid = useId().replace(/:/g, "");
  const front = useMemo(() => (w > 0 && h > 0 ? decklePath(w, h, 9, 1.7) : ""), [w, h]);
  const back = useMemo(() => (w > 0 && h > 0 ? decklePath(w, h, 21, 1.4) : ""), [w, h]);
  if (!w || !h) return null;
  const pad = 30;
  const d = 15;
  const n = 14;
  const rule = (i: number, nn: number) =>
    `M${i + nn} ${i} H${w - i - nn} L${w - i} ${i + nn} V${h - i - nn} L${w - i - nn} ${h - i} H${i + nn} L${i} ${h - i - nn} V${i + nn} Z`;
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
        opacity: shown ? 1 : 0,
        transition: "opacity 1.2s ease",
      }}
    >
      <defs>
        <filter id={`ev-grain-${uid}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="7" />
          <feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.36  0 0 0 0 0.26  0 0 0 0.16 0" />
        </filter>
        <clipPath id={`ev-card-${uid}`}>
          <path d={front} />
        </clipPath>
        <filter id={`ev-lift-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="22" stdDeviation="17" floodColor="#2c3218" floodOpacity="0.2" />
          <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#2c3218" floodOpacity="0.1" />
        </filter>
      </defs>
      {/* olive enclosure card behind */}
      <g transform={`rotate(3.2 ${w / 2} ${h / 2}) translate(10 12)`} filter={`url(#ev-lift-${uid})`}>
        <path d={back} fill={OLIVE} />
        <path d={rule(9, 10)} fill="none" stroke={GOLD_LIGHT} strokeWidth="0.7" strokeOpacity="0.55" />
      </g>
      {/* ivory cotton card */}
      <g filter={`url(#ev-lift-${uid})`}>
        <path d={front} fill={PAPER} />
      </g>
      <rect x="0" y="0" width={w} height={h} filter={`url(#ev-grain-${uid})`} clipPath={`url(#ev-card-${uid})`} />
      <path d={rule(d, n)} fill="none" stroke={GOLD} strokeWidth="1" strokeOpacity="0.85" />
      <path d={rule(d + 5, n - 2)} fill="none" stroke={GOLD} strokeWidth="0.5" strokeOpacity="0.65" />
      {[
        [d + n / 2, d + n / 2],
        [w - d - n / 2, d + n / 2],
        [d + n / 2, h - d - n / 2],
        [w - d - n / 2, h - d - n / 2],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.7" fill={GOLD} opacity="0.85" />
      ))}
    </svg>
  );
};
