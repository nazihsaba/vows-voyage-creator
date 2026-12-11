import { lazy, Suspense, useEffect, useState } from "react";
import { parseLocalDate } from "@/lib/weddingDate";
import { formatTimeTo12Hour } from "@/lib/formatTime";

/**
 * Envelope Ivory — a wax-sealed envelope that opens onto an ivory invitation card.
 * Order of screens: sealed envelope -> invitation card (names, date, venue)
 * -> countdown band -> venue -> wedding-day schedule.
 * Date, times, names and venue all come from the couple's form (wedding + locations).
 */

const IVORY = "#faf6f1";
const IVORY_DARK = "#efe6da";
const INK = "#3a302c";
const MUTED = "#7b6c66";
const GOLD = "#b79c78";
const GOLD_LIGHT = "#e3cfa8";
const MOCHA = "#5b443b";
const MOCHA_DEEP = "#3c2c26";
const BAND_TEXT = "#efe4d8";

const SERIF = "var(--font-template-title, Georgia, 'Times New Roman', serif)";
const BODY = "var(--font-template-body, Georgia, 'Times New Roman', serif)";

const smallCaps: React.CSSProperties = {
  textTransform: "uppercase",
  letterSpacing: "0.24em",
  fontSize: 11,
  fontFamily: BODY,
};

const KEYFRAMES = `
@keyframes envFadeUp { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
@keyframes envSealPulse { 0%, 100% { transform: translate(-50%, -50%) scale(1); } 50% { transform: translate(-50%, -50%) scale(1.05); } }
`;

const pad = (n: number) => String(n).padStart(2, "0");

/** Turns "16:30" or "16:30:00" into a Google Calendar stamp like 20270731T163000. */
const calendarStamp = (date: Date, time?: string, addHours = 0) => {
  const match = (time || "").match(/^(\d{1,2}):(\d{2})/);
  const hours = match ? Number(match[1]) : 16;
  const minutes = match ? Number(match[2]) : 0;
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hours, minutes);
  const end = new Date(start.getTime() + addHours * 3600000);
  const fmt = (d: Date) =>
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  return `${fmt(start)}/${fmt(end)}`;
};

interface WeddingData {
  groom_name?: string | null;
  bride_name?: string | null;
  wedding_date?: string | null;
}

interface LocationData {
  type: string;
  location_name?: string | null;
  location_link?: string | null;
  time?: string | null;
}

interface EnvelopeTemplateProps {
  wedding: WeddingData;
  locations: LocationData[];
  isPreview?: boolean;
}

const EnvelopeHero3D = lazy(() => import("./EnvelopeHero3D"));

const hasWebGL = () => {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
};

/* ---------- Decorative art (original SVG drawings) ---------- */

/** Sage greenery hanging from the top edge of the card. */
const GreeneryGarland = () => (
  <svg viewBox="0 0 360 110" aria-hidden width="100%" style={{ display: "block", maxWidth: 360, margin: "0 auto" }}>
    <defs>
      <linearGradient id="env-leaf" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#a9b89a" />
        <stop offset="1" stopColor="#5f7352" />
      </linearGradient>
    </defs>
    <path d="M10 6 C 90 40, 150 10, 200 34 S 320 30, 352 8" fill="none" stroke="#7f8f6c" strokeWidth="1.6" />
    {[
      [28, 22, -35], [52, 34, 30], [78, 26, -20], [104, 40, 40], [130, 24, -30],
      [160, 36, 25], [188, 28, -40], [214, 40, 30], [242, 26, -25], [270, 38, 35],
      [298, 24, -30], [326, 34, 28], [346, 14, -15],
    ].map(([x, y, rot], i) => (
      <ellipse key={i} cx={x} cy={y} rx="13" ry="6" fill="url(#env-leaf)" transform={`rotate(${rot} ${x} ${y})`} />
    ))}
    {[[70, 58], [150, 66], [236, 60], [312, 66]].map(([x, y], i) => (
      <g key={`b${i}`}>
        <circle cx={x} cy={y} r="5" fill="#f7f2ea" stroke="#d8cdbd" strokeWidth="0.6" />
        <circle cx={x + 6} cy={y + 8} r="4" fill="#f7f2ea" stroke="#d8cdbd" strokeWidth="0.6" />
      </g>
    ))}
  </svg>
);

/** Gold chandelier with candle lights and crystal drops, hanging from the garland. */
const Chandelier = () => (
  <svg viewBox="0 0 120 130" aria-hidden width={84} style={{ display: "block", margin: "0 auto" }}>
    <defs>
      <linearGradient id="env-gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f1dfb8" />
        <stop offset="0.5" stopColor="#c4a274" />
        <stop offset="1" stopColor="#8a6d48" />
      </linearGradient>
      <radialGradient id="env-crystal" cx="0.35" cy="0.3" r="0.7">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor="#d9e4ea" />
      </radialGradient>
    </defs>
    <line x1="60" y1="0" x2="60" y2="28" stroke="#b79c78" strokeWidth="1.2" />
    <circle cx="60" cy="32" r="5" fill="url(#env-gold)" />
    <path d="M24 56 Q60 40 96 56" fill="none" stroke="url(#env-gold)" strokeWidth="2.5" />
    <line x1="60" y1="36" x2="60" y2="50" stroke="#b79c78" strokeWidth="1.2" />
    {[24, 42, 78, 96].map((x, i) => (
      <g key={i}>
        <line x1={x} y1={56} x2={x} y2={68} stroke="#b79c78" strokeWidth="1.4" />
        <rect x={x - 4} y={68} width="8" height="14" rx="2" fill="#faf3e4" stroke="#c4a274" strokeWidth="0.6" />
        <path d={`M${x} 64 q-2 -3 0 -6 q2 3 0 6`} fill="#e9b85c" />
        <path d={`M${x - 2} 84 l2 10 l2 -10 z`} fill="url(#env-crystal)" stroke="#b9c9d2" strokeWidth="0.4" />
      </g>
    ))}
    <ellipse cx="60" cy="58" rx="36" ry="6" fill="none" stroke="url(#env-gold)" strokeWidth="2" />
    {[36, 60, 84].map((x, i) => (
      <g key={`c${i}`}>
        <rect x={x - 3} y="82" width="6" height="16" rx="1.5" fill="url(#env-gold)" />
        <path d={`M${x} 98 l-5 14 h10 z`} fill="url(#env-crystal)" stroke="#b9c9d2" strokeWidth="0.5" />
      </g>
    ))}
    <circle cx="60" cy="124" r="3.5" fill="url(#env-crystal)" stroke="#b9c9d2" strokeWidth="0.5" />
  </svg>
);

/** A vintage dining scene: aged wood table, lace-edged linen runner, brass candles,
 *  bentwood chairs and soft florals, with paper grain and a faded vignette. */
const DiningTable = () => (
  <svg viewBox="0 0 480 220" aria-hidden width="100%" style={{ display: "block", maxWidth: 480, margin: "0 auto" }}>
    <defs>
      <linearGradient id="vt-wood" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#b38a62" />
        <stop offset="0.55" stopColor="#8f6842" />
        <stop offset="1" stopColor="#5e4029" />
      </linearGradient>
      <linearGradient id="vt-wood-edge" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6e4c30" />
        <stop offset="1" stopColor="#3f2a1a" />
      </linearGradient>
      <linearGradient id="vt-bent" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#7a5635" />
        <stop offset="0.5" stopColor="#b58b60" />
        <stop offset="1" stopColor="#6b4a2d" />
      </linearGradient>
      <linearGradient id="vt-linen" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f6efe2" />
        <stop offset="1" stopColor="#e6dac5" />
      </linearGradient>
      <linearGradient id="vt-brass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f2dca6" />
        <stop offset="0.5" stopColor="#b88f55" />
        <stop offset="1" stopColor="#7a5a2e" />
      </linearGradient>
      <radialGradient id="vt-flame" cx="0.5" cy="0.6" r="0.6">
        <stop offset="0" stopColor="#fff6d6" />
        <stop offset="0.5" stopColor="#f6c35e" />
        <stop offset="1" stopColor="#f6c35e" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="vt-leaf" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#a9b7a0" />
        <stop offset="1" stopColor="#5d6f57" />
      </linearGradient>
      <pattern id="vt-cane" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="6" height="6" fill="#c9a77c" />
        <line x1="0" y1="0" x2="0" y2="6" stroke="#8f6842" strokeWidth="1" opacity="0.5" />
      </pattern>
      <filter id="vt-grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="noise" />
        <feColorMatrix type="saturate" values="0" in="noise" result="mono" />
        <feComponentTransfer in="mono"><feFuncA type="table" tableValues="0 0.18" /></feComponentTransfer>
        <feBlend in2="SourceGraphic" mode="multiply" />
      </filter>
      <radialGradient id="vt-vignette" cx="0.5" cy="0.5" r="0.7">
        <stop offset="0.6" stopColor="#8a6a4a" stopOpacity="0" />
        <stop offset="1" stopColor="#5e4029" stopOpacity="0.28" />
      </radialGradient>
    </defs>

    <g filter="url(#vt-grain)">
      {/* bentwood chairs behind the table */}
      {[30, 110, 190, 270, 350, 430].map((x) => (
        <g key={`bc${x}`} opacity="0.85">
          <path d={`M${x} 92 Q${x + 26} 62 ${x + 52} 92`} fill="none" stroke="url(#vt-bent)" strokeWidth="5" strokeLinecap="round" />
          <path d={`M${x + 4} 100 Q${x + 26} 80 ${x + 48} 100`} fill="none" stroke="url(#vt-bent)" strokeWidth="3" />
          <line x1={x + 4} y1="100" x2={x + 4} y2="122" stroke="#6b4a2d" strokeWidth="3" />
          <line x1={x + 48} y1="100" x2={x + 48} y2="122" stroke="#6b4a2d" strokeWidth="3" />
        </g>
      ))}

      {/* table top with visible thickness */}
      <path d="M22 96 L458 96 L470 110 L10 110 Z" fill="url(#vt-wood)" />
      <rect x="10" y="110" width="460" height="10" fill="url(#vt-wood-edge)" />
      {/* wood grain lines */}
      {[100, 104, 108].map((y) => (
        <path key={y} d={`M30 ${y} Q150 ${y - 2} 260 ${y} T450 ${y}`} fill="none" stroke="#4a3220" strokeOpacity="0.18" strokeWidth="0.8" />
      ))}

      {/* lace-edged linen runner */}
      <path d="M120 97 L360 97 L366 108 L114 108 Z" fill="url(#vt-linen)" stroke="#d8cbb3" strokeWidth="0.6" />
      {Array.from({ length: 12 }).map((_, i) => (
        <path key={`lace${i}`} d={`M${118 + i * 20} 108 q5 5 10 0`} fill="none" stroke="#e9dfcc" strokeWidth="1" />
      ))}

      {/* brass candlesticks with cream candles and soft flames */}
      {[150, 330].map((x) => (
        <g key={`cd${x}`}>
          <rect x={x - 1.5} y="58" width="3" height="32" fill="#f7f0e0" />
          <path d={`M${x - 6} 90 Q${x} 84 ${x + 6} 90 L${x + 4} 96 L${x - 4} 96 Z`} fill="url(#vt-brass)" />
          <rect x={x - 4} y="94" width="8" height="3" fill="url(#vt-brass)" />
          <ellipse cx={x} cy="54" rx="11" ry="14" fill="url(#vt-flame)" opacity="0.85" />
          <path d={`M${x} 46 Q${x + 2} 52 ${x} 58 Q${x - 2} 52 ${x} 46 Z`} fill="#fff3c4" />
        </g>
      ))}

      {/* flower centrepieces: blush and cream blooms with sage foliage */}
      {[90, 240, 390].map((cx) => (
        <g key={`fl${cx}`}>
          <path d={`M${cx - 30} 98 Q${cx - 10} 78 ${cx} 92`} fill="none" stroke="#6c7a5f" strokeWidth="1" />
          <ellipse cx={cx - 22} cy="88" rx="9" ry="4" fill="url(#vt-leaf)" transform={`rotate(-30 ${cx - 22} 88)`} />
          <ellipse cx={cx + 22} cy="86" rx="9" ry="4" fill="url(#vt-leaf)" transform={`rotate(28 ${cx + 22} 86)`} />
          {[
            [-18, 72, 7, "#e9c9bd"], [-4, 64, 8, "#f5ece0"], [12, 70, 7, "#e2b9a8"],
            [-10, 80, 6, "#faf4ea"], [8, 82, 6, "#f0d6c8"], [22, 76, 5, "#f5ece0"],
          ].map(([dx, dy, r, fill], i) => (
            <g key={i}>
              <circle cx={cx + Number(dx)} cy={Number(dy)} r={Number(r)} fill={fill as string} stroke="#b89a84" strokeOpacity="0.4" strokeWidth="0.6" />
              <circle cx={cx + Number(dx)} cy={Number(dy)} r={Number(r) * 0.35} fill="#c9a77c" opacity="0.6" />
            </g>
          ))}
        </g>
      ))}

      {/* front chairs with cane seats and bentwood backs */}
      {[60, 170, 280, 390].map((x) => (
        <g key={`fc${x}`}>
          <path d={`M${x} 150 Q${x + 36} 118 ${x + 72} 150`} fill="none" stroke="url(#vt-bent)" strokeWidth="6" strokeLinecap="round" />
          <path d={`M${x + 6} 138 Q${x + 36} 124 ${x + 66} 138`} fill="none" stroke="url(#vt-bent)" strokeWidth="3.5" />
          <rect x={x + 4} y="148" width="64" height="12" rx="2" fill="url(#vt-cane)" stroke="#6b4a2d" strokeWidth="1" />
          <line x1={x + 8} y1="160" x2={x + 4} y2="206" stroke="#5a3d24" strokeWidth="4" strokeLinecap="round" />
          <line x1={x + 64} y1="160" x2={x + 68} y2="206" stroke="#5a3d24" strokeWidth="4" strokeLinecap="round" />
          <path d={`M${x + 6} 170 L${x + 66} 170`} stroke="#5a3d24" strokeWidth="2" opacity="0.6" />
        </g>
      ))}

      {/* table legs */}
      <rect x="50" y="120" width="10" height="90" fill="url(#vt-wood-edge)" />
      <rect x="420" y="120" width="10" height="90" fill="url(#vt-wood-edge)" />
    </g>

    {/* faded vintage vignette */}
    <rect x="0" y="0" width="480" height="220" fill="url(#vt-vignette)" pointerEvents="none" />
  </svg>
);

export const EnvelopeTemplate = ({ wedding, locations = [] }: EnvelopeTemplateProps) => {
  const [opened, setOpened] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [webgl] = useState(hasWebGL);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const groom = (wedding?.groom_name || "").trim();
  const bride = (wedding?.bride_name || "").trim();
  const names = [groom, bride].filter(Boolean).join(" & ");
  const initials = [groom, bride]
    .filter(Boolean)
    .map((n) => n.charAt(0).toUpperCase())
    .join("&");

  const weddingDate = wedding?.wedding_date ? parseLocalDate(wedding.wedding_date) : null;
  const dateLabel = weddingDate
    ? weddingDate.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
    : "";

  const ceremony = locations.find((l) => l.type === "ceremony");
  const venue = locations.find((l) => l.type === "venue");
  const welcome = locations.find((l) => l.type === "welcome_drink");
  const mainPlace = venue || ceremony;
  const mainPlaceName = mainPlace?.location_name || "";
  const directionsHref =
    mainPlace?.location_link ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mainPlaceName)}`;

  const calendarHref = weddingDate
    ? `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
        `${names} Wedding`,
      )}&dates=${calendarStamp(weddingDate, ceremony?.time || mainPlace?.time, 4)}&location=${encodeURIComponent(
        mainPlaceName,
      )}`
    : "";

  const remaining = weddingDate ? Math.max(0, weddingDate.getTime() - now) : 0;
  const countdown = [
    { label: "Days", value: Math.floor(remaining / 86400000) },
    { label: "Hours", value: Math.floor((remaining % 86400000) / 3600000) },
    { label: "Minutes", value: Math.floor((remaining % 3600000) / 60000) },
    { label: "Seconds", value: Math.floor((remaining % 60000) / 1000) },
  ];

  const schedule = [
    welcome && {
      key: "welcome",
      time: welcome.time,
      title: "Guest Arrival & Welcome Drinks",
      text: "Guests arrive and enjoy light refreshments before the ceremony begins.",
      place: welcome.location_name,
    },
    ceremony && {
      key: "ceremony",
      time: ceremony.time,
      title: "Ceremony",
      text: "The wedding ceremony with vows, ring exchange and official signing.",
      place: ceremony.location_name,
    },
    venue && {
      key: "venue",
      time: venue.time,
      title: "Celebration",
      text: "Dinner, toasts and dancing until late.",
      place: venue.location_name,
    },
  ].filter(Boolean) as Array<{ key: string; time: string; title: string; text: string; place: string }>;

  return (
    <div style={{ background: IVORY, color: INK, fontFamily: BODY, overflow: "hidden" }}>
      <style>{KEYFRAMES}</style>

      {/* 1. Sealed envelope */}
      {!opened && (
        <section
          style={{
            minHeight: "100svh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: `radial-gradient(120% 90% at 50% 20%, #7c5f53 0%, ${MOCHA} 50%, ${MOCHA_DEEP} 100%)`,
            padding: 24,
          }}
        >
          {webgl && (
            <Suspense fallback={null}>
              <div style={{ width: "100%", maxWidth: 520 }}>
                <EnvelopeHero3D onOpen={() => setOpened(true)} />
              </div>
            </Suspense>
          )}
          {!webgl && (
          <button
            type="button"
            onClick={() => setOpened(true)}
            aria-label="Open the invitation"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 28,
            }}
          >
            <div
              style={{
                position: "relative",
                width: "min(300px, 78vw)",
                height: "min(200px, 52vw)",
                background: IVORY,
                boxShadow: "0 24px 50px rgba(0,0,0,0.35)",
                borderRadius: 3,
              }}
            >
              {/* envelope flap */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background: IVORY_DARK,
                  clipPath: "polygon(0 0, 50% 55%, 100% 0, 100% 100%, 0 100%)",
                }}
              />
              {/* wax seal */}
              <div
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "52%",
                  width: 74,
                  height: 74,
                  borderRadius: "50%",
                  transform: "translate(-50%, -50%)",
                  background: `radial-gradient(circle at 35% 30%, ${GOLD_LIGHT}, ${GOLD} 60%, #8a6d48)`,
                  boxShadow: "0 4px 10px rgba(0,0,0,0.3)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#fffaf3",
                  fontFamily: SERIF,
                  fontSize: 18,
                  animation: "envSealPulse 2.8s ease-in-out infinite",
                }}
              >
                {initials || "&"}
              </div>
            </div>
            <span style={{ ...smallCaps, color: GOLD_LIGHT }}>Tap the seal to open</span>
          </button>
          )}
        </section>
      )}

      {opened && (
        <div style={{ animation: "envFadeUp 1.1s ease both" }}>
          {/* 2. Invitation card */}
          <section style={{ textAlign: "center", padding: "0 24px 88px", maxWidth: 600, margin: "0 auto" }}>
            <GreeneryGarland />
            <div style={{ marginTop: -10 }}>
              <Chandelier />
            </div>
            <p style={{ ...smallCaps, color: MUTED, marginTop: 18 }}>Joyfully invite you to their wedding</p>
            <h1 style={{ margin: "26px 0 0", fontFamily: SERIF, fontWeight: 400, fontSize: 44, lineHeight: 1.15 }}>
              {names}
            </h1>
            <div aria-hidden style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 10, margin: "34px 0" }}>
              <span style={{ width: 54, height: 1, background: GOLD }} />
              <span style={{ width: 5, height: 5, borderRadius: 999, background: GOLD }} />
              <span style={{ width: 54, height: 1, background: GOLD }} />
            </div>
            <p style={{ margin: 0, fontFamily: SERIF, fontSize: 24 }}>{dateLabel}</p>
            {mainPlaceName && (
              <p style={{ margin: "14px 0 0", ...smallCaps, color: MUTED }}>{mainPlaceName}</p>
            )}
          </section>

          <div style={{ padding: "0 24px 56px", maxWidth: 560, margin: "0 auto" }}>
            <DiningTable />
          </div>

          {/* 3. Countdown band */}
          <section style={{ background: MOCHA, color: BAND_TEXT }}>
            <div style={{ textAlign: "center", padding: "72px 20px 78px" }}>
              <p style={{ ...smallCaps, color: GOLD_LIGHT }}>To the most special day of our lives</p>
              <h2 style={{ margin: "18px 0 0", fontFamily: SERIF, fontWeight: 400, fontSize: 30, color: "#fffaf3" }}>
                Countdown
              </h2>
              <div
                dir="ltr"
                style={{ display: "flex", justifyContent: "center", gap: "clamp(14px, 6vw, 40px)", marginTop: 30 }}
              >
                {countdown.map((u) => (
                  <div key={u.label} style={{ minWidth: 56 }}>
                    <div style={{ fontFamily: SERIF, fontSize: "clamp(34px, 9vw, 50px)", lineHeight: 1, color: "#fffaf3" }}>
                      {u.label === "Days" ? String(u.value).padStart(3, "0") : pad(u.value)}
                    </div>
                    <div style={{ ...smallCaps, fontSize: 9, color: GOLD_LIGHT, marginTop: 10 }}>{u.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 4. Venue */}
          {mainPlaceName && (
            <section style={{ textAlign: "center", padding: "88px 24px 40px", maxWidth: 600, margin: "0 auto" }}>
              <p style={{ ...smallCaps, color: GOLD }}>The Venue</p>
              <h2 style={{ margin: "18px 0 0", fontFamily: SERIF, fontWeight: 400, fontSize: 30 }}>{mainPlaceName}</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 14, maxWidth: 320, margin: "34px auto 0" }}>
                <a
                  href={directionsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ ...smallCaps, color: INK, border: `1px solid ${GOLD}`, padding: "14px 0", textDecoration: "none" }}
                >
                  Get directions
                </a>
                {calendarHref && (
                  <a
                    href={calendarHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ ...smallCaps, color: INK, border: `1px solid ${GOLD}`, padding: "14px 0", textDecoration: "none" }}
                  >
                    Add to calendar
                  </a>
                )}
              </div>
            </section>
          )}

          {/* 5. Wedding-day schedule */}
          {schedule.length > 0 && (
            <section style={{ textAlign: "center", padding: "72px 24px 96px", maxWidth: 560, margin: "0 auto" }}>
              <p style={{ ...smallCaps, color: GOLD }}>Wedding day</p>
              {dateLabel && <h2 style={{ margin: "16px 0 0", fontFamily: SERIF, fontWeight: 400, fontSize: 30 }}>{dateLabel}</h2>}
              <div style={{ marginTop: 44, display: "flex", flexDirection: "column", gap: 40 }}>
                {schedule.map((item) => (
                  <div key={item.key}>
                    <p style={{ margin: 0, fontFamily: SERIF, fontSize: 26 }}>{formatTimeTo12Hour(item.time) || "TBA"}</p>
                    <p style={{ margin: "10px 0 0", ...smallCaps, fontSize: 12, color: INK }}>{item.title}</p>
                    <p style={{ margin: "10px auto 0", maxWidth: 380, fontSize: 16, lineHeight: 1.7, color: MUTED }}>
                      {item.text}
                    </p>
                    {item.place && <p style={{ margin: "8px 0 0", fontSize: 14, color: GOLD }}>{item.place}</p>}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
