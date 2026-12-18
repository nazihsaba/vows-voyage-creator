import { useMemo } from "react";
import { GLOSS, GOLD, SAGE, SAGE_MIST, SAGE_SOFT, glazeGrain } from "./porcelaineTheme";

/** A gilt hairline divider: two fine rules either side of a small lozenge. */
export const GiltRule = ({ width = 160, color = GOLD }: { width?: number; color?: string }) => (
  <svg aria-hidden width={width} height={12} viewBox="0 0 160 12" fill="none" style={{ display: "block" }}>
    <path d="M2 6 H66" stroke={color} strokeWidth="0.8" />
    <path d="M94 6 H158" stroke={color} strokeWidth="0.8" />
    <path d="M80 1.2 L84.8 6 L80 10.8 L75.2 6 Z" stroke={color} strokeWidth="0.9" />
    <circle cx="80" cy="6" r="1.4" fill={color} />
    <circle cx="70.5" cy="6" r="1.1" fill={color} />
    <circle cx="89.5" cy="6" r="1.1" fill={color} />
  </svg>
);

/** Outline of a scalloped plate rim (n bumps) in a 100×100 box. */
const rimPath = (n: number, rOuter: number, depth: number) => {
  const pts: string[] = [];
  const steps = n * 12;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const r = rOuter - depth + depth * Math.abs(Math.cos((a * n) / 2));
    pts.push(`${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join(" L")} Z`;
};

/** The painted rim of a plate: a scalloped gilt edge, a garland of sage leaves and fine gold rings. */
const PlateRim = ({ leaves = 40 }: { leaves?: number }) => {
  const rim = useMemo(() => rimPath(18, 49, 1.6), []);
  const garland = useMemo(
    () =>
      Array.from({ length: leaves }, (_, i) => {
        const a = (i / leaves) * Math.PI * 2;
        const deg = (a * 180) / Math.PI;
        return { x: 50 + 43.6 * Math.cos(a), y: 50 + 43.6 * Math.sin(a), rot: deg + 90 + (i % 2 ? 38 : -38), dark: i % 2 === 0 };
      }),
    [leaves],
  );
  return (
    <svg aria-hidden viewBox="0 0 100 100" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}>
      <path d={rim} fill="none" stroke={GOLD} strokeWidth="0.8" />
      <circle cx="50" cy="50" r="46.6" fill="none" stroke={GOLD} strokeWidth="0.35" opacity="0.8" />
      <circle cx="50" cy="50" r="43.6" fill="none" stroke={SAGE_SOFT} strokeWidth="0.3" opacity="0.9" />
      {garland.map((l, i) => (
        <ellipse key={i} cx={l.x} cy={l.y} rx="1.75" ry="0.72" fill={l.dark ? SAGE : SAGE_SOFT} opacity={l.dark ? 0.72 : 0.9} transform={`rotate(${l.rot} ${l.x} ${l.y})`} />
      ))}
      {garland
        .filter((_, i) => i % 5 === 0)
        .map((l, i) => (
          <circle key={`g${i}`} cx={l.x} cy={l.y} r="0.75" fill={GOLD} />
        ))}
      <circle cx="50" cy="50" r="40.2" fill="none" stroke={GOLD} strokeWidth="0.55" />
      <circle cx="50" cy="50" r="38.9" fill="none" stroke={GOLD} strokeWidth="0.25" opacity="0.7" />
    </svg>
  );
};

/** A glazed porcelain plate with a painted rim; children sit in the well. */
export const Plate = ({ size, children }: { size: number | string; children?: React.ReactNode }) => (
  <div
    style={{
      position: "relative",
      width: size,
      height: size,
      borderRadius: "50%",
      background: GLOSS,
      boxShadow: "0 18px 28px -18px rgba(60,52,36,.45), 0 2px 4px rgba(60,52,36,.07), inset 0 -3px 8px rgba(120,104,72,.07)",
    }}
  >
    <PlateRim />
    <div className="flex flex-col items-center justify-center text-center" style={{ position: "absolute", inset: "16%" }}>
      {children}
    </div>
  </div>
);

/** The couple's photo set in the well of a painted plate. */
export const PlatePhoto = ({ src, position = "50% 50%", size, alt = "" }: { src: string; position?: string; size: number | string; alt?: string }) => (
  <div
    style={{
      position: "relative",
      width: size,
      height: size,
      borderRadius: "50%",
      background: GLOSS,
      boxShadow: "0 28px 44px -24px rgba(60,52,36,.5), 0 2px 6px rgba(60,52,36,.08)",
    }}
  >
    <PlateRim leaves={52} />
    <div style={{ position: "absolute", inset: "21%", borderRadius: "50%", overflow: "hidden", background: SAGE_MIST, boxShadow: `inset 0 0 0 1px rgba(179,148,96,.5)` }}>
      <img src={src} alt={alt} draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: position, display: "block" }} />
    </div>
  </div>
);

/** A glazed square tile: double gilt border, sage corner curls and a gold-ringed medallion holding the drawing. */
export const PorcelainTile = ({ children }: { children: React.ReactNode }) => {
  const corner = "M2 2 C 2 13, 7 18, 15 18 C 11 14, 11 9, 15 7 C 18 6, 20 9, 18 11 M2 2 C 13 2, 18 7, 18 15 C 14 11, 9 11, 7 15 C 6 18, 9 20, 11 18";
  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        aspectRatio: "1 / 1",
        background: `${glazeGrain(0.1)}, ${GLOSS}`,
        borderRadius: 4,
        boxShadow: "0 26px 40px -28px rgba(60,52,36,.55), 0 1px 3px rgba(60,52,36,.1)",
      }}
    >
      <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
        <rect x="3.2" y="3.2" width="93.6" height="93.6" rx="1" fill="none" stroke={GOLD} strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <rect x="5.2" y="5.2" width="89.6" height="89.6" fill="none" stroke={GOLD} strokeWidth="0.5" opacity="0.7" vectorEffect="non-scaling-stroke" />
      </svg>
      {[0, 90, 180, 270].map((r) => (
        <svg
          key={r}
          aria-hidden
          viewBox="0 0 22 22"
          width="13%"
          style={{
            position: "absolute",
            top: r === 0 || r === 90 ? "7%" : undefined,
            bottom: r === 180 || r === 270 ? "7%" : undefined,
            left: r === 0 || r === 270 ? "7%" : undefined,
            right: r === 90 || r === 180 ? "7%" : undefined,
            transform: `rotate(${r}deg)`,
          }}
        >
          <path d={corner} fill="none" stroke={SAGE} strokeWidth="1" strokeLinecap="round" opacity="0.85" />
          <circle cx="3.2" cy="3.2" r="1.5" fill={GOLD} />
        </svg>
      ))}
      <div
        className="flex items-center justify-center"
        style={{
          position: "absolute",
          inset: "16%",
          borderRadius: "50%",
          border: `1px solid ${GOLD}`,
          boxShadow: `0 0 0 4px rgba(255,253,249,.9), 0 0 0 4.6px ${SAGE_SOFT}`,
          color: SAGE,
        }}
      >
        {children}
      </div>
    </div>
  );
};

/** A fine divider: a line with a small four-petal flower and two leaves (drawn with pathLength for DrawOnView). */
export const Sprig = ({ width = 200, color = GOLD }: { width?: number; color?: string }) => (
  <svg aria-hidden width={width} height={22} viewBox="0 0 200 22" fill="none" stroke={color} strokeWidth="1" strokeLinecap="round">
    <path pathLength={1} d="M10 11 H78" opacity="0.7" />
    <path pathLength={1} d="M122 11 H190" opacity="0.7" />
    <path pathLength={1} d="M78 11 C 84 4, 90 5, 92 11 C 90 17, 84 18, 78 11 Z" />
    <path pathLength={1} d="M122 11 C 116 4, 110 5, 108 11 C 110 17, 116 18, 122 11 Z" />
    <circle pathLength={1} cx="100" cy="11" r="3" fill={color} />
    <path pathLength={1} d="M100 4 C 97 6.5, 97 8, 100 8 C 103 8, 103 6.5, 100 4 Z M100 18 C 97 15.5, 97 14, 100 14 C 103 14, 103 15.5, 100 18 Z" />
    <circle pathLength={1} cx="6" cy="11" r="1.3" fill={color} />
    <circle pathLength={1} cx="194" cy="11" r="1.3" fill={color} />
  </svg>
);

/** A small four-petal floret. */
export const Floret = ({ size = 12, color = GOLD, center = "#fffdf9" }: { size?: number; color?: string; center?: string }) => (
  <svg aria-hidden width={size} height={size} viewBox="0 0 20 20" style={{ display: "block" }}>
    {[0, 90, 180, 270].map((r) => (
      <path key={r} d="M10 10 C 6 7, 6.5 2, 10 1.5 C 13.5 2, 14 7, 10 10 Z" fill={color} transform={`rotate(${r + 45} 10 10)`} />
    ))}
    <circle cx="10" cy="10" r="1.7" fill={center} />
  </svg>
);

/** The double gilt rule round an invitation card (absolutely placed in a relative card). */
export const CardRules = ({ inset = 8, gap = 4 }: { inset?: number; gap?: number }) => (
  <>
    <span aria-hidden className="pointer-events-none" style={{ position: "absolute", inset, border: `1.1px solid ${GOLD}`, borderRadius: 2 }} />
    <span aria-hidden className="pointer-events-none" style={{ position: "absolute", inset: inset + gap, border: `0.6px solid ${GOLD}`, opacity: 0.7 }} />
  </>
);
