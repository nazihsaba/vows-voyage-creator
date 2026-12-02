import { forwardRef } from "react";
import { formatTimeTo12Hour } from "@/lib/formatTime";
import { parseLocalDate } from "@/lib/weddingDate";
import { ENGAGEMENT_IMAGE_SIZE, EngagementDesign, resolveFont, resolvePalette } from "@/lib/engagementDesign";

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

/**
 * The WhatsApp image version of an engagement invite, drawn at its real size
 * (1080 × 1350). Scale it down with CSS to show it; capture it at full size to download.
 *
 * Built only from things html2canvas draws reliably: plain borders (no outline),
 * background images with background-size (no object-fit), solid colours.
 */
const EngagementImageCard = forwardRef<HTMLDivElement, EngagementImageCardProps>(({ wedding, design, watermark }, ref) => {
  const { width, height } = ENGAGEMENT_IMAGE_SIZE;
  const palette = resolvePalette(design);
  const font = resolveFont(design);
  const hasPhoto = !!wedding.main_picture_url;
  const serif = "'Cormorant Garamond', serif";

  // Names scale: the web sizes are in rem for a phone; the card is ~2.6× wider.
  const namesSize = { script: 150, serif: 108, classic: 80, garamond: 118 }[font.id] * (hasPhoto ? 0.8 : 1);
  const date = formatLongDate(wedding.wedding_date);
  const time = design.venueTime ? formatTimeTo12Hour(design.venueTime) : "";
  const rsvpBy = formatShortDate(wedding.rsvp_deadline);
  const message = (wedding.main_description || "").trim();

  const frameInset = 48;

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
      {/* Double frame */}
      {design.framed && (
        <>
          <div style={{ position: "absolute", inset: frameInset, border: `2px solid ${palette.accent}` }} />
          <div style={{ position: "absolute", inset: frameInset + 14, border: `1px solid ${palette.accent}` }} />
        </>
      )}

      <div
        style={{
          position: "absolute",
          inset: frameInset + 40,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          gap: 0,
        }}
      >
        {hasPhoto && (
          <div
            style={{
              width: 380,
              height: 440,
              borderRadius: "190px 190px 0 0",
              backgroundImage: `url("${wedding.main_picture_url}")`,
              backgroundSize: "cover",
              backgroundPosition: `50% ${wedding.main_picture_position_y ?? 50}%`,
              border: `3px solid ${palette.accent}`,
              marginBottom: 44,
              flexShrink: 0,
            }}
          />
        )}

        {design.hosts && (
          <div style={{ fontSize: 34, letterSpacing: 8, textTransform: "uppercase", opacity: 0.8, marginBottom: 24, maxWidth: 860 }}>
            {design.hosts}
          </div>
        )}
        {design.announcement && (
          <div style={{ fontSize: 46, fontStyle: "italic", maxWidth: 900, lineHeight: 1.3 }}>{design.announcement}</div>
        )}

        <div
          style={{
            fontFamily: font.family,
            fontSize: namesSize,
            fontWeight: font.weight,
            fontStyle: font.italic ? "italic" : "normal",
            letterSpacing: font.tracking ? 6 : 0,
            color: palette.accent,
            lineHeight: 1.15,
            marginTop: hasPhoto ? 18 : 36,
            maxWidth: 860,
            overflowWrap: "anywhere",
          }}
        >
          {wedding.bride_name || "Her name"}
          <span style={{ fontFamily: serif, fontStyle: "italic", fontWeight: 400, fontSize: namesSize * 0.45, color: palette.text, opacity: 0.8, letterSpacing: 0, margin: "0 0.35em" }}>
            &amp;
          </span>
          {wedding.groom_name || "His name"}
        </div>

        <div style={{ width: 120, height: 2, background: palette.accent, margin: hasPhoto ? "30px 0" : "44px 0" }} />

        {date && <div style={{ fontSize: 52, letterSpacing: 2 }}>{date}</div>}
        {(time || design.venueName) && (
          <div style={{ fontSize: 42, marginTop: 16, opacity: 0.9 }}>
            {[time, design.venueName].filter(Boolean).join("  ·  ")}
          </div>
        )}

        {!hasPhoto && message && (
          <div style={{ fontSize: 40, fontStyle: "italic", lineHeight: 1.45, maxWidth: 820, marginTop: 48, opacity: 0.9 }}>{message}</div>
        )}

        {rsvpBy && (
          <div style={{ fontSize: 30, letterSpacing: 6, textTransform: "uppercase", color: palette.accent, marginTop: 48 }}>
            Kindly reply by {rsvpBy}
          </div>
        )}
      </div>

      {watermark && (
        <div
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
          }}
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
});

EngagementImageCard.displayName = "EngagementImageCard";

export default EngagementImageCard;
