import { useEffect, useState } from "react";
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

export const EnvelopeTemplate = ({ wedding, locations = [] }: EnvelopeTemplateProps) => {
  const [opened, setOpened] = useState(false);
  const [now, setNow] = useState(() => Date.now());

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
        </section>
      )}

      {opened && (
        <div style={{ animation: "envFadeUp 1.1s ease both" }}>
          {/* 2. Invitation card */}
          <section style={{ textAlign: "center", padding: "96px 24px 88px", maxWidth: 600, margin: "0 auto" }}>
            <p style={{ ...smallCaps, color: MUTED }}>Joyfully invite you to their wedding</p>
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
