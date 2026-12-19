import { useId } from "react";
import { GOLD } from "./rideauxTheme";

/**
 * Small drawn pieces for Rideaux: the silk tassel tiebacks that hold the drapes, a festoon
 * swag rule for between sections, and a tiny gilt diamond.
 */

/** A twisted silk cord with a heavy tassel, as it hangs from a tieback. Drawn at 40×132. */
export const Tassel = ({ height = 120, className, style }: { height?: number; className?: string; style?: React.CSSProperties }) => {
  const id = useId().replace(/:/g, "");
  const threads = Array.from({ length: 17 }, (_, i) => {
    const t = i / 16;
    const x0 = 13.5 + t * 13;
    const x1 = 9 + t * 22 + Math.sin(i * 2.1) * 0.8;
    const len = 124 + Math.sin(i * 1.7) * 2.5 + Math.cos(i * 0.9) * 1.5;
    return { d: `M${x0.toFixed(2)} 76 C ${x0.toFixed(2)} 96, ${x1.toFixed(2)} 104, ${x1.toFixed(2)} ${len.toFixed(2)}`, light: i % 3 === 1 };
  });
  return (
    <svg aria-hidden viewBox="0 0 40 132" width={(height * 40) / 132} height={height} className={className} style={{ overflow: "visible", ...style }}>
      <defs>
        <linearGradient id={`${id}g`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#7d602f" />
          <stop offset=".32" stopColor="#d9bd84" />
          <stop offset=".5" stopColor="#f4e5bf" />
          <stop offset=".7" stopColor="#c4a264" />
          <stop offset="1" stopColor="#76592a" />
        </linearGradient>
        <radialGradient id={`${id}b`} cx=".36" cy=".32" r=".7">
          <stop offset="0" stopColor="#fbf0d2" />
          <stop offset=".45" stopColor="#caa96b" />
          <stop offset="1" stopColor="#6f5426" />
        </radialGradient>
      </defs>
      {/* the hanging cord, two strands twisted together */}
      <path d="M20 0 C 19 10, 21 18, 20 30" fill="none" stroke="#8c6d38" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M20 0 C 19 10, 21 18, 20 30" fill="none" stroke="#e8d3a2" strokeWidth="3.4" strokeDasharray="1.6 2.2" />
      {/* the ball */}
      <circle cx="20" cy="35" r="6.2" fill={`url(#${id}b)`} />
      {/* the domed head and its whipped collar */}
      <path d="M12.5 58 C 12 48, 15.5 41, 20 41 C 24.5 41, 28 48, 27.5 58 Z" fill={`url(#${id}g)`} />
      <path d="M13.5 48 Q 20 51 26.5 48 M12.8 52.5 Q 20 55.5 27.2 52.5" fill="none" stroke="#7d602f" strokeWidth=".6" opacity=".7" />
      <rect x="11.5" y="58" width="17" height="5.5" rx="2" fill={`url(#${id}g)`} />
      <rect x="12.5" y="63.5" width="15" height="12.5" rx="2.5" fill={`url(#${id}g)`} opacity=".95" />
      <path d="M12.5 66 H27.5 M12.5 69 H27.5 M12.5 72 H27.5" stroke="#7d602f" strokeWidth=".45" opacity=".6" />
      {/* the fringe */}
      <g strokeLinecap="round" fill="none">
        {threads.map((th, i) => (
          <path key={i} d={th.d} stroke={th.light ? "#f0deb2" : i % 2 ? "#b89553" : "#a3823f"} strokeWidth={th.light ? 0.9 : 1.25} />
        ))}
      </g>
      <path d="M11 76 H29" stroke="#6f5426" strokeWidth="1" opacity=".55" />
    </svg>
  );
};

/** A twisted silk cord drawn along a path, for the tiebacks. */
export const Cord = ({ d, width = 4.2 }: { d: string; width?: number }) => (
  <g fill="none" strokeLinecap="round">
    <path d={d} stroke="#7a5d2c" strokeWidth={width + 1.2} opacity=".35" transform="translate(0 1.6)" />
    <path d={d} stroke="#9b7b42" strokeWidth={width} />
    <path d={d} stroke="#ecd7a6" strokeWidth={width} strokeDasharray={`${(width * 0.42).toFixed(2)} ${(width * 0.62).toFixed(2)}`} />
    <path d={d} stroke="#fff6dc" strokeWidth={width * 0.22} opacity=".5" transform={`translate(0 ${(-width * 0.22).toFixed(2)})`} />
  </g>
);

/** A festoon swag in fine gold line: two loops caught at three points, with little drops. */
export const SwagRule = ({ width = 180, color = GOLD, className, style }: { width?: number; color?: string; className?: string; style?: React.CSSProperties }) => (
  <svg aria-hidden viewBox="0 0 180 34" width={width} height={(width * 34) / 180} className={className} style={style}>
    <g fill="none" stroke={color} strokeWidth="1" strokeLinecap="round">
      <path d="M6 6 C 26 30, 64 30, 90 6 C 116 30, 154 30, 174 6" />
      <path d="M14 7 C 32 24, 62 24, 82 8" opacity=".55" />
      <path d="M98 8 C 118 24, 148 24, 166 7" opacity=".55" />
      <path d="M6 6 V 16 M90 6 V 18 M174 6 V 16" />
    </g>
    <g fill={color}>
      <circle cx="6" cy="5" r="2.2" />
      <circle cx="90" cy="5" r="2.6" />
      <circle cx="174" cy="5" r="2.2" />
      <path d="M4.4 16 h3.2 l-1.6 5 z M88.2 18 h3.6 l-1.8 6 z M172.4 16 h3.2 l-1.6 5 z" />
    </g>
  </svg>
);

/** A tiny gilt diamond between words. */
export const Diamond = ({ size = 7, color = GOLD, style }: { size?: number; color?: string; style?: React.CSSProperties }) => (
  <span aria-hidden style={{ display: "inline-block", width: size, height: size, transform: "rotate(45deg)", border: `1px solid ${color}`, ...style }} />
);

/** A fine gold rule that fades out at both ends, with a diamond at its centre. */
export const HairRule = ({ width = 140, color = GOLD }: { width?: number; color?: string }) => (
  <span aria-hidden className="inline-flex items-center" style={{ width, gap: 8 }}>
    <span style={{ flex: 1, height: 1, background: `linear-gradient(90deg, transparent, ${color})` }} />
    <Diamond size={5} color={color} />
    <span style={{ flex: 1, height: 1, background: `linear-gradient(270deg, transparent, ${color})` }} />
  </span>
);

