import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, MapPin, Music } from "lucide-react";
import aureaLogo from "@/assets/aureaLogoFullColored.png";
import { RsvpSection } from "@/components/templates/RsvpSection";
import TapToPlayMusic from "@/components/templates/TapToPlayMusic";
import { useTemplateAudio } from "@/hooks/useTemplateAudio";
import { applyFadeLoop } from "@/lib/audioFadeLoop";
import { formatTimeTo12Hour } from "@/lib/formatTime";
import { getCountdownTarget, parseLocalDate } from "@/lib/weddingDate";
import {
  EngagementBlockId,
  EngagementDesign,
  engagementInitials,
  resolveFont,
  resolvePalette,
  withAlpha,
} from "@/lib/engagementDesign";
import { Diamond, MonogramCrest, OrnamentRule, RingsMark, Sparkles } from "./engagementArt";

/** The invitation row (or a draft of it). Extra keys such as `_activeLink` are passed through to RSVP. */
export interface EngagementInviteWedding {
  bride_name?: string | null;
  groom_name?: string | null;
  wedding_date?: string | null;
  main_description?: string | null;
  main_picture_url?: string | null;
  main_picture_position_y?: number | null;
  audio_url?: string | null;
  audio_start_time?: number | null;
  audio_end_time?: number | null;
  rsvp_deadline?: string | null;
  wishes_enabled?: boolean | null;
  [key: string]: unknown;
}

export interface EngagementInviteProps {
  wedding: EngagementInviteWedding;
  design: EngagementDesign;
  gallery?: { id: string; image_url: string; position_y?: number | null }[];
  /**
   * true inside the customizer's phone preview: no music, nothing fixed to the
   * screen, and empty blocks show a hint so the couple knows they exist.
   */
  embedded?: boolean;
  isPreview?: boolean;
  invitees?: Record<string, unknown>[];
  rsvpResponses?: Record<string, boolean | null>;
  handleRsvpToggle?: (inviteeId: string, isAttending: boolean | null) => void;
  handleRsvpSubmit?: (wishesMessage?: string) => void;
  numberOfPersons?: number;
  isRsvpDeadlinePassed?: boolean;
  submittingRsvp?: boolean;
}

const SERIF = "'Cormorant Garamond', serif";
const DISPLAY = "'Playfair Display', serif";
const SANS = "'Jost', sans-serif";

const getDateParts = (value?: string | null) => {
  const d = parseLocalDate(value);
  if (!value || isNaN(d.getTime())) return null;
  return {
    day: d.getDate(),
    monthNum: d.getMonth() + 1,
    month: d.toLocaleDateString("en-GB", { month: "long" }),
    year: d.getFullYear(),
    weekday: d.toLocaleDateString("en-GB", { weekday: "long" }),
  };
};

const pad2 = (n: number) => String(n).padStart(2, "0");

const useCountdown = (target: Date) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const diff = Math.max(0, target.getTime() - now);
  return {
    valid: !isNaN(target.getTime()),
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff / 3_600_000) % 24),
    minutes: Math.floor((diff / 60_000) % 60),
  };
};

const SECTION_TITLES: Record<EngagementBlockId, string> = {
  cover: "",
  message: "Our news",
  countdown: "Counting down",
  location: "The celebration",
  rsvp: "Kindly reply",
  gallery: "Our moments",
};

export const EngagementInvite = ({
  wedding,
  design,
  gallery = [],
  embedded = false,
  isPreview = false,
  invitees = [],
  rsvpResponses = {},
  handleRsvpToggle,
  handleRsvpSubmit,
  numberOfPersons = 0,
  isRsvpDeadlinePassed = false,
  submittingRsvp = false,
}: EngagementInviteProps) => {
  const palette = resolvePalette(design);
  const font = resolveFont(design);
  const layout = design.layout;
  const isDark = !!palette.dark;

  const ink = palette.text;
  const acc = palette.accent;
  const bg = palette.background;
  const soft = palette.soft;
  const line = withAlpha(ink, 0.16);
  const muted = withAlpha(ink, 0.74);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrl = embedded ? null : wedding?.audio_url;
  const { showTapToPlay, handleTapToPlay, isMusicUnlocked, setAudioElement } = useTemplateAudio(
    audioRef,
    audioUrl,
    wedding?.audio_start_time,
  );

  const countdownTarget = useMemo(
    () => getCountdownTarget(wedding?.wedding_date, design.venueTime ? `${design.venueTime}:00`.slice(0, 8) : null),
    [wedding?.wedding_date, design.venueTime],
  );
  const countdown = useCountdown(countdownTarget);
  const countdownParts = [
    { value: countdown.days, label: "Days" },
    { value: countdown.hours, label: "Hours" },
    { value: countdown.minutes, label: "Minutes" },
  ];

  const first = wedding?.bride_name || "Her name";
  const second = wedding?.groom_name || "His name";
  const date = getDateParts(wedding?.wedding_date);
  const longDate = date ? `${date.day} ${date.month} ${date.year}` : embedded ? "Pick a date" : "";
  const photo = wedding?.main_picture_url || null;
  const photoPosition = `50% ${wedding?.main_picture_position_y ?? 50}%`;
  const time = design.venueTime ? formatTimeTo12Hour(design.venueTime) : "";

  const visible = design.order.filter((id) => id === "cover" || !design.hidden.includes(id));

  // ---------- shared type ----------
  const label = (size = 11, color = acc, family = layout === "modern" ? SANS : SERIF): React.CSSProperties => ({
    fontFamily: family,
    fontSize: size,
    fontWeight: family === SANS ? 400 : 600,
    letterSpacing: "0.3em",
    textTransform: "uppercase",
    color,
  });

  const names = (mult: number, color = acc): React.CSSProperties => ({
    fontFamily: font.family,
    fontSize: `calc(${font.size} * ${embedded ? mult * 0.85 : mult})`,
    fontWeight: font.weight,
    fontStyle: font.italic ? "italic" : "normal",
    letterSpacing: font.tracking,
    color,
    lineHeight: 1.08,
    overflowWrap: "anywhere",
  });

  const hint = (text: string) =>
    embedded ? (
      <p className="text-sm italic" style={{ opacity: 0.6 }}>
        {text}
      </p>
    ) : null;

  // ==================== COVERS ====================

  /** Éternelle: a formal card — crest or oval portrait, double frame with corner diamonds. */
  const classicCover = (
    <section key="cover" style={{ padding: embedded ? "34px 16px 22px" : "64px 22px 34px" }}>
      <div
        className="relative mx-auto text-center"
        style={
          design.framed
            ? { border: `1px solid ${acc}`, outline: `1px solid ${withAlpha(acc, 0.5)}`, outlineOffset: 5, padding: embedded ? "40px 16px 36px" : "54px 22px 48px", maxWidth: 520 }
            : { padding: "10px 6px 0", maxWidth: 520 }
        }
      >
        {design.framed &&
          (["tl", "tr", "bl", "br"] as const).map((c) => (
            <Diamond
              key={c}
              size={7}
              color={acc}
              style={{ position: "absolute", top: c[0] === "t" ? -4 : undefined, bottom: c[0] === "b" ? -4 : undefined, left: c[1] === "l" ? -4 : undefined, right: c[1] === "r" ? -4 : undefined }}
            />
          ))}

        {photo ? (
          <div
            className="mx-auto overflow-hidden"
            style={{ width: "58%", maxWidth: 250, aspectRatio: "4 / 5", borderRadius: "50%", boxShadow: `0 0 0 6px ${bg}, 0 0 0 7px ${acc}` }}
          >
            <img src={photo} alt="" className="h-full w-full object-cover" style={{ objectPosition: photoPosition }} />
          </div>
        ) : (
          <div className="flex justify-center">
            <MonogramCrest initials={engagementInitials(wedding?.bride_name, wedding?.groom_name)} size={embedded ? 80 : 96} color={acc} ink={ink} />
          </div>
        )}

        {design.hosts && <p style={{ ...label(11, muted), marginTop: 30, lineHeight: 1.8 }}>{design.hosts}</p>}
        {design.announcement && (
          <p style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: "1.15rem", color: muted, marginTop: design.hosts ? 10 : 30 }}>
            {design.announcement}
          </p>
        )}
        <div style={{ ...names(1), marginTop: 20 }}>{first}</div>
        <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: "1.5rem", color: muted, margin: "4px 0" }}>&amp;</div>
        <div style={names(1)}>{second}</div>
        <OrnamentRule width={46} color={acc} diamond={6} gap={12} style={{ margin: "28px 0 18px" }} />
        {date && <p style={label(10.5, muted)}>{date.weekday}</p>}
        <p style={{ fontFamily: SERIF, fontSize: "1.55rem", color: ink, marginTop: 4, letterSpacing: "0.03em" }}>{longDate}</p>
      </div>
    </section>
  );

  /** Moderne: full-bleed colour (or photo), huge left-aligned names, then a date strip. */
  const heroText = photo ? "#ffffff" : bg;
  const modernCover = (
    <section key="cover">
      <div
        className="relative overflow-hidden"
        style={{
          height: embedded ? 540 : "min(92svh, 780px)",
          minHeight: embedded ? undefined : 560,
          background: photo ? "#1d1714" : acc,
          color: heroText,
        }}
      >
        {photo ? (
          <>
            <img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: photoPosition }} />
            <div
              className="absolute inset-0"
              style={{ background: "linear-gradient(180deg, rgba(0,0,0,.38) 0%, rgba(0,0,0,0) 24%, rgba(0,0,0,.12) 46%, rgba(0,0,0,.72) 100%)" }}
            />
          </>
        ) : (
          // a giant italic ampersand, like an editorial cover
          <span
            aria-hidden
            className="absolute select-none"
            style={{ right: "-6%", top: "6%", fontFamily: DISPLAY, fontStyle: "italic", fontSize: embedded ? 300 : "min(78vw, 440px)", lineHeight: 1, color: withAlpha(heroText, 0.1) }}
          >
            &amp;
          </span>
        )}
        {design.framed && <div className="pointer-events-none absolute" style={{ inset: 14, border: `1px solid ${withAlpha(heroText, 0.5)}` }} />}

        <div className="absolute left-0 right-0 top-0 flex items-center justify-between" style={{ padding: embedded ? "26px 24px" : "32px 30px" }}>
          <span style={label(10.5, heroText)}>The engagement</span>
          {date && <span style={{ ...label(10.5, heroText), letterSpacing: "0.22em" }}>{`${pad2(date.day)}.${pad2(date.monthNum)}.${date.year}`}</span>}
        </div>

        <div className="absolute bottom-0 left-0 right-0 text-left" style={{ padding: embedded ? "0 24px 34px" : "0 30px 46px" }}>
          {design.hosts && <p style={{ ...label(10.5, withAlpha(heroText, 0.85)), lineHeight: 1.8 }}>{design.hosts}</p>}
          {design.announcement && (
            <p style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: "1.15rem", color: withAlpha(heroText, 0.88), marginTop: design.hosts ? 6 : 0, maxWidth: 340 }}>
              {design.announcement}
            </p>
          )}
          <div style={{ ...names(1.3, heroText), marginTop: design.hosts || design.announcement ? 18 : 0 }}>{first}</div>
          <div style={names(1.3, heroText)}>
            <span style={{ fontFamily: DISPLAY, fontStyle: "italic", fontWeight: 400, fontSize: "0.55em", opacity: 0.85, marginRight: "0.25em", letterSpacing: 0 }}>&amp;</span>
            {second}
          </div>
        </div>
      </div>

      {date ? (
        <div className="grid grid-cols-3" style={{ borderBottom: `1px solid ${line}` }}>
          {[
            { big: pad2(date.day), small: date.weekday },
            { big: pad2(date.monthNum), small: date.month },
            { big: String(date.year), small: "Year" },
          ].map((cell, i) => (
            <div key={cell.small} className="text-center" style={{ padding: "26px 6px 22px", borderLeft: i ? `1px solid ${line}` : undefined }}>
              <div style={{ fontFamily: SERIF, fontWeight: 600, fontSize: "2.5rem", lineHeight: 1, color: ink }}>{cell.big}</div>
              <div style={{ ...label(9.5, acc), letterSpacing: "0.24em", marginTop: 10 }}>{cell.small}</div>
            </div>
          ))}
        </div>
      ) : (
        embedded && <div className="px-7 py-6">{hint("Pick a date in the Content tab.")}</div>
      )}
    </section>
  );

  /** Soirée: sparkles, an arch window (photo or rings), script names. */
  const soireeCover = (
    <section key="cover" className="relative overflow-hidden text-center" style={{ padding: embedded ? "42px 20px 34px" : "76px 24px 56px" }}>
      <Sparkles color={acc} unit={embedded ? 6 : 8} />
      {design.hosts && <p style={{ ...label(11, acc), lineHeight: 1.8, marginBottom: 28 }}>{design.hosts}</p>}
      <div
        className="relative mx-auto"
        style={{
          width: "min(68%, 290px)",
          padding: design.framed ? 9 : 0,
          border: design.framed ? `1px solid ${withAlpha(acc, 0.6)}` : undefined,
          borderBottom: "none",
          borderRadius: "999px 999px 0 0",
        }}
      >
        <div
          className="relative overflow-hidden"
          style={{
            aspectRatio: "3 / 4",
            borderRadius: "999px 999px 0 0",
            border: `1px solid ${acc}`,
            borderBottom: "none",
            background: photo ? soft : `linear-gradient(180deg, ${withAlpha(acc, 0.3)} 0%, ${soft} 58%)`,
          }}
        >
          {photo ? (
            <img src={photo} alt="" className="h-full w-full object-cover" style={{ objectPosition: photoPosition }} />
          ) : (
            <div className="flex h-full flex-col items-center justify-center" style={{ gap: 18, paddingTop: "12%" }}>
              <RingsMark size={embedded ? 40 : 48} color={acc} stroke={1.5} />
              <span style={label(10, acc)}>Save the date</span>
            </div>
          )}
        </div>
      </div>
      <div className="mx-auto" style={{ width: "min(84%, 340px)", height: 1, background: acc }} />

      {design.announcement && (
        <p style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: "1.15rem", color: muted, marginTop: 30 }}>{design.announcement}</p>
      )}
      <div style={{ ...names(1.12), marginTop: design.announcement ? 10 : 30 }}>{first}</div>
      <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: "1.4rem", color: muted, margin: "2px 0" }}>&amp;</div>
      <div style={names(1.12)}>{second}</div>
      <p style={{ ...label(11, ink), letterSpacing: "0.34em", marginTop: 26, opacity: 0.85 }}>{date ? `${date.weekday} · ${longDate}` : longDate}</p>
    </section>
  );

  // ==================== SECTION CHROME ====================

  const titledIds: EngagementBlockId[] = visible.filter((id) => id !== "cover" && id !== "rsvp");

  const wrap = (id: EngagementBlockId, children: React.ReactNode, flush = false) => {
    const title = SECTION_TITLES[id];
    if (layout === "modern") {
      const n = titledIds.indexOf(id) + 1;
      return (
        <section key={id} className="text-left" style={{ padding: embedded ? "40px 24px" : "52px 30px" }}>
          <header style={{ marginBottom: 26 }}>
            <div className="flex items-baseline gap-4">
              <span style={{ ...label(11, acc), letterSpacing: "0.18em" }}>{pad2(n)}</span>
              <h2 style={{ fontFamily: DISPLAY, fontStyle: "italic", fontWeight: 400, fontSize: "1.85rem", lineHeight: 1.1, color: ink }}>{title}</h2>
            </div>
            <div style={{ height: 1, background: line, marginTop: 16 }} />
          </header>
          {children}
        </section>
      );
    }
    if (layout === "soiree") {
      return (
        <section key={id} style={{ padding: embedded ? "10px 14px" : "12px 18px" }}>
          <div
            className="relative mx-auto text-center"
            style={{
              maxWidth: 520,
              background: soft,
              border: `1px solid ${withAlpha(acc, 0.35)}`,
              borderRadius: "140px 140px 18px 18px",
              padding: flush ? "56px 16px 28px" : embedded ? "56px 18px 34px" : "66px 24px 42px",
            }}
          >
            <div className="flex items-center justify-center" style={{ gap: 12, marginBottom: 22 }}>
              <Diamond size={5} color={acc} />
              <h2 style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 500, fontSize: "1.7rem", color: acc }}>{title}</h2>
              <Diamond size={5} color={acc} />
            </div>
            {children}
          </div>
        </section>
      );
    }
    // classic
    return (
      <section key={id} className="text-center" style={{ padding: embedded ? "30px 20px" : "40px 24px" }}>
        {id !== "message" && (
          <div className="flex items-center justify-center" style={{ gap: 12, marginBottom: 24 }}>
            <span style={{ width: 28, height: 1, background: acc }} />
            <Diamond size={5} color={acc} />
            <h2 style={label(11.5, acc)}>{title}</h2>
            <Diamond size={5} color={acc} />
            <span style={{ width: 28, height: 1, background: acc }} />
          </div>
        )}
        {children}
      </section>
    );
  };

  // ==================== BLOCKS ====================

  const renderBlock = (id: EngagementBlockId) => {
    switch (id) {
      case "cover":
        return layout === "modern" ? modernCover : layout === "soiree" ? soireeCover : classicCover;

      case "message": {
        if (!wedding?.main_description && !embedded) return null;
        const text = wedding?.main_description;
        if (layout === "modern") {
          return (
            wrap("message", <>
              {text ? (
                <p className="eng-dropcap whitespace-pre-line" style={{ fontFamily: SERIF, fontSize: "1.3rem", lineHeight: 1.6, color: ink }}>
                  {text}
                </p>
              ) : (
                hint("Your invitation message will show here.")
              )}
            </>)
          );
        }
        return (
          <section key="message" className="text-center" style={{ padding: embedded ? "8px 26px 26px" : "10px 34px 34px" }}>
            <div className="mx-auto" style={{ maxWidth: 440 }}>
              {layout === "soiree" && (
                <div className="flex justify-center">
                  <RingsMark size={22} color={acc} stroke={1} />
                </div>
              )}
              {text ? (
                <p
                  className="whitespace-pre-line"
                  style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: "1.22rem", lineHeight: 1.7, color: muted, marginTop: layout === "soiree" ? 18 : 0 }}
                >
                  {text}
                </p>
              ) : (
                hint("Your invitation message will show here.")
              )}
            </div>
          </section>
        );
      }

      case "countdown": {
        if (!countdown.valid && !embedded) return null;
        const v = (n: number) => (countdown.valid ? pad2(n) : "--");
        if (layout === "modern") {
          return (
            wrap("countdown", <>
              <div className="flex" style={{ gap: "clamp(22px, 9vw, 52px)" }}>
                {countdownParts.map((p) => (
                  <div key={p.label}>
                    <div style={{ fontFamily: SERIF, fontWeight: 600, fontSize: "3.1rem", lineHeight: 0.95, color: ink }}>{v(p.value)}</div>
                    <div style={{ ...label(9.5, acc), letterSpacing: "0.26em", marginTop: 10 }}>{p.label}</div>
                  </div>
                ))}
              </div>
            </>)
          );
        }
        if (layout === "soiree") {
          return (
            wrap("countdown", <>
              <div className="flex justify-center" style={{ gap: 12 }}>
                {countdownParts.map((p) => (
                  <div
                    key={p.label}
                    className="flex flex-col items-center justify-center"
                    style={{ width: embedded ? 72 : 82, height: embedded ? 72 : 82, borderRadius: "50%", border: `1px solid ${acc}` }}
                  >
                    <div style={{ fontFamily: SERIF, fontSize: "1.65rem", lineHeight: 1, color: ink }}>{v(p.value)}</div>
                    <div style={{ ...label(8, muted), letterSpacing: "0.2em", marginTop: 5 }}>{p.label}</div>
                  </div>
                ))}
              </div>
            </>)
          );
        }
        return (
          wrap("countdown", <>
            <div className="mx-auto flex justify-center" style={{ maxWidth: 330 }}>
              {countdownParts.map((p, i) => (
                <div key={p.label} className="flex-1" style={{ borderLeft: i ? `1px solid ${line}` : undefined, padding: "2px 0" }}>
                  <div style={{ fontFamily: SERIF, fontSize: "2.6rem", lineHeight: 1, color: ink }}>{v(p.value)}</div>
                  <div style={{ ...label(9.5, muted), letterSpacing: "0.24em", marginTop: 8 }}>{p.label}</div>
                </div>
              ))}
            </div>
          </>)
        );
      }

      case "location": {
        if (!design.venueName && !embedded) return null;
        const body = !design.venueName ? (
          hint("Add the venue in the Content tab.")
        ) : layout === "modern" ? (
          <>
            <p style={{ fontFamily: DISPLAY, fontSize: "1.7rem", lineHeight: 1.2, color: ink }}>{design.venueName}</p>
            {time && <p style={{ ...label(11, muted), letterSpacing: "0.2em", marginTop: 10 }}>{time}</p>}
            {design.venueLink && (
              <a
                href={design.venueLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2"
                style={{ ...label(11, acc), letterSpacing: "0.26em", marginTop: 24, paddingBottom: 6, borderBottom: `1px solid ${acc}` }}
              >
                Get directions <ArrowRight className="h-3.5 w-3.5" />
              </a>
            )}
          </>
        ) : (
          <>
            <p style={{ fontFamily: SERIF, fontSize: "1.5rem", lineHeight: 1.25, color: ink }}>{design.venueName}</p>
            {time && <p style={{ ...label(11, muted), letterSpacing: "0.22em", marginTop: 8 }}>{time}</p>}
            {design.venueLink && (
              <a
                href={design.venueLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full"
                style={{
                  ...label(10.5, layout === "soiree" ? bg : acc),
                  letterSpacing: "0.22em",
                  marginTop: 22,
                  padding: "12px 22px",
                  border: `1px solid ${acc}`,
                  background: layout === "soiree" ? acc : "transparent",
                }}
              >
                <MapPin className="h-3.5 w-3.5" /> View on map
              </a>
            )}
          </>
        );
        return (
          wrap("location", <>
            {body}
          </>)
        );
      }

      case "rsvp":
        return (
          <div key="rsvp" className="eng-rsvp">
            <RsvpSection
              wedding={wedding}
              isPreview={isPreview || embedded}
              invitees={invitees}
              rsvpResponses={rsvpResponses}
              handleRsvpToggle={handleRsvpToggle}
              handleRsvpSubmit={handleRsvpSubmit}
              numberOfPersons={numberOfPersons}
              isRsvpDeadlinePassed={isRsvpDeadlinePassed}
              submittingRsvp={submittingRsvp}
              bgClassName="bg-transparent"
              cardBgClassName="eng-card"
              accentColorClass="eng-accent"
              buttonClassName="eng-btn"
            />
          </div>
        );

      case "gallery": {
        if (gallery.length === 0 && !embedded) return null;
        const items = gallery.length > 0 ? gallery : [];
        const placeholders = [0, 1, 2].map((i) => <div key={i} className="w-full" style={{ aspectRatio: "1", background: withAlpha(acc, 0.15) }} />);
        if (layout === "modern") {
          return (
            wrap("gallery", <>
              <div className="grid grid-cols-2" style={{ gap: 8 }}>
                {items.length
                  ? items.map((img, i) => (
                      <img
                        key={img.id}
                        src={img.image_url}
                        alt=""
                        loading="lazy"
                        className={`w-full object-cover ${i === 0 ? "col-span-2" : ""}`}
                        style={{ aspectRatio: i === 0 ? "16 / 10" : "4 / 5", objectPosition: `50% ${img.position_y ?? 50}%` }}
                      />
                    ))
                  : placeholders}
              </div>
            </>)
          );
        }
        if (layout === "soiree") {
          return (
            wrap("gallery", <>
              <div className="grid grid-cols-3" style={{ gap: 8 }}>
                {items.length
                  ? items.map((img) => (
                      <img
                        key={img.id}
                        src={img.image_url}
                        alt=""
                        loading="lazy"
                        className="w-full object-cover"
                        style={{ aspectRatio: "3 / 4", borderRadius: "999px 999px 4px 4px", objectPosition: `50% ${img.position_y ?? 50}%` }}
                      />
                    ))
                  : placeholders}
              </div>
            </>, true)
          );
        }
        return (
          wrap("gallery", <>
            <div className="grid grid-cols-3" style={{ gap: 8 }}>
              {items.length
                ? items.map((img) => (
                    <div key={img.id} style={{ padding: 4, border: `1px solid ${withAlpha(acc, 0.45)}`, background: bg }}>
                      <img
                        src={img.image_url}
                        alt=""
                        loading="lazy"
                        className="w-full object-cover"
                        style={{ aspectRatio: "1", objectPosition: `50% ${img.position_y ?? 50}%` }}
                      />
                    </div>
                  ))
                : placeholders}
            </div>
          </>)
        );
      }
    }
  };

  const headingFont = layout === "modern" ? DISPLAY : SERIF;

  return (
    <div
      className={`eng-root eng-${layout} ${isDark ? "eng-dark" : ""}`}
      style={
        {
          background: bg,
          color: ink,
          minHeight: embedded ? "100%" : "100dvh",
          "--eng-accent": acc,
          "--eng-bg": bg,
          "--eng-text": ink,
          "--eng-line": line,
          "--eng-card": isDark ? withAlpha("#ffffff", 0.05) : withAlpha("#ffffff", 0.72),
          "--font-template-subtitle": headingFont,
          "--font-template-heading": headingFont,
          "--font-template-body": SERIF,
          "--font-template-small": layout === "modern" ? SANS : SERIF,
        } as React.CSSProperties
      }
    >
      <style>{`
        .eng-root .eng-accent { color: var(--eng-accent); }
        .eng-root .eng-btn { background: var(--eng-accent); color: var(--eng-bg); border: 1px solid var(--eng-accent); }
        .eng-root .eng-btn:hover { opacity: 0.92; }
        .eng-root .eng-rsvp h2 { font-style: ${layout === "modern" ? "italic" : "normal"}; }
        .eng-root .eng-rsvp .eng-card { background: var(--eng-card); border-color: var(--eng-line); }
        .eng-root .eng-rsvp .eng-card .text-black { color: var(--eng-text); }
        .eng-root .eng-rsvp .border-gray-300 { border-color: var(--eng-line); }
        .eng-root .eng-rsvp .text-muted-foreground,
        .eng-root .eng-rsvp .text-gray-600,
        .eng-root .eng-rsvp .text-gray-700,
        .eng-root .eng-rsvp p.text-\\[\\#3e2723\\] { color: var(--eng-text); opacity: 0.8; }
        .eng-root .eng-dropcap::first-letter {
          float: left; font-family: ${DISPLAY}; font-style: italic; font-size: 3.6em; line-height: 0.82;
          padding: 0.06em 0.12em 0 0; color: var(--eng-accent);
        }
      `}</style>

      {audioUrl && (
        <>
          <audio
            ref={setAudioElement}
            loop
            onTimeUpdate={() =>
              audioRef.current &&
              applyFadeLoop(audioRef.current, wedding?.audio_start_time || 0, wedding?.audio_end_time, 1)
            }
          >
            <source src={audioUrl} type="audio/mpeg" />
          </audio>
          <TapToPlayMusic visible={showTapToPlay} isUnlocked={isMusicUnlocked} onTap={handleTapToPlay} />
        </>
      )}

      <div className="mx-auto max-w-xl">
        {visible.map((id) => renderBlock(id))}

        {embedded && wedding?.audio_url && (
          <div className="flex justify-center pb-6">
            <span className="inline-flex items-center gap-2 text-xs rounded-full px-3 py-1.5" style={{ background: soft }}>
              <Music className="w-3.5 h-3.5" /> Music plays on the live invite
            </span>
          </div>
        )}

        <footer className="flex flex-col items-center gap-2 py-10">
          {layout === "classic" && <OrnamentRule width={30} color={withAlpha(acc, 0.7)} diamond={5} gap={10} style={{ marginBottom: 14 }} />}
          <span className="text-xs tracking-wide" style={{ opacity: 0.7 }}>
            Made for love, by
          </span>
          <a href="https://aureainvites.com" target="_blank" rel="noopener noreferrer">
            <img
              src={aureaLogo}
              alt="Auréa Invites"
              loading="lazy"
              className="h-8 object-contain"
              style={isDark ? { filter: "brightness(0) invert(1)", opacity: 0.85 } : undefined}
            />
          </a>
        </footer>
      </div>
    </div>
  );
};

export default EngagementInvite;
