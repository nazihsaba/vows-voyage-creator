import { forwardRef, useCallback, useLayoutEffect, useRef, useState } from "react";
import { formatTimeTo12Hour } from "@/lib/formatTime";
import { parseLocalDate } from "@/lib/weddingDate";
import {
  ENGAGEMENT_IMAGE_SIZE,
  EngagementBlockId,
  EngagementDesign,
  resolveFont,
  resolvePalette,
} from "@/lib/engagementDesign";

export interface EngagementImageCardWedding {
  bride_name?: string | null;
  groom_name?: string | null;
  wedding_date?: string | null;
  main_description?: string | null;
  main_picture_url?: string | null;
  main_picture_position_y?: number | null;
  rsvp_deadline?: string | null;
}

interface EngagementImageCardProps {
  wedding: EngagementImageCardWedding;
  design: EngagementDesign;
  gallery?: { id: string; image_url: string; position_y?: number | null }[];
  /** Faint "PREVIEW" mark across the card (used before payment). */
  watermark?: boolean;
}

const formatLongDate = (value?: string | null) => {
  const d = parseLocalDate(value);
  if (isNaN(d.getTime())) return "";
  const weekday = d.toLocaleDateString("en-GB", { weekday: "long" });
  const rest = d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  return `${weekday} · ${rest}`;
};

const formatShortDate = (value?: string | null) => {
  const d = parseLocalDate(value);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long" });
};

const FRAME_INSET = 48;
const CONTENT_INSET = FRAME_INSET + 44;

/**
 * The WhatsApp image version of an engagement invite, drawn at its real size
 * (1080 × 1350). It is built from the SAME settings as the link version —
 * the same sections, in the same order, with the same on/off switches — so
 * couples create both the same way. Blocks that can't move in a picture use
 * their still version (countdown → "Save the date", RSVP → "Kindly reply by").
 *
 * When many sections are on, everything shrinks together to fit.
 * Built only from what html2canvas draws reliably: plain borders, background
 * images with background-size, solid colours.
 */
const EngagementImageCard = forwardRef<HTMLDivElement, EngagementImageCardProps>(
  ({ wedding, design, gallery = [], watermark }, ref) => {
    const { width, height } = ENGAGEMENT_IMAGE_SIZE;
    const palette = resolvePalette(design);
    const font = resolveFont(design);
    const serif = "'Cormorant Garamond', serif";

    // ── Fit: one size factor for everything, so the content always fits the frame ──
    const [k, setK] = useState(1);
    const contentRef = useRef<HTMLDivElement>(null);
    const available = height - CONTENT_INSET * 2;

    const fit = useCallback(() => {
      const el = contentRef.current;
      if (!el || !el.scrollHeight) return;
      setK((current) => {
        // Sizes scale with k, so the height at k=1 is about scrollHeight / current.
        const next = Math.max(0.5, Math.min(1, (current * available) / el.scrollHeight));
        return Math.abs(next - current) > 0.01 ? next : current;
      });
    }, [available]);

    // After every render (text, sections or photos changed) and when fonts finish loading.
    useLayoutEffect(() => {
      fit();
    });
    useLayoutEffect(() => {
      const el = contentRef.current;
      if (!el || typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(() => fit());
      observer.observe(el);
      return () => observer.disconnect();
    }, [fit]);

    const px = (n: number) => Math.round(n * k);

    const visible = design.order.filter((id) => id === "cover" || !design.hidden.includes(id));
    const hasPhoto = !!wedding.main_picture_url;
    const namesBase = { script: 150, serif: 108, classic: 80, garamond: 118 }[font.id] * (hasPhoto ? 0.82 : 1);
    const date = formatLongDate(wedding.wedding_date);
    const time = design.venueTime ? formatTimeTo12Hour(design.venueTime) : "";
    const rsvpBy = formatShortDate(wedding.rsvp_deadline);
    const message = (wedding.main_description || "").trim();

    const label = (text: string) => (
      <div style={{ fontSize: px(30), letterSpacing: px(7), textTransform: "uppercase", color: palette.accent, marginTop: px(40) }}>
        {text}
      </div>
    );

    const renderBlock = (id: EngagementBlockId) => {
      switch (id) {
        case "cover":
          return (
            <div
              key="cover"
              style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: visible[0] === "cover" ? 0 : px(48) }}
            >
              {hasPhoto && (
                <div
                  style={{
                    width: px(360),
                    height: px(420),
                    borderRadius: `${px(180)}px ${px(180)}px 0 0`,
                    backgroundImage: `url("${wedding.main_picture_url}")`,
                    backgroundSize: "cover",
                    backgroundPosition: `50% ${wedding.main_picture_position_y ?? 50}%`,
                    border: `3px solid ${palette.accent}`,
                    marginBottom: px(40),
                  }}
                />
              )}
              {design.hosts && (
                <div style={{ fontSize: px(34), letterSpacing: px(8), textTransform: "uppercase", opacity: 0.8, marginBottom: px(22), maxWidth: 880 }}>
                  {design.hosts}
                </div>
              )}
              {design.announcement && (
                <div style={{ fontSize: px(46), fontStyle: "italic", maxWidth: 880, lineHeight: 1.3 }}>{design.announcement}</div>
              )}
              <div
                style={{
                  fontFamily: font.family,
                  fontSize: px(namesBase),
                  fontWeight: font.weight,
                  fontStyle: font.italic ? "italic" : "normal",
                  letterSpacing: font.tracking ? px(6) : 0,
                  color: palette.accent,
                  lineHeight: 1.15,
                  marginTop: px(hasPhoto ? 16 : 32),
                  maxWidth: 880,
                  overflowWrap: "anywhere",
                }}
              >
                {wedding.bride_name || "Her name"}
                <span
                  style={{
                    fontFamily: serif,
                    fontStyle: "italic",
                    fontWeight: 400,
                    fontSize: px(namesBase * 0.45),
                    color: palette.text,
                    opacity: 0.8,
                    letterSpacing: 0,
                    margin: "0 0.35em",
                  }}
                >
                  &amp;
                </span>
                {wedding.groom_name || "His name"}
              </div>
              <div style={{ width: px(120), height: 2, background: palette.accent, margin: `${px(36)}px 0` }} />
              {date && <div style={{ fontSize: px(52), letterSpacing: px(2) }}>{date}</div>}
            </div>
          );

        case "message":
          if (!message) return null;
          return (
            <div key="message" style={{ fontSize: px(40), fontStyle: "italic", lineHeight: 1.45, maxWidth: 860, marginTop: px(40), opacity: 0.9 }}>
              {message}
            </div>
          );

        case "countdown":
          return <div key="countdown">{label("Save the date")}</div>;

        case "location":
          if (!time && !design.venueName) return null;
          return (
            <div key="location" style={{ marginTop: px(36) }}>
              {design.venueName && <div style={{ fontSize: px(44) }}>{design.venueName}</div>}
              {time && <div style={{ fontSize: px(38), marginTop: px(8), opacity: 0.85 }}>{time}</div>}
            </div>
          );

        case "rsvp":
          if (!rsvpBy) return null;
          return <div key="rsvp">{label(`Kindly reply by ${rsvpBy}`)}</div>;

        case "gallery":
          if (gallery.length === 0) return null;
          return (
            <div key="gallery" style={{ display: "flex", gap: px(16), justifyContent: "center", marginTop: px(40) }}>
              {gallery.slice(0, 3).map((img) => (
                <div
                  key={img.id}
                  style={{
                    width: px(220),
                    height: px(220),
                    borderRadius: px(16),
                    backgroundImage: `url("${img.image_url}")`,
                    backgroundSize: "cover",
                    backgroundPosition: `50% ${img.position_y ?? 50}%`,
                  }}
                />
              ))}
            </div>
          );
      }
    };

    return (
      <div
        ref={ref}
        style={{
          width,
          height,
          position: "relative",
          overflow: "hidden",
          background: palette.background,
          color: palette.text,
          boxSizing: "border-box",
          fontFamily: serif,
        }}
      >
        {design.framed && (
          <>
            <div style={{ position: "absolute", inset: FRAME_INSET, border: `2px solid ${palette.accent}` }} />
            <div style={{ position: "absolute", inset: FRAME_INSET + 14, border: `1px solid ${palette.accent}` }} />
          </>
        )}

        <div
          style={{
            position: "absolute",
            inset: CONTENT_INSET,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            ref={contentRef}
            style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", width: "100%", flexShrink: 0 }}
          >
            {visible.map((id) => renderBlock(id))}
          </div>
        </div>

        {watermark && (
          <div
            aria-hidden
            style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}
          >
            <div
              style={{
                transform: "rotate(-30deg)",
                fontFamily: "Inter, sans-serif",
                fontSize: 150,
                fontWeight: 700,
                letterSpacing: 24,
                color: palette.text,
                opacity: 0.08,
                whiteSpace: "nowrap",
              }}
            >
              PREVIEW
            </div>
          </div>
        )}
      </div>
    );
  },
);

EngagementImageCard.displayName = "EngagementImageCard";

export default EngagementImageCard;
