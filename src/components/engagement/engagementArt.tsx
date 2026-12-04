/**
 * Small ornaments shared by the engagement link and the WhatsApp image.
 * Built only from plain boxes, borders and border-radius (and one small PNG) so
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

const crescentCache = new Map<string, string>();
/** A crescent moon drawn once per colour on a small canvas, as a PNG. */
const crescentImage = (color: string) => {
  const cached = crescentCache.get(color);
  if (cached) return cached;
  const size = 256;
  const r = size / 2;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(r, r, r - 2, 0, Math.PI * 2);
  ctx.fill();
  // cut a slightly smaller circle out of the upper right
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.arc(r + r * 0.38, r - r * 0.2, r * 0.84, 0, Math.PI * 2);
  ctx.fill();
  const url = canvas.toDataURL("image/png");
  crescentCache.set(color, url);
  return url;
};

/**
 * A crescent moon. It is a plain PNG image so html2canvas copies it exactly (it
 * cannot draw the CSS tricks usually used for crescents).
 */
export const Crescent = ({ size, color, style }: { size: number; color: string; style?: React.CSSProperties }) => {
  const src = crescentImage(color);
  if (!src) return null;
  return <img aria-hidden alt="" src={src} width={size} height={size} style={{ display: "block", width: size, height: size, flexShrink: 0, ...style }} />;
};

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

/** Initials inside a double ring, with a tiny diamond between them. */
export const MonogramCrest = ({
  initials,
  size,
  color,
  ink,
  stroke = 1,
}: {
  initials: string;
  size: number;
  color: string;
  ink: string;
  stroke?: number;
}) => (
  <div
    aria-hidden
    style={{
      position: "relative",
      width: size,
      height: size,
      borderRadius: "50%",
      border: `${stroke}px solid ${color}`,
      boxSizing: "border-box",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    <span
      style={{
        position: "absolute",
        inset: size * 0.06,
        borderRadius: "50%",
        border: `${stroke}px solid ${color}`,
        boxSizing: "border-box",
      }}
    />
    <span
      style={{
        display: "flex",
        alignItems: "center",
        gap: size * 0.07,
        fontFamily: "'Cinzel', serif",
        fontWeight: 600,
        fontSize: size * 0.3,
        lineHeight: 1,
        color: ink,
        letterSpacing: "0.02em",
      }}
    >
      {initials.charAt(0)}
      <Diamond size={size * 0.06} color={color} />
      {initials.charAt(1)}
    </span>
    {/* little diamonds at the top and bottom of the ring */}
    <Diamond size={size * 0.07} color={color} style={{ position: "absolute", top: -size * 0.035, left: "50%", marginLeft: -size * 0.035 }} />
    <Diamond size={size * 0.07} color={color} style={{ position: "absolute", bottom: -size * 0.035, left: "50%", marginLeft: -size * 0.035 }} />
  </div>
);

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
