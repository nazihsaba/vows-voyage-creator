import { useId, useMemo } from "react";
import { COBALT, COBALT_DEEP, COBALT_SOFT, GILT, GLOSS, MIST, glazeGrain } from "./porcelaineTheme";

/** A band of hand-painted tiles: corner quarter-circles that meet into rings, a four-petal flower in each tile. */
export const TileBand = ({ size = 30, edge = COBALT_DEEP }: { size?: number; edge?: string }) => {
  const id = `po-tile-${useId().replace(/:/g, "")}`;
  const s = size;
  return (
    <svg aria-hidden width="100%" height={s + 8} style={{ display: "block" }}>
      <defs>
        <pattern id={id} x="0" y="4" width={s} height={s} patternUnits="userSpaceOnUse">
          <rect width={s} height={s} fill="#f7f9fc" />
          {[
            [0, 0],
            [s, 0],
            [0, s],
            [s, s],
          ].map(([cx, cy]) => (
            <g key={`${cx}-${cy}`}>
              <circle cx={cx} cy={cy} r={s * 0.3} fill={COBALT} />
              <circle cx={cx} cy={cy} r={s * 0.19} fill="#f7f9fc" />
              <circle cx={cx} cy={cy} r={s * 0.09} fill={COBALT_SOFT} />
            </g>
          ))}
          <g transform={`translate(${s / 2} ${s / 2})`}>
            {[0, 90, 180, 270].map((r) => (
              <ellipse key={r} cx="0" cy={-s * 0.15} rx={s * 0.075} ry={s * 0.14} fill={COBALT_SOFT} transform={`rotate(${r})`} />
            ))}
            {[45, 135, 225, 315].map((r) => (
              <circle key={r} cx="0" cy={-s * 0.2} r={s * 0.025} fill={COBALT} transform={`rotate(${r})`} />
            ))}
            <circle r={s * 0.055} fill={COBALT} />
          </g>
          <rect width={s} height={s} fill="none" stroke={MIST} strokeWidth="0.6" />
        </pattern>
      </defs>
      <rect x="0" y="0" width="100%" height="3" fill={edge} />
      <rect x="0" y="4" width="100%" height={s} fill={`url(#${id})`} />
      <rect x="0" y={s + 5} width="100%" height="3" fill={edge} />
    </svg>
  );
};

/** A row of plate-rim scallops in `color`, bulging up (top of a band) or down (bottom of a band). */
export const Scallops = ({ color, down = false, r = 11, dots }: { color: string; down?: boolean; r?: number; dots?: string }) => {
  const id = `po-scallop-${useId().replace(/:/g, "")}`;
  const w = r * 2;
  return (
    <svg aria-hidden width="100%" height={r} style={{ display: "block", marginBottom: down ? 0 : -1, marginTop: down ? -1 : 0 }}>
      <defs>
        <pattern id={id} x="0" y="0" width={w} height={r} patternUnits="userSpaceOnUse">
          {down ? <path d={`M0 0 A ${r} ${r} 0 0 0 ${w} 0 Z`} fill={color} /> : <path d={`M0 ${r} A ${r} ${r} 0 0 1 ${w} ${r} Z`} fill={color} />}
          {dots && <circle cx={r} cy={down ? r * 0.38 : r * 0.62} r={1.3} fill={dots} />}
        </pattern>
      </defs>
      <rect width="100%" height={r} fill={`url(#${id})`} />
    </svg>
  );
};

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

/** The painted rim of a plate: a scalloped gilt edge, a beaded cobalt band and a fine inner ring. */
const PlateRim = ({ beads = 36 }: { beads?: number }) => {
  const rim = useMemo(() => rimPath(18, 49, 1.6), []);
  const circ = 2 * Math.PI * 43.5;
  return (
    <svg aria-hidden viewBox="0 0 100 100" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}>
      <path d={rim} fill="none" stroke={GILT} strokeWidth="0.7" />
      <circle cx="50" cy="50" r="43.5" fill="none" stroke={COBALT} strokeWidth="4.2" strokeDasharray={`${circ / beads - 1.1} 1.1`} opacity="0.92" />
      <circle cx="50" cy="50" r="43.5" fill="none" stroke="#f8fafd" strokeWidth="0.7" strokeDasharray={`0.1 ${circ / beads - 0.1}`} strokeLinecap="round" />
      <circle cx="50" cy="50" r="40" fill="none" stroke={COBALT_SOFT} strokeWidth="0.45" />
      <circle cx="50" cy="50" r="38.6" fill="none" stroke={COBALT_SOFT} strokeWidth="0.25" opacity="0.8" />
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
      boxShadow: "0 16px 26px -16px rgba(20,50,92,.5), 0 2px 4px rgba(20,50,92,.08), inset 0 -3px 8px rgba(20,50,92,.06)",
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
      boxShadow: "0 26px 40px -22px rgba(20,50,92,.55), 0 2px 6px rgba(20,50,92,.1)",
    }}
  >
    <PlateRim beads={44} />
    <div style={{ position: "absolute", inset: "21%", borderRadius: "50%", overflow: "hidden", background: MIST, boxShadow: "inset 0 0 0 1px rgba(31,79,143,.25)" }}>
      <img src={src} alt={alt} draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: position, display: "block" }} />
    </div>
  </div>
);

/** A Delft-style tile: cobalt border, curled corner ornaments and a ringed medallion holding the drawing. */
export const DelftTile = ({ children }: { children: React.ReactNode }) => {
  const corner = "M2 2 C 2 13, 7 18, 15 18 C 11 14, 11 9, 15 7 C 18 6, 20 9, 18 11 M2 2 C 13 2, 18 7, 18 15 C 14 11, 9 11, 7 15 C 6 18, 9 20, 11 18";
  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        aspectRatio: "1 / 1",
        background: `${glazeGrain(0.12)}, ${GLOSS}`,
        borderRadius: 6,
        boxShadow: "0 24px 38px -26px rgba(20,50,92,.6), 0 1px 3px rgba(20,50,92,.12)",
      }}
    >
      <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
        <rect x="3.2" y="3.2" width="93.6" height="93.6" rx="1.4" fill="none" stroke={COBALT} strokeWidth="1.1" vectorEffect="non-scaling-stroke" />
        <rect x="5.4" y="5.4" width="89.2" height="89.2" fill="none" stroke={COBALT_SOFT} strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
      </svg>
      {[0, 90, 180, 270].map((r) => (
        <svg
          key={r}
          aria-hidden
          viewBox="0 0 22 22"
          width="15%"
          style={{
            position: "absolute",
            top: r === 0 || r === 90 ? "6.5%" : undefined,
            bottom: r === 180 || r === 270 ? "6.5%" : undefined,
            left: r === 0 || r === 270 ? "6.5%" : undefined,
            right: r === 90 || r === 180 ? "6.5%" : undefined,
            transform: `rotate(${r}deg)`,
          }}
        >
          <path d={corner} fill="none" stroke={COBALT} strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="3.2" cy="3.2" r="1.6" fill={COBALT} />
        </svg>
      ))}
      <div
        className="flex items-center justify-center"
        style={{
          position: "absolute",
          inset: "16%",
          borderRadius: "50%",
          border: `1.5px solid ${COBALT}`,
          boxShadow: `0 0 0 4px rgba(255,255,255,.9), 0 0 0 5px ${COBALT_SOFT}`,
          color: COBALT,
        }}
      >
        {children}
      </div>
    </div>
  );
};

/** A brushed divider: a fine line with a small four-petal flower and two leaves (drawn with pathLength for DrawOnView). */
export const Sprig = ({ width = 200, color = COBALT }: { width?: number; color?: string }) => (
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

/** A small hydrangea floret (four petals). */
export const Floret = ({ size = 12, color = COBALT_SOFT, center = "#ffffff" }: { size?: number; color?: string; center?: string }) => (
  <svg aria-hidden width={size} height={size} viewBox="0 0 20 20" style={{ display: "block" }}>
    {[0, 90, 180, 270].map((r) => (
      <path key={r} d="M10 10 C 6 7, 6.5 2, 10 1.5 C 13.5 2, 14 7, 10 10 Z" fill={color} transform={`rotate(${r + 45} 10 10)`} />
    ))}
    <circle cx="10" cy="10" r="1.7" fill={center} />
  </svg>
);

/** The double cobalt rule round an invitation card (absolutely placed in a relative card). */
export const CardRules = ({ inset = 8, gap = 4 }: { inset?: number; gap?: number }) => (
  <>
    <span aria-hidden className="pointer-events-none" style={{ position: "absolute", inset, border: `1.4px solid ${COBALT}`, borderRadius: 2 }} />
    <span aria-hidden className="pointer-events-none" style={{ position: "absolute", inset: inset + gap, border: `0.6px solid ${COBALT_SOFT}` }} />
  </>
);
