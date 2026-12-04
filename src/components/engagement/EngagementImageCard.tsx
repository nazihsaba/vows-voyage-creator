import { forwardRef, useCallback, useLayoutEffect, useRef, useState } from "react";
import { formatTimeTo12Hour } from "@/lib/formatTime";
import { parseLocalDate } from "@/lib/weddingDate";
import {
  ENGAGEMENT_IMAGE_SIZE,
  EngagementBlockId,
  EngagementDesign,
  engagementInitials,
  resolveFont,
  resolvePalette,
  withAlpha,
} from "@/lib/engagementDesign";
import { Diamond, FadeRule, Monogram, OrnamentRule, Sparkles, StarMark, StationeryFrame } from "./engagementArt";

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

const formatShortDate = (value?: string | null) => {
  const d = parseLocalDate(value);
  if (!value || isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long" });
};

const pad2 = (n: number) => String(n).padStart(2, "0");

// Classic
const FRAME_INSET = 48;
const CONTENT_INSET = FRAME_INSET + 52;
// Modern
const HERO_H = 700;
const STRIP_H = 190;
const DETAILS_PAD = { top: 46, side: 76, bottom: 60 };
// Soirée
const SOIREE_PAD = { top: 130, side: 110, bottom: 110 };
const SOIREE_PHOTO_H = 600;
/** With a photo, the names start over the photo's fade. */
const SOIREE_PHOTO_TOP = 470;

/**
 * The WhatsApp image version of an engagement invite, drawn at its real size
 * (1080 × 1350), in the same layout as the link (classic, modern or soirée).
 * It is built from the SAME settings as the link version — the same sections,
 * in the same order, with the same on/off switches. Blocks that can't move in
 * a picture use their still version (countdown → "Save the date", RSVP →
 * "Kindly reply by").
 *
 * When many sections are on, the content shrinks together to fit.
 * Built only from what html2canvas draws reliably: plain borders, border-radius,
 * background images with background-size, gradients, solid colours and text.
 */
const EngagementImageCard = forwardRef<HTMLDivElement, EngagementImageCardProps>(
  ({ wedding, design, gallery = [], watermark }, ref) => {
    const { width, height } = ENGAGEMENT_IMAGE_SIZE;
    const palette = resolvePalette(design);
    const font = resolveFont(design);
    const layout = design.layout;

    const ink = palette.text;
    const acc = palette.accent;
    const bg = palette.background;
    const soft = palette.soft;
    const line = withAlpha(ink, 0.18);
    const muted = withAlpha(ink, 0.76);

    // ── Fit: one size factor for the flowing content, so it always fits its box ──
    const [k, setK] = useState(1);
    const contentRef = useRef<HTMLDivElement>(null);
    const available =
      layout === "modern"
        ? height - HERO_H - STRIP_H - DETAILS_PAD.top - DETAILS_PAD.bottom
        : layout === "soiree"
          ? height - (wedding.main_picture_url ? SOIREE_PHOTO_TOP : SOIREE_PAD.top) - SOIREE_PAD.bottom
          : height - CONTENT_INSET * 2;

    // The largest size known to overflow. A line can wrap at one size and not at a
    // slightly smaller one, so without this the fit could bounce between the two forever.
    const ceiling = useRef(1);
    const contentKey = JSON.stringify([design, wedding, gallery.map((img) => img.image_url)]);
    useLayoutEffect(() => {
      ceiling.current = 1;
    }, [contentKey]);

    const fit = useCallback(() => {
      const el = contentRef.current;
      if (!el || !el.scrollHeight) return;
      setK((current) => {
        // Sizes scale with k, so the height at k=1 is about scrollHeight / current.
        const ideal = Math.max(0.45, Math.min(1, (current * available) / el.scrollHeight));
        if (el.scrollHeight > available + 1) {
          ceiling.current = Math.min(ceiling.current, current);
          return ideal < current ? ideal : current;
        }
        const next = Math.min(ideal, ceiling.current - 0.01);
        return next - current > 0.01 ? next : current;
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
    const photo = wedding.main_picture_url || null;
    const photoPosition = `50% ${wedding.main_picture_position_y ?? 50}%`;
    const first = wedding.bride_name || "Her name";
    const second = wedding.groom_name || "His name";
    const date = getDateParts(wedding.wedding_date);
    const longDate = date ? `${date.day} ${date.month} ${date.year}` : "";
    const time = design.venueTime ? formatTimeTo12Hour(design.venueTime) : "";
    const rsvpBy = formatShortDate(wedding.rsvp_deadline);
    const message = (wedding.main_description || "").trim();

    /** Names font size at k = 1, per font, for a stacked name. */
    const namesBase = { script: 150, serif: 104, classic: 78, garamond: 116 }[font.id];

    const namesStyle = (size: number, color = acc): React.CSSProperties => ({
      fontFamily: font.family,
      fontSize: size,
      fontWeight: font.weight,
      fontStyle: font.italic ? "italic" : "normal",
      letterSpacing: font.tracking ? Math.round(size * 0.07) : 0,
      color,
      lineHeight: 1.08,
      overflowWrap: "anywhere",
    });

    const caps = (size: number, color: string, family = layout === "modern" ? SANS : SERIF, spacing = 0.3): React.CSSProperties => ({
      fontFamily: family,
      fontSize: size,
      fontWeight: family === SANS ? 400 : 600,
      letterSpacing: Math.round(size * spacing),
      textTransform: "uppercase",
      color,
    });

    const classicLabel = (text: string, top = 40) => (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: px(18), marginTop: px(top) }}>
        <span style={{ width: px(46), height: 2, background: acc }} />
        <Diamond size={px(9)} color={acc} />
        <span style={caps(px(28), acc)}>{text}</span>
        <Diamond size={px(9)} color={acc} />
        <span style={{ width: px(46), height: 2, background: acc }} />
      </div>
    );

    const plainLabel = (text: string, top = 38) =>
      layout === "classic" ? (
        classicLabel(text, top)
      ) : layout === "soiree" ? (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: px(20), marginTop: px(top) }}>
          <StarMark size={px(18)} color={acc} />
          <span style={caps(px(27), acc)}>{text}</span>
          <StarMark size={px(18)} color={acc} />
        </div>
      ) : (
        <div style={{ ...caps(px(layout === "modern" ? 24 : 27), acc), marginTop: px(top) }}>{text}</div>
      );

    // ── The non-cover blocks, shared by all layouts (styled per layout) ──
    const detailBlock = (id: EngagementBlockId) => {
      const left = layout === "modern";
      switch (id) {
        case "cover":
          return null;
        case "message":
          if (!message) return null;
          return (
            <div
              key="message"
              style={{
                fontFamily: SERIF,
                fontSize: px(left ? 36 : 40),
                fontStyle: "italic",
                lineHeight: 1.45,
                maxWidth: left ? undefined : 860,
                marginTop: px(left ? 0 : 40),
                color: muted,
              }}
            >
              {message}
            </div>
          );
        case "countdown":
          return <div key="countdown">{plainLabel("Save the date")}</div>;
        case "location":
          if (!time && !design.venueName) return null;
          return (
            <div key="location" style={{ marginTop: px(left ? 30 : 36) }}>
              {design.venueName && (
                <div style={{ fontFamily: left ? DISPLAY : SERIF, fontSize: px(left ? 42 : 46), color: layout === "soiree" ? acc : ink, lineHeight: 1.2 }}>{design.venueName}</div>
              )}
              {time && <div style={{ ...caps(px(26), muted, undefined, 0.22), marginTop: px(10) }}>{time}</div>}
            </div>
          );
        case "rsvp":
          if (!rsvpBy) return null;
          return <div key="rsvp">{plainLabel(`Kindly reply by ${rsvpBy}`, left ? 30 : 38)}</div>;
        case "gallery":
          if (gallery.length === 0) return null;
          return (
            <div key="gallery" style={{ display: "flex", gap: px(16), justifyContent: left ? "flex-start" : "center", marginTop: px(40) }}>
              {gallery.slice(0, 3).map((img) => {
                const picture = (
                  <div
                    key={img.id}
                    style={{
                      width: px(layout === "soiree" ? 200 : layout === "classic" ? 194 : 210),
                      height: px(layout === "soiree" ? 260 : layout === "classic" ? 194 : 210),
                      borderRadius: layout === "soiree" ? px(16) : layout === "classic" ? 0 : px(4),
                      backgroundImage: `url("${img.image_url}")`,
                      backgroundSize: "cover",
                      backgroundPosition: `50% ${img.position_y ?? 50}%`,
                    }}
                  />
                );
                // Classic: a mat and a fine gold rule, drawn as real borders (html2canvas
                // paints an outline shadow over the photo instead of around it).
                return layout === "classic" ? (
                  <div key={img.id} style={{ padding: px(8), background: bg, border: `2px solid ${withAlpha(acc, 0.5)}` }}>
                    {picture}
                  </div>
                ) : (
                  picture
                );
              })}
            </div>
          );
      }
    };

    // ==================== CLASSIC ====================
    const classic = () => (
      <>
        {design.framed && <StationeryFrame inset={FRAME_INSET} gap={12} radius={46} color={acc} outerColor={withAlpha(acc, 0.5)} outer={2} inner={2} />}
        <div
          style={{ position: "absolute", inset: CONTENT_INSET, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}
        >
          <div ref={contentRef} style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", width: "100%", flexShrink: 0 }}>
            {visible.map((id) =>
              id === "cover" ? (
                <div key="cover" style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: visible[0] === "cover" ? 0 : px(48) }}>
                  {photo ? (
                    <div style={{ padding: px(12), borderRadius: "50%", background: bg, border: `2px solid ${acc}`, marginBottom: px(36) }}>
                      <div
                        style={{
                          width: px(306),
                          height: px(386),
                          borderRadius: "50%",
                          backgroundImage: `url("${photo}")`,
                          backgroundSize: "cover",
                          backgroundPosition: photoPosition,
                        }}
                      />
                    </div>
                  ) : (
                    <div style={{ marginBottom: px(46) }}>
                      <Monogram
                        initials={engagementInitials(wedding.bride_name, wedding.groom_name)}
                        size={px(118)}
                        family={font.family}
                        weight={font.weight}
                        ink={acc}
                        color={muted}
                      />
                    </div>
                  )}
                  {design.hosts && <div style={{ ...caps(px(30), muted), lineHeight: 1.5, maxWidth: 860 }}>{design.hosts}</div>}
                  {design.announcement && (
                    <div style={{ fontFamily: SERIF, fontSize: px(44), fontStyle: "italic", color: muted, maxWidth: 860, lineHeight: 1.3, marginTop: px(design.hosts ? 14 : 0) }}>
                      {design.announcement}
                    </div>
                  )}
                  <div style={{ ...namesStyle(px(namesBase * (photo ? 0.85 : 1))), marginTop: px(30) }}>{first}</div>
                  <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: px(58), color: muted, lineHeight: 1.1 }}>&amp;</div>
                  <div style={namesStyle(px(namesBase * (photo ? 0.85 : 1)))}>{second}</div>
                  <OrnamentRule width={px(84)} color={acc} diamond={px(11)} gap={px(22)} thickness={2} style={{ margin: `${px(40)}px 0 ${px(26)}px` }} />
                  {date && <div style={caps(px(26), muted)}>{date.weekday}</div>}
                  {longDate && <div style={{ fontFamily: SERIF, fontSize: px(58), color: ink, marginTop: px(6), letterSpacing: px(1) }}>{longDate}</div>}
                </div>
              ) : (
                detailBlock(id)
              ),
            )}
          </div>
        </div>
      </>
    );

    // ==================== MODERN ====================
    const heroText = photo ? "#ffffff" : bg;
    const modern = () => {
      const heroNames = Math.round(namesBase * 1.12);
      return (
        <>
          <div style={{ position: "absolute", left: 0, top: 0, width, height: HERO_H, background: photo ? "#1d1714" : acc, overflow: "hidden" }}>
            {photo ? (
              <>
                <div style={{ position: "absolute", inset: 0, backgroundImage: `url("${photo}")`, backgroundSize: "cover", backgroundPosition: photoPosition }} />
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    backgroundImage: "linear-gradient(180deg, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0) 18%, rgba(0,0,0,0.32) 38%, rgba(0,0,0,0.78) 100%)",
                  }}
                />
              </>
            ) : (
              <div
                style={{ position: "absolute", right: -70, top: -40, fontFamily: DISPLAY, fontStyle: "italic", fontSize: 820, lineHeight: 1, color: withAlpha(heroText, 0.1) }}
              >
                &amp;
              </div>
            )}
            {design.framed && <div style={{ position: "absolute", inset: 30, border: `2px solid ${withAlpha(heroText, 0.5)}` }} />}
            <div
              style={{ position: "absolute", left: 76, right: 76, top: 72, display: "flex", justifyContent: "space-between", ...caps(26, heroText, SANS, 0.32) }}
            >
              <span>The engagement</span>
              {date && <span style={{ letterSpacing: 6 }}>{`${pad2(date.day)}.${pad2(date.monthNum)}.${date.year}`}</span>}
            </div>
            <div style={{ position: "absolute", left: 76, right: 76, bottom: 70, textAlign: "left" }}>
              {design.hosts && <div style={{ ...caps(26, withAlpha(heroText, 0.85), SANS, 0.3), lineHeight: 1.6 }}>{design.hosts}</div>}
              {design.announcement && (
                <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 40, color: withAlpha(heroText, 0.88), marginTop: design.hosts ? 8 : 0, lineHeight: 1.3 }}>
                  {design.announcement}
                </div>
              )}
              <div style={{ ...namesStyle(heroNames, heroText), marginTop: design.hosts || design.announcement ? 26 : 0 }}>{first}</div>
              <div style={namesStyle(heroNames, heroText)}>
                <span style={{ fontFamily: DISPLAY, fontStyle: "italic", fontWeight: 400, fontSize: Math.round(heroNames * 0.55), opacity: 0.85, marginRight: 18, letterSpacing: 0 }}>
                  &amp;
                </span>
                {second}
              </div>
            </div>
          </div>

          {/* date strip */}
          <div style={{ position: "absolute", left: 0, top: HERO_H, width, height: STRIP_H, display: "flex", borderBottom: `2px solid ${line}` }}>
            {(date
              ? [
                  { big: pad2(date.day), small: date.weekday },
                  { big: pad2(date.monthNum), small: date.month },
                  { big: String(date.year), small: "Year" },
                ]
              : []
            ).map((cell, i) => (
              <div
                key={cell.small}
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  borderLeft: i ? `2px solid ${line}` : undefined,
                }}
              >
                <div style={{ fontFamily: SERIF, fontWeight: 600, fontSize: 92, lineHeight: 1, color: ink }}>{cell.big}</div>
                <div style={{ ...caps(22, acc, SANS, 0.26), marginTop: 16 }}>{cell.small}</div>
              </div>
            ))}
          </div>

          <div
            style={{
              position: "absolute",
              left: DETAILS_PAD.side,
              right: DETAILS_PAD.side,
              top: HERO_H + STRIP_H + DETAILS_PAD.top,
              bottom: DETAILS_PAD.bottom,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
            }}
          >
            <div ref={contentRef} style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", textAlign: "left", width: "100%", flexShrink: 0 }}>
              {visible.filter((id) => id !== "cover").map((id) => detailBlock(id))}
            </div>
          </div>
        </>
      );
    };

    // ==================== SOIRÉE ====================
    // A candlelit evening: a warm glow, gold dust, a crescent moon (or the couple's
    // photo melting into the night), glowing script names and a "Saturday | 04 | March" date.
    const glowName = `0 0 ${px(40)}px ${withAlpha(acc, palette.dark ? 0.4 : 0.2)}`;
    const dateSide = (text: string, align: "right" | "left") => (
      <span
        style={{
          ...caps(px(25), acc, SERIF, 0.28),
          width: px(230),
          padding: `${px(16)}px 0 ${px(14)}px`,
          borderTop: `2px solid ${withAlpha(acc, 0.6)}`,
          borderBottom: `2px solid ${withAlpha(acc, 0.6)}`,
          textAlign: align,
        }}
      >
        {text}
      </span>
    );
    const soiree = () => (
      <>
        {photo && (
          <div style={{ position: "absolute", left: 0, top: 0, width, height: SOIREE_PHOTO_H }}>
            <div style={{ position: "absolute", inset: 0, backgroundImage: `url("${photo}")`, backgroundSize: "cover", backgroundPosition: photoPosition }} />
            <div
              style={{
                position: "absolute",
                inset: 0,
                backgroundImage: `linear-gradient(180deg, ${withAlpha(bg, 0.35)} 0%, ${withAlpha(bg, 0)} 16%, ${withAlpha(bg, 0)} 40%, ${withAlpha(bg, 0.9)} 76%, ${bg} 92%)`,
              }}
            />
          </div>
        )}
        {/* candlelight behind the names */}
        <div
          style={{
            position: "absolute",
            left: -160,
            right: -160,
            top: photo ? 380 : 120,
            height: 1100,
            backgroundImage: `radial-gradient(closest-side, ${withAlpha(acc, palette.dark ? 0.26 : 0.11)} 0%, ${withAlpha(acc, 0)} 100%)`,
          }}
        />
        <div style={{ position: "absolute", inset: 0, opacity: photo ? 0.5 : 0.7 }}>
          <Sparkles color={acc} unit={15} />
        </div>
        {design.framed && (
          <>
            {/* over a photo the top line would cut through it */}
            {!photo && <FadeRule width={260} color={acc} star={22} gap={22} thickness={2} style={{ position: "absolute", left: 0, right: 0, top: 58 }} />}
            <FadeRule width={260} color={acc} star={22} gap={22} thickness={2} style={{ position: "absolute", left: 0, right: 0, bottom: 58 }} />
          </>
        )}
        <div
          style={{
            position: "absolute",
            left: SOIREE_PAD.side,
            right: SOIREE_PAD.side,
            top: photo ? SOIREE_PHOTO_TOP : SOIREE_PAD.top,
            bottom: SOIREE_PAD.bottom,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div ref={contentRef} style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", width: "100%", flexShrink: 0 }}>
            {visible.map((id) =>
              id === "cover" ? (
                <div key="cover" style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: visible[0] === "cover" ? 0 : px(44) }}>
                  {design.hosts && <div style={{ ...caps(px(27), acc), lineHeight: 1.5, maxWidth: 840 }}>{design.hosts}</div>}
                  {design.announcement && (
                    <div style={{ fontFamily: SERIF, fontSize: px(42), fontStyle: "italic", color: muted, maxWidth: 840, lineHeight: 1.3, marginTop: px(design.hosts ? 12 : 0) }}>
                      {design.announcement}
                    </div>
                  )}
                  <div style={{ ...namesStyle(px(namesBase * 1.02)), textShadow: glowName, marginTop: px(design.hosts || design.announcement ? 26 : 0) }}>{first}</div>
                  <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: px(54), color: muted, lineHeight: 1 }}>&amp;</div>
                  <div style={{ ...namesStyle(px(namesBase * 1.02)), textShadow: glowName }}>{second}</div>
                  {date ? (
                    <>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: px(30), marginTop: px(44) }}>
                        {dateSide(date.weekday, "right")}
                        <span style={{ fontFamily: SERIF, fontWeight: 500, fontSize: px(124), lineHeight: 1, color: acc }}>{pad2(date.day)}</span>
                        {dateSide(date.month, "left")}
                      </div>
                      <div style={{ ...caps(px(25), acc, SERIF, 0.34), marginTop: px(18) }}>
                        {date.year}
                        {/* the time sits with the venue when that section is on */}
                        {time && !visible.includes("location") ? ` · ${time}` : ""}
                      </div>
                    </>
                  ) : null}
                </div>
              ) : (
                detailBlock(id)
              ),
            )}
          </div>
        </div>
      </>
    );

    return (
      <div
        ref={ref}
        style={{
          width,
          height,
          position: "relative",
          overflow: "hidden",
          background: bg,
          color: ink,
          boxSizing: "border-box",
          fontFamily: SERIF,
        }}
      >
        {layout === "modern" ? modern() : layout === "soiree" ? soiree() : classic()}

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
                color: layout === "modern" ? "#000000" : ink,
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
