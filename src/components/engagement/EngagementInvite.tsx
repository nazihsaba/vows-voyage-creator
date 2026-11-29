import { useEffect, useMemo, useRef, useState } from "react";
import { MapPin, Music } from "lucide-react";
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
  resolveFont,
  resolvePalette,
} from "@/lib/engagementDesign";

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

const formatDisplayDate = (value?: string | null) => {
  const d = parseLocalDate(value);
  if (isNaN(d.getTime())) return "";
  const weekday = d.toLocaleDateString("en-GB", { weekday: "long" });
  const rest = d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  return `${weekday} · ${rest}`;
};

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
  const isDark = palette.id === "midnight";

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

  const visible = design.order.filter((id) => id === "cover" || !design.hidden.includes(id));

  const titleStyle: React.CSSProperties = {
    fontFamily: "'Cormorant Garamond', serif",
    fontSize: "0.85rem",
    letterSpacing: "0.3em",
    textTransform: "uppercase",
    color: palette.accent,
  };

  const namesStyle: React.CSSProperties = {
    fontFamily: font.family,
    fontSize: embedded ? `calc(${font.size} * 0.85)` : font.size,
    fontWeight: font.weight,
    fontStyle: font.italic ? "italic" : "normal",
    letterSpacing: font.tracking,
    color: palette.accent,
    lineHeight: 1.15,
    overflowWrap: "anywhere",
  };

  const hint = (text: string) =>
    embedded ? (
      <p className="text-sm italic" style={{ opacity: 0.6 }}>
        {text}
      </p>
    ) : null;

  const renderBlock = (id: EngagementBlockId) => {
    switch (id) {
      case "cover":
        return (
          <section key="cover" className="text-center">
            {wedding?.main_picture_url && (
              <div className="w-full overflow-hidden" style={{ aspectRatio: "4 / 5", maxHeight: embedded ? 420 : 640 }}>
                <img
                  src={wedding.main_picture_url}
                  alt=""
                  className="w-full h-full object-cover"
                  style={{ objectPosition: `50% ${wedding?.main_picture_position_y ?? 50}%` }}
                />
              </div>
            )}
            <div className="px-6 pt-12 pb-10">
              <div
                style={
                  design.framed
                    ? {
                        border: `1px solid ${palette.accent}`,
                        outline: `1px solid ${palette.accent}`,
                        outlineOffset: 6,
                        padding: "2.25rem 1rem",
                        margin: "0 0.5rem",
                      }
                    : { padding: "0.5rem 0" }
                }
              >
                {design.hosts && (
                  <p style={{ ...titleStyle, color: palette.text, opacity: 0.8, fontSize: "0.78rem" }}>{design.hosts}</p>
                )}
                {design.announcement && (
                  <p
                    className="mt-4"
                    style={{ fontFamily: "'Cormorant Garamond', serif", fontStyle: "italic", fontSize: "1.1rem" }}
                  >
                    {design.announcement}
                  </p>
                )}
                <div className="mt-4" style={namesStyle}>
                  {wedding?.bride_name || "Her name"}
                </div>
                <div style={{ fontFamily: "'Cormorant Garamond', serif", fontStyle: "italic", fontSize: "1.4rem", opacity: 0.8 }}>
                  &amp;
                </div>
                <div style={namesStyle}>{wedding?.groom_name || "His name"}</div>
                <div className="mx-auto my-6" style={{ width: 56, height: 1, background: palette.accent }} />
                <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "1.15rem", letterSpacing: "0.05em" }}>
                  {formatDisplayDate(wedding?.wedding_date) || (embedded ? "Pick a date" : "")}
                </p>
              </div>
            </div>
          </section>
        );

      case "message":
        if (!wedding?.main_description && !embedded) return null;
        return (
          <section key="message" className="px-8 pb-10 text-center">
            {wedding?.main_description ? (
              <p
                className="whitespace-pre-line"
                style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "1.15rem", lineHeight: 1.6 }}
              >
                {wedding.main_description}
              </p>
            ) : (
              hint("Your invitation message will show here.")
            )}
          </section>
        );

      case "countdown":
        if (!countdown.valid && !embedded) return null;
        return (
          <section key="countdown" className="px-6 py-10 text-center">
            <h2 style={titleStyle}>Counting down</h2>
            <div className="mt-5 grid grid-cols-3 gap-3 max-w-sm mx-auto">
              {[
                { value: countdown.days, label: "Days" },
                { value: countdown.hours, label: "Hours" },
                { value: countdown.minutes, label: "Minutes" },
              ].map((part) => (
                <div key={part.label} className="rounded-xl py-3" style={{ background: palette.soft }}>
                  <div style={{ fontFamily: "'Playfair Display', serif", fontSize: "1.6rem" }}>
                    {countdown.valid ? String(part.value).padStart(2, "0") : "--"}
                  </div>
                  <div style={{ fontSize: "0.65rem", letterSpacing: "0.15em", textTransform: "uppercase", opacity: 0.8 }}>
                    {part.label}
                  </div>
                </div>
              ))}
            </div>
          </section>
        );

      case "location":
        if (!design.venueName && !embedded) return null;
        return (
          <section key="location" className="px-6 py-10 text-center">
            <h2 style={titleStyle}>Where</h2>
            {design.venueName ? (
              <>
                <p className="mt-3" style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "1.3rem" }}>
                  {design.venueName}
                </p>
                {design.venueTime && (
                  <p className="mt-1 text-sm" style={{ opacity: 0.8 }}>
                    {formatTimeTo12Hour(design.venueTime)}
                  </p>
                )}
                {design.venueLink && (
                  <a
                    href={design.venueLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm"
                    style={{ border: `1px solid ${palette.accent}`, color: palette.accent }}
                  >
                    <MapPin className="w-4 h-4" />
                    View on map
                  </a>
                )}
              </>
            ) : (
              <div className="mt-3">{hint("Add the venue in the Content tab.")}</div>
            )}
          </section>
        );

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
              cardBgClassName="bg-white"
              accentColorClass="eng-accent"
              buttonClassName="eng-btn"
            />
          </div>
        );

      case "gallery":
        if (gallery.length === 0 && !embedded) return null;
        return (
          <section key="gallery" className="px-5 py-10 text-center">
            <h2 style={titleStyle}>Our moments</h2>
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-2">
              {gallery.length > 0
                ? gallery.map((img) => (
                    <img
                      key={img.id}
                      src={img.image_url}
                      alt=""
                      loading="lazy"
                      className="w-full aspect-square object-cover rounded-lg"
                      style={{ objectPosition: `50% ${img.position_y ?? 50}%` }}
                    />
                  ))
                : [0, 1, 2].map((i) => (
                    <div key={i} className="w-full aspect-square rounded-lg" style={{ background: palette.soft }} />
                  ))}
            </div>
          </section>
        );
    }
  };

  return (
    <div
      className={`eng-root ${isDark ? "eng-dark" : ""}`}
      style={
        {
          background: palette.background,
          color: palette.text,
          minHeight: embedded ? "100%" : "100dvh",
          "--eng-accent": palette.accent,
          "--eng-bg": palette.background,
          "--eng-text": palette.text,
        } as React.CSSProperties
      }
    >
      <style>{`
        .eng-root .eng-accent { color: var(--eng-accent); }
        .eng-root .eng-btn { background: var(--eng-accent); color: var(--eng-bg); border: 1px solid var(--eng-accent); }
        .eng-root .eng-btn:hover { opacity: 0.92; }
        .eng-root .eng-rsvp .text-muted-foreground,
        .eng-root .eng-rsvp .text-gray-600,
        .eng-root .eng-rsvp p.text-\\[\\#3e2723\\] { color: var(--eng-text); opacity: 0.8; }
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
            <span className="inline-flex items-center gap-2 text-xs rounded-full px-3 py-1.5" style={{ background: palette.soft }}>
              <Music className="w-3.5 h-3.5" /> Music plays on the live invite
            </span>
          </div>
        )}

        <footer className="flex flex-col items-center gap-2 py-10">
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
