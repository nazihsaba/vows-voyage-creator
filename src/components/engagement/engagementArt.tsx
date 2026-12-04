/**
 * Small ornaments shared by the engagement link and the WhatsApp image.
 * Built only from plain boxes, borders, border-radius and overflow clipping so
 * html2canvas draws them exactly like the browser does (no SVG, filters or clip-path).
 */

/** A small rotated square. */
export const Diamond = ({ size, color, style }: { size: number; color: string; style?: React.CSSProperties }) => (
  <span
    aria-hidden
    style={{ display: "inline-block", width: size, height: size, background: color, transform: "rotate(45deg)", flexShrink: 0, ...style }}
  />
);

/** line — ◆ — line */
export const OrnamentRule = ({
  width,
  color,
  diamond,
  gap,
  thickness = 1,
  style,
}: {
  width: number;
  color: string;
  diamond: number;
  gap: number;
  thickness?: number;
  style?: React.CSSProperties;
}) => (
  <div aria-hidden style={{ display: "flex", alignItems: "center", justifyContent: "center", gap, ...style }}>
    <span style={{ width, height: thickness, background: color }} />
    <Diamond size={diamond} color={color} />
    <span style={{ width, height: thickness, background: color }} />
  </div>
);

/** A four-point star: two thin crossed bars, tapered by rounded ends. */
export const StarMark = ({ size, color, style }: { size: number; color: string; style?: React.CSSProperties }) => {
  const bar = Math.max(1, size * 0.12);
  return (
    <span aria-hidden style={{ position: "relative", display: "inline-block", width: size, height: size, flexShrink: 0, ...style }}>
      <span style={{ position: "absolute", left: "50%", top: 0, width: bar, height: "100%", marginLeft: -bar / 2, background: color, borderRadius: 99 }} />
      <span style={{ position: "absolute", top: "50%", left: 0, height: bar, width: "100%", marginTop: -bar / 2, background: color, borderRadius: 99 }} />
    </span>
  );
};

/** A gold line that fades out at both ends, with a small star in the middle. */
export const FadeRule = ({
  width,
  color,
  star,
  gap,
  thickness = 1,
  style,
}: {
  width: number;
  color: string;
  star: number;
  gap: number;
  thickness?: number;
  style?: React.CSSProperties;
}) => (
  <div aria-hidden style={{ display: "flex", alignItems: "center", justifyContent: "center", gap, ...style }}>
    <span style={{ width, height: thickness, backgroundImage: `linear-gradient(90deg, rgba(0,0,0,0) 0%, ${color} 100%)` }} />
    <StarMark size={star} color={color} />
    <span style={{ width, height: thickness, backgroundImage: `linear-gradient(90deg, ${color} 0%, rgba(0,0,0,0) 100%)` }} />
  </div>
);

/** The couple's initials set like an engraved monogram: "M & K", no ring. */
export const Monogram = ({
  initials,
  size,
  family,
  weight,
  ink,
  color,
}: {
  initials: string;
  /** Height of the capitals, in px. */
  size: number;
  family: string;
  weight: number;
  ink: string;
  /** Colour of the "&". */
  color: string;
}) => (
  <div aria-hidden style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: size * 0.16, lineHeight: 1 }}>
    <span style={{ fontFamily: family, fontWeight: weight, fontSize: size, color: ink, lineHeight: 1 }}>{initials.charAt(0)}</span>
    <span style={{ fontFamily: "'Cormorant Garamond', serif", fontStyle: "italic", fontSize: size * 0.62, color, lineHeight: 1 }}>&amp;</span>
    <span style={{ fontFamily: family, fontWeight: weight, fontSize: size, color: ink, lineHeight: 1 }}>{initials.charAt(1)}</span>
  </div>
);

/**
 * A stationery frame: a fine outer rule, and inside it a rule whose corners are
 * scooped inward (each corner is a quarter of a circle centred on the corner).
 * Fills its positioned parent; `inset` is the distance from the parent's edges.
 */
export const StationeryFrame = ({
  inset,
  gap,
  radius,
  color,
  outerColor,
  outer = 1,
  inner = 1,
}: {
  inset: number;
  /** Space between the outer rule and the scooped rule. */
  gap: number;
  /** Radius of the scooped corners. */
  radius: number;
  color: string;
  outerColor?: string;
  outer?: number;
  inner?: number;
}) => {
  const r = radius;
  const t = inner;
  const at = inset + gap + outer;
  const corner = (v: "top" | "bottom", h: "left" | "right") => (
    <div key={v + h} style={{ position: "absolute", [v]: at, [h]: at, width: r, height: r, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          [v]: -r,
          [h]: -r,
          width: r * 2,
          height: r * 2,
          boxSizing: "border-box",
          border: `${t}px solid ${color}`,
          borderRadius: "50%",
        }}
      />
    </div>
  );
  return (
    <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <div style={{ position: "absolute", inset, border: `${outer}px solid ${outerColor || color}` }} />
      {/* the scooped rule: four straight sides... */}
      <div style={{ position: "absolute", top: at, left: at + r - t, right: at + r - t, height: t, background: color }} />
      <div style={{ position: "absolute", bottom: at, left: at + r - t, right: at + r - t, height: t, background: color }} />
      <div style={{ position: "absolute", left: at, top: at + r - t, bottom: at + r - t, width: t, background: color }} />
      <div style={{ position: "absolute", right: at, top: at + r - t, bottom: at + r - t, width: t, background: color }} />
      {/* ...joined by four inward quarter circles */}
      {corner("top", "left")}
      {corner("top", "right")}
      {corner("bottom", "left")}
      {corner("bottom", "right")}
    </div>
  );
};

// Fixed positions so the sparkles look scattered but never move between renders.
const SPARKLES: Array<[number, number, number, number]> = [
  // x %, y %, size, opacity
  [8, 9, 1, 0.9],
  [18, 26, 0.6, 0.55],
  [86, 7, 0.8, 0.8],
  [92, 22, 0.5, 0.5],
  [6, 46, 0.55, 0.45],
  [95, 41, 0.9, 0.7],
  [13, 68, 0.7, 0.6],
  [88, 63, 0.6, 0.5],
  [24, 88, 0.5, 0.4],
  [78, 86, 0.8, 0.65],
  [50, 4, 0.5, 0.45],
  [64, 94, 0.55, 0.4],
];

/** Gold dust: soft dots with a few four-point stars, scattered around the edges. */
export const Sparkles = ({ color, unit }: { color: string; unit: number }) => (
  <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
    {SPARKLES.map(([x, y, s, o], i) =>
      i % 3 === 0 ? (
        // a tiny four-point star: two thin crossed bars
        <span key={i} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: unit * 2.2 * s, height: unit * 2.2 * s, opacity: o }}>
          <span style={{ position: "absolute", left: "50%", top: 0, width: Math.max(1, unit * 0.18), height: "100%", marginLeft: -Math.max(1, unit * 0.18) / 2, background: color, borderRadius: 99 }} />
          <span style={{ position: "absolute", top: "50%", left: 0, height: Math.max(1, unit * 0.18), width: "100%", marginTop: -Math.max(1, unit * 0.18) / 2, background: color, borderRadius: 99 }} />
        </span>
      ) : (
        <span
          key={i}
          style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: unit * 0.55 * s + 1, height: unit * 0.55 * s + 1, borderRadius: "50%", background: color, opacity: o }}
        />
      ),
    )}
  </div>
);
