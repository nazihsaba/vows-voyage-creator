import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, Copy, MapPin } from "lucide-react";
import { EditableField } from "@/components/EditableField";
import TemplatePreviewFooter from "@/components/templates/TemplatePreviewFooter";
import LanguageToggle from "@/components/templates/LanguageToggle";
import { RsvpSection } from "@/components/templates/RsvpSection";
import { EventIcon } from "@/components/templates/EventIcon";
import TapToPlayMusic from "@/components/templates/TapToPlayMusic";
import TemplateLoader from "@/components/templates/TemplateLoader";
import { buildTemplateFontStyle } from "@/components/templateFontDefaults";
import { DrawOnView, EFFECTS_CSS, Reveal, RollingNumber, prefersReducedMotion, useInView } from "@/components/templates/reverie/ReverieEffects";
import { useArabicContent } from "@/hooks/useArabicContent";
import { useHeroLoader } from "@/hooks/useHeroLoader";
import { useTemplateAudio } from "@/hooks/useTemplateAudio";
import { applyFadeLoop } from "@/lib/audioFadeLoop";
import { formatLocalizedDate } from "@/lib/formatDate";
import { formatTimeTo12Hour } from "@/lib/formatTime";
import { getCountdownTarget, parseLocalDate } from "@/lib/weddingDate";
import bouquet from "@/assets/envelope/bouquet.webp";
import lace from "@/assets/envelope/lace.webp";
import { ChapelSketch, CurvedArrow, DinnerIcon, EnvelopeMark, Filigree, GiftMark, Heart, HeartIcon, LaceArch, LaceTrim, MusicIcon, OvalPhoto, RingsIcon, ToastIcon, TornEdge, VillaSketch } from "./envelope/EnvelopeArt";
import { BLUSH, GOLD, GOLD_LIGHT, INK, IVORY, LINEN, MUTED, ON_WINE, ON_WINE_MUTED, PAPER, WINE, WINE_DEEP, WINE_SOFT, paperGrain, useBoxSize } from "./envelope/envelopeTheme";
import { EnvelopeOpening } from "./envelope/EnvelopeOpening";
import { EnvelopeGallery, type EnvelopeGalleryImage } from "./envelope/EnvelopeGallery";

/**
 * Envelope Ivory — ivory stationery, wine accents and watercolour florals.
 * Opens on ivory lace with a wax-sealed envelope; tapping lifts out the bouquet, the
 * couple's photo, an invitation card and a heart date card. Then: the lace-edged arch
 * invitation, a torn-paper letter on wine, the countdown between gold filigree, our story,
 * a hand-drawn timeline, sketched venue cards, moments, gifts, RSVP and a closing note.
 * Everything comes from the couple's form; event notes only show when the couple wrote one.
 */

/** The wedding fields this template reads (the record has more). */
interface EnvelopeWedding {
  groom_name?: string | null;
  bride_name?: string | null;
  groom_family?: string | null;
  bride_family?: string | null;
  wedding_date?: string | null;
  main_picture_url?: string | null;
  main_picture_position_y?: number | null;
  main_description?: string | null;
  rsvp_deadline?: string | null;
  audio_url?: string | null;
  audio_start_time?: number | null;
  audio_end_time?: number | null;
  template_fonts?: Record<string, string> | null;
  field_customizations?: Record<string, unknown> | null;
  [key: string]: unknown;
}

interface EnvelopeLocation {
  type: string;
  location_name?: string | null;
  location_link?: string | null;
  time?: string | null;
  note?: string | null;
  icon?: string;
  custom_title?: string | null;
  display_order?: number | null;
}

interface EnvelopeGift {
  id: string;
  card_name: string;
  card_number: string;
}

type FieldStyle = Record<string, unknown>;

interface EnvelopeTemplateProps {
  wedding: EnvelopeWedding;
  locations: EnvelopeLocation[];
  gallery?: EnvelopeGalleryImage[];
  giftCards?: EnvelopeGift[];
  isOwner?: boolean;
  isPreview?: boolean;
  onFieldUpdate?: (fieldId: string, text: string, style: FieldStyle) => void;
  getFieldValue?: (fieldId: string, defaultValue: string) => string;
  getFieldStyle?: (fieldId: string) => FieldStyle;
  invitees?: Array<{ id: string; name: string }>;
  rsvpResponses?: Record<string, boolean | null>;
  handleRsvpToggle?: (inviteeId: string, isAttending: boolean | null) => void;
  handleRsvpSubmit?: (wishesMessage?: string) => void;
  numberOfPersons?: number;
  isRsvpDeadlinePassed?: boolean;
  submittingRsvp?: boolean;
}

const FONT_TITLE = "var(--font-template-title)";
const FONT_SUBTITLE = "var(--font-template-subtitle)";
const FONT_HEADING = "var(--font-template-heading)";
const FONT_BODY = "var(--font-template-body)";
const FONT_COUNTDOWN = "var(--font-template-countdown)";
const LABEL_FONT = '"Cinzel", "Cormorant Garamond", serif';

const LABEL: React.CSSProperties = {
  fontFamily: LABEL_FONT,
  fontSize: 10.5,
  letterSpacing: "0.3em",
  textTransform: "uppercase",
};

const KEYFRAMES = `
.ev-ar .ev-label { font-size: 12.5px !important; letter-spacing: 0 !important; text-transform: none !important; line-height: 1.7 !important; }
.ev-ar .ev-label-sm { font-size: 10px !important; letter-spacing: 0 !important; text-transform: none !important; }
.ev-ar .ev-heart-label { font-size: 8.5px !important; letter-spacing: 0 !important; }
@keyframes ev-in { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes ev-rise { from { opacity: 0; transform: translateY(22px); } to { opacity: 1; transform: none; } }
@keyframes ev-bloom { from { opacity: 0; transform: var(--ev-from); } to { opacity: 1; transform: var(--ev-to); } }
@keyframes ev-cue { 0%, 100% { transform: scaleY(.3); transform-origin: top; opacity: .4; } 50% { transform: scaleY(1); transform-origin: top; opacity: 1; } }
@keyframes ev-sway { from { transform: var(--ev-to) rotate(-1.2deg); } to { transform: var(--ev-to) rotate(1.2deg); } }
`;

const pad = (n: number) => String(n).padStart(2, "0");

/** A script section title with a small label above it. */
const SectionTitle = ({ kicker, title, color = WINE, kickerColor = GOLD }: { kicker?: string; title: string; color?: string; kickerColor?: string }) => (
  <div className="text-center">
    {kicker && <p className="ev-label" style={{ ...LABEL, color: kickerColor }}>{kicker}</p>}
    <h2 style={{ fontFamily: FONT_HEADING, fontWeight: 400, fontSize: "clamp(50px, 13.5vw, 68px)", lineHeight: 1.02, color, marginTop: kicker ? 8 : 0 }}>
      {title}
    </h2>
  </div>
);

/** A rounded pill link (map, calendar). */
const Pill = ({ href, children, solid = false, onWine = false }: { href: string; children: React.ReactNode; solid?: boolean; onWine?: boolean }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className="inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b8976a] ev-label"
    style={{
      ...LABEL,
      fontSize: 10,
      letterSpacing: "0.26em",
      gap: 9,
      padding: "13px 26px",
      borderRadius: 999,
      textDecoration: "none",
      border: `1px solid ${onWine ? GOLD_LIGHT : WINE}`,
      background: solid ? WINE : "transparent",
      color: solid ? ON_WINE : onWine ? GOLD_LIGHT : WINE,
      boxShadow: solid ? "0 12px 22px -12px rgba(74,19,32,.6)" : undefined,
    }}
  >
    {children}
  </a>
);

/** Gift cards with a copy button each. */
const GiftList = ({ giftCards }: { giftCards: Array<{ id: string; card_name: string; card_number: string }> }) => {
  const { t } = useTranslation();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = (id: string, value: string) => {
    navigator.clipboard
      ?.writeText(value)
      .then(() => {
        setCopiedId(id);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopiedId(null), 1800);
      })
      .catch(() => {});
  };
  return (
    <ul className="flex flex-col items-center" style={{ listStyle: "none", margin: 0, padding: 0 }}>
      {giftCards.map((card, i) => {
        const copied = copiedId === card.id;
        return (
          <li key={card.id} className="flex w-full flex-col items-center text-center">
            {i > 0 && <Heart size={10} color={GOLD} style={{ margin: "22px 0" }} />}
            <p className="ev-label" style={{ ...LABEL, fontSize: 10, color: GOLD }}>{card.card_name}</p>
            <p
              dir="ltr"
              style={{
                fontFamily: FONT_SUBTITLE,
                fontSize: "clamp(24px, 7vw, 30px)",
                lineHeight: 1.2,
                letterSpacing: "0.08em",
                color: INK,
                marginTop: 6,
                whiteSpace: "pre-line",
                overflowWrap: "anywhere",
              }}
            >
              {card.card_number}
            </p>
            <button
              type="button"
              onClick={() => copy(card.id, card.card_number)}
              aria-label={`${t("envelope.copy", "Copy")} ${card.card_name}`}
              className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b8976a] ev-label"
              style={{
                ...LABEL,
                fontSize: 9.5,
                letterSpacing: "0.24em",
                gap: 8,
                marginTop: 14,
                padding: "9px 18px",
                borderRadius: 999,
                border: `1px solid ${WINE}`,
                background: copied ? WINE : "transparent",
                color: copied ? ON_WINE : WINE,
                transition: "background .25s ease, color .25s ease",
                cursor: "pointer",
              }}
            >
              {copied ? <Check aria-hidden className="h-3.5 w-3.5" /> : <Copy aria-hidden className="h-3.5 w-3.5" />}
              <span aria-live="polite">{copied ? t("envelope.copied", "Copied") : t("envelope.copy", "Copy")}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
};

type DayEntry = {
  key: string;
  order: number;
  time: string;
  title: string;
  place: string;
  note: string;
  icon?: string;
  drawn: () => JSX.Element;
};

/** One stop on the timeline: text on one side, the event's icon on the other, a heart on the line. */
const TimelineStop = ({
  entry,
  index,
  last,
  rtl,
  note,
}: {
  entry: DayEntry;
  index: number;
  last: boolean;
  /** Arabic: the two sides swap, so the slide-in, the arrows and the time's alignment mirror too */
  rtl: boolean;
  note: React.ReactNode;
}) => {
  const { ref, inView } = useInView<HTMLDivElement>({ rootMargin: "0px 0px -18% 0px", threshold: 0 });
  const lit = inView || prefersReducedMotion();
  const textFirst = index % 2 === 0;
  const Drawn = entry.drawn;
  const slide = (fromStart: boolean): React.CSSProperties => ({
    opacity: lit ? 1 : 0,
    transform: lit ? "none" : `translateX(${fromStart !== rtl ? -18 : 18}px)`,
    transition: "opacity .9s ease, transform 1s cubic-bezier(.2,.7,.2,1)",
  });

  const text = (
    <div style={{ textAlign: textFirst ? "end" : "start", paddingTop: 4, ...slide(textFirst) }}>
      <p dir="ltr" style={{ fontFamily: FONT_SUBTITLE, fontSize: "clamp(24px, 6.6vw, 30px)", lineHeight: 1, color: WINE, textAlign: textFirst !== rtl ? "right" : "left" }}>
        {entry.time}
      </p>
      <p className="ev-label" style={{ ...LABEL, fontSize: 10.5, letterSpacing: "0.2em", color: INK, marginTop: 8, lineHeight: 1.6 }}>{entry.title}</p>
      {entry.place && <p style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 16, color: MUTED, marginTop: 3, lineHeight: 1.35 }}>{entry.place}</p>}
      {note}
    </div>
  );
  const icon = (
    <div className="flex flex-col" style={{ alignItems: textFirst ? "flex-start" : "flex-end", ...slide(!textFirst) }}>
      <span
        className="flex items-center justify-center rounded-full"
        style={{ width: 58, height: 58, border: `1px solid ${GOLD}`, background: PAPER, color: WINE, boxShadow: "0 8px 16px -10px rgba(74,19,32,.4)" }}
      >
        {entry.icon ? <EventIcon icon={entry.icon} className="w-7 h-7" /> : <Drawn />}
      </span>
      {!last && (
        <span style={{ marginTop: 10, marginInline: 6 }}>
          <CurvedArrow mirror={textFirst === rtl} />
        </span>
      )}
    </div>
  );

  return (
    <div ref={ref} className="relative grid" style={{ gridTemplateColumns: "1fr 46px 1fr", alignItems: "start", paddingBottom: last ? 0 : 12 }}>
      {textFirst ? text : icon}
      <span className="flex justify-center" style={{ paddingTop: 10 }}>
        <span
          className="flex items-center justify-center rounded-full"
          style={{
            width: 26,
            height: 26,
            background: IVORY,
            transform: lit ? "scale(1)" : "scale(.4)",
            opacity: lit ? 1 : 0.3,
            transition: "transform .6s cubic-bezier(.3,1.6,.5,1), opacity .6s ease",
          }}
        >
          <Heart size={15} color={WINE} />
        </span>
      </span>
      {textFirst ? icon : text}
    </div>
  );
};

export const EnvelopeTemplate = ({
  wedding,
  locations = [],
  gallery = [],
  giftCards = [],
  isPreview = false,
  onFieldUpdate = () => {},
  getFieldValue = (_id: string, def: string) => def,
  getFieldStyle = () => ({}),
  invitees = [],
  rsvpResponses = {},
  handleRsvpToggle = () => {},
  handleRsvpSubmit = () => {},
  numberOfPersons = 0,
  isRsvpDeadlinePassed = false,
  submittingRsvp = false,
}: EnvelopeTemplateProps) => {
  const { t } = useTranslation();
  const { isArabic, hasArabic, arabicOnly, getLocalizedValue, formatFamily, giftMessage } = useArabicContent(wedding);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const reducedMotion = prefersReducedMotion();

  const ceremony = locations.find((l) => l.type === "ceremony");
  const venue = locations.find((l) => l.type === "venue");
  const welcomeDrink = locations.find((l) => l.type === "welcome_drink");
  const mainPlace = venue || ceremony;

  const groomName = getLocalizedValue("groom_name", wedding.groom_name || "");
  const brideName = getLocalizedValue("bride_name", wedding.bride_name || "");
  const firstLetter = (s: string) => (s || "").trim().charAt(0).toUpperCase() || "A";
  const initials: [string, string] = [firstLetter(wedding.groom_name), firstLetter(wedding.bride_name)];

  const weddingDate = parseLocalDate(wedding.wedding_date);
  const validDate = !Number.isNaN(weddingDate.getTime());
  const dayNumber = validDate ? weddingDate.getDate() : "";
  const year = validDate ? weddingDate.getFullYear() : "";
  const weekday = validDate ? formatLocalizedDate(weddingDate, { weekday: "long" }, isArabic) : "";
  const monthName = validDate ? formatLocalizedDate(weddingDate, { month: "long" }, isArabic) : "";
  const longDate = validDate ? formatLocalizedDate(weddingDate, { weekday: "long", day: "numeric", month: "long", year: "numeric" }, isArabic) : "";
  const dottedDate = validDate ? `${pad(weddingDate.getDate())} · ${pad(weddingDate.getMonth() + 1)} · ${weddingDate.getFullYear()}` : "";
  const heartDate = validDate ? `${pad(weddingDate.getDate())}.${pad(weddingDate.getMonth() + 1)}.${String(weddingDate.getFullYear()).slice(2)}` : "";

  // The couple's photo: the main picture, or else the first gallery photo.
  const galleryImages = (gallery || []).filter((img) => img?.image_url);
  const storyPhoto = wedding.main_picture_url
    ? { src: wedding.main_picture_url, position: `50% ${Math.min(100, Math.max(0, wedding.main_picture_position_y ?? 50))}%` }
    : galleryImages[0]
      ? { src: galleryImages[0].image_url, position: `50% ${Math.min(100, Math.max(0, galleryImages[0].position_y ?? 50))}%` }
      : null;

  const { showLoader, fadingOut } = useHeroLoader({ imageUrl: wedding.main_picture_url });
  const { showTapToPlay, handleTapToPlay, isMusicUnlocked, setAudioElement } = useTemplateAudio(audioRef, wedding.audio_url, wedding.audio_start_time);
  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    if (!audio) return;
    applyFadeLoop(audio, wedding.audio_start_time || 0, wedding.audio_end_time, 0.5);
  };

  // ---------- Opening ----------
  const [opening, setOpening] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [opened, setOpened] = useState(false);
  const openInvitation = () => {
    if (opening) return;
    setOpening(true);
    audioRef.current?.play().catch(() => {});
  };
  const reveal = useCallback(() => setRevealed(true), []);
  const finishOpening = useCallback(() => setOpened(true), []);
  // Who the envelope is addressed to: the guests on this link, or a warm default.
  const guestNames = invitees.map((g) => g.name.trim()).filter(Boolean);
  const guestName =
    guestNames.length === 0
      ? t("envelope.dearestGuest", "Our dearest guest")
      : guestNames.length === 1
        ? guestNames[0]
        : guestNames.length === 2
          ? `${guestNames[0]} ${t("envelope.and", "and")} ${guestNames[1]}`
          : t("envelope.andFamily", { name: guestNames[0], defaultValue: "{{name}} & family" });
  const heroIn = (i: number, extra?: React.CSSProperties): React.CSSProperties =>
    reducedMotion
      ? { ...extra }
      : { opacity: 0, ...extra, animation: revealed || opened ? `ev-rise 1.1s cubic-bezier(.2,.7,.2,1) ${(0.15 + i * 0.13).toFixed(2)}s both` : undefined };

  const rootRef = useRef<HTMLDivElement>(null);
  const [archRef, arch] = useBoxSize<HTMLDivElement>();

  // No scrolling until the envelope has been opened. Locks the page and, inside a
  // scrolling box (the dashboard preview), that box too.
  useEffect(() => {
    if (opened) return;
    const root = rootRef.current;
    let box: HTMLElement | null = root?.parentElement ?? null;
    while (box && box !== document.body) {
      const oy = getComputedStyle(box).overflowY;
      if (oy === "auto" || oy === "scroll") break;
      box = box.parentElement;
    }
    if (box === document.body) box = null;
    const html = document.documentElement;
    const body = document.body;
    const prev = { html: html.style.overflow, body: body.style.overflow, touch: body.style.touchAction, box: box?.style.overflowY ?? "" };
    window.scrollTo(0, 0);
    if (box) box.scrollTop = 0;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    body.style.touchAction = "none";
    if (box) box.style.overflowY = "hidden";
    const block = (e: Event) => e.preventDefault();
    const scrollKeys = new Set([" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"]);
    const blockKeys = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      if (el?.getAttribute("role") === "button") return;
      if (scrollKeys.has(e.key)) e.preventDefault();
    };
    window.addEventListener("wheel", block, { passive: false });
    window.addEventListener("touchmove", block, { passive: false });
    window.addEventListener("keydown", blockKeys);
    return () => {
      html.style.overflow = prev.html;
      body.style.overflow = prev.body;
      body.style.touchAction = prev.touch;
      if (box) box.style.overflowY = prev.box;
      window.removeEventListener("wheel", block);
      window.removeEventListener("touchmove", block);
      window.removeEventListener("keydown", blockKeys);
    };
  }, [opened]);

  // ---------- The day (from the couple's events) ----------
  const orderOf = (loc?: EnvelopeLocation) => (typeof loc?.display_order === "number" ? loc.display_order : 999);
  const dayEntries: DayEntry[] = [];
  if (ceremony)
    dayEntries.push({
      key: "ceremony",
      order: orderOf(ceremony),
      time: formatTimeTo12Hour(ceremony.time) || "",
      title: t("events.ceremony"),
      place: getLocalizedValue("ceremony_location", ceremony.location_name || ""),
      note: ceremony.note ? getLocalizedValue("ceremony_note", ceremony.note) : "",
      icon: ceremony.icon,
      drawn: RingsIcon,
    });
  if (welcomeDrink)
    dayEntries.push({
      key: "welcome_drink",
      order: orderOf(welcomeDrink),
      time: formatTimeTo12Hour(welcomeDrink.time) || "",
      title: t("events.welcomeDrink"),
      place: getLocalizedValue("venue_location", welcomeDrink.location_name || venue?.location_name || ""),
      note: welcomeDrink.note ? getLocalizedValue("welcome_drink_note", welcomeDrink.note) : "",
      icon: welcomeDrink.icon,
      drawn: ToastIcon,
    });
  if (venue)
    dayEntries.push({
      key: "venue",
      order: orderOf(venue),
      time: formatTimeTo12Hour(venue.time) || "",
      title: t("events.dinnerParty"),
      place: getLocalizedValue("venue_location", venue.location_name || ""),
      note: venue.note ? getLocalizedValue("venue_note", venue.note) : "",
      icon: venue.icon,
      drawn: DinnerIcon,
    });
  locations
    .filter((l) => typeof l.type === "string" && l.type.startsWith("custom_"))
    .forEach((l, i) =>
      dayEntries.push({
        key: l.type,
        order: orderOf(l),
        time: formatTimeTo12Hour(l.time) || "",
        title: getLocalizedValue(`custom_title_${l.type}`, l.custom_title || "Event"),
        place: getLocalizedValue(`custom_location_${l.type}`, l.location_name || ""),
        note: l.note ? getLocalizedValue(`custom_note_${l.type}`, l.note) : "",
        icon: l.icon,
        drawn: i % 2 ? HeartIcon : MusicIcon,
      }),
    );
  dayEntries.sort((a, b) => a.order - b.order);
  const firstEventLoc = locations.find((l) => l.type === dayEntries[0]?.key) || ceremony || venue;

  // ---------- Countdown ----------
  const target = getCountdownTarget(wedding.wedding_date, firstEventLoc?.time);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  let diff = Number.isNaN(target.getTime()) ? 0 : Math.max(0, target.getTime() - now);
  const days = Math.floor(diff / 864e5);
  diff -= days * 864e5;
  const hrs = Math.floor(diff / 36e5);
  diff -= hrs * 36e5;
  const mins = Math.floor(diff / 6e4);
  diff -= mins * 6e4;
  const secs = Math.floor(diff / 1e3);
  const countdownUnits = [
    { value: String(days), label: t("countdown.days", "Days") },
    { value: pad(hrs), label: t("countdown.hours", "Hours") },
    { value: pad(mins), label: t("countdown.minutes", "Minutes") },
    { value: pad(secs), label: t("countdown.seconds", "Seconds") },
  ];

  // Google Calendar link for the day (Beirut time, from the first event).
  const calendarUrl = (() => {
    if (!validDate) return "";
    const [hh, mm] = String(firstEventLoc?.time || "18:00").split(":").map(Number);
    const start = new Date(weddingDate.getFullYear(), weddingDate.getMonth(), weddingDate.getDate(), hh || 18, mm || 0);
    const end = new Date(start.getTime() + 6 * 3600e3);
    const fmt = (dt: Date) => `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}T${pad(dt.getHours())}${pad(dt.getMinutes())}00`;
    const title = `${wedding.groom_name || ""} & ${wedding.bride_name || ""}`.trim();
    const where = mainPlace?.location_name || "";
    return (
      "https://calendar.google.com/calendar/render?action=TEMPLATE" +
      `&text=${encodeURIComponent(`${title} — Wedding`)}` +
      `&dates=${fmt(start)}/${fmt(end)}&ctz=Asia/Beirut` +
      (where ? `&location=${encodeURIComponent(where)}` : "")
    );
  })();

  const places = [
    ceremony && { key: "ceremony", loc: ceremony, label: t("events.ceremony"), name: getLocalizedValue("ceremony_location", ceremony.location_name || ""), Sketch: ChapelSketch },
    venue && { key: "venue", loc: venue, label: t("events.dinnerParty"), name: getLocalizedValue("venue_location", venue.location_name || ""), Sketch: VillaSketch },
  ].filter(Boolean) as Array<{ key: string; loc: EnvelopeLocation; label: string; name: string; Sketch: () => JSX.Element }>;
  const mapsHref = (loc: EnvelopeLocation) =>
    loc?.location_link || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc?.location_name || "")}`;

  const groomFamily = getFieldValue("groom-family", wedding.groom_family || "");
  const brideFamily = getFieldValue("bride-family", wedding.bride_family || "");
  const heroTime = formatTimeTo12Hour(firstEventLoc?.time) || "";
  const heroPlace = mainPlace ? getLocalizedValue(mainPlace.type === "venue" ? "venue_location" : "ceremony_location", mainPlace.location_name || "") : "";

  const editable = (fieldId: string, text: string, opts: { multiline?: boolean; tag?: keyof JSX.IntrinsicElements; className?: string } = {}) => (
    <EditableField
      fieldId={fieldId}
      text={getFieldValue(fieldId, text)}
      style={getFieldStyle(fieldId)}
      onUpdate={onFieldUpdate}
      isPreview={isPreview}
      multiline={opts.multiline}
      tag={opts.tag || "p"}
      className={opts.className ?? "whitespace-pre-line"}
    />
  );

  return (
    <div
      ref={rootRef}
      className={`w-full min-h-screen overflow-x-clip${isArabic ? " ev-ar" : ""}`}
      style={{ backgroundColor: IVORY, color: INK, fontFamily: FONT_BODY, ...buildTemplateFontStyle("envelope-ivory", wedding.template_fonts) }}
      dir="ltr"
    >
      <style>{KEYFRAMES + EFFECTS_CSS}</style>
      {showLoader && <TemplateLoader groomName={wedding.groom_name} brideName={wedding.bride_name} fadingOut={fadingOut} />}
      {hasArabic && !arabicOnly && <LanguageToggle />}
      {wedding.audio_url && (
        <>
          <audio ref={setAudioElement} src={wedding.audio_url} preload="auto" onTimeUpdate={handleTimeUpdate} />
          <TapToPlayMusic visible={showTapToPlay && opened} isUnlocked={isMusicUnlocked} onTap={handleTapToPlay} />
        </>
      )}

      <div dir={isArabic ? "rtl" : "ltr"}>
        {/* ==================== HERO: the lace-edged arch invitation ==================== */}
        <section
          className="relative overflow-hidden"
          style={{
            minHeight: "100svh",
            backgroundColor: IVORY,
            backgroundImage: `linear-gradient(180deg, rgba(251,247,241,.5) 0%, rgba(251,247,241,.78) 45%, ${IVORY} 96%), url(${lace})`,
            backgroundSize: "100% 100%, cover",
            backgroundPosition: "center, center top",
          }}
        >
          <div className="relative mx-auto flex flex-col items-center justify-center" style={{ minHeight: "100svh", padding: "64px 0 60px" }}>
            <div ref={archRef} className="relative" style={{ width: "min(84vw, 390px)" }}>
              <LaceArch w={arch.w} h={arch.h} shown={reducedMotion || revealed || opened} />
              <div className="relative flex flex-col items-center text-center" style={{ padding: "clamp(70px, 11vh, 92px) 30px clamp(104px, 14vh, 128px)" }}>
                <div style={heroIn(0)}>
                  <Filigree width={130} />
                </div>
                <p className="ev-label" style={{ ...LABEL, fontSize: 10, letterSpacing: "0.32em", lineHeight: 1.9, color: WINE, maxWidth: 220, marginTop: 14, ...heroIn(1) }}>
                  {t("envelope.together", "Together with their families")}
                </p>
                <div style={{ fontFamily: FONT_TITLE, fontSize: "clamp(60px, 17.5vw, 88px)", lineHeight: 1.02, color: WINE, marginTop: 18, ...heroIn(2) }}>
                  {editable("groom-name", groomName, { tag: "span", className: "" })}
                </div>
                <div style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 21, color: GOLD, margin: "2px 0", ...heroIn(3) }}>
                  {t("envelope.and", "and")}
                </div>
                <div style={{ fontFamily: FONT_TITLE, fontSize: "clamp(60px, 17.5vw, 88px)", lineHeight: 1.02, color: WINE, ...heroIn(4) }}>
                  {editable("bride-name", brideName, { tag: "span", className: "" })}
                </div>
                <p className="ev-label" style={{ ...LABEL, fontSize: 9.5, letterSpacing: "0.28em", lineHeight: 1.9, color: INK, maxWidth: 240, marginTop: 20, ...heroIn(5) }}>
                  {t("envelope.inviteYou", "Invite you to celebrate their wedding")}
                </p>
                {validDate && (
                  <div style={{ marginTop: 22, ...heroIn(6) }}>
                    <div className="flex items-center justify-center" style={{ gap: 14 }}>
                      <span className="ev-label" style={{ ...LABEL, fontSize: 10.5, letterSpacing: "0.22em", color: INK, minWidth: 76, textAlign: "end" }}>{weekday}</span>
                      <span aria-hidden style={{ width: 1, height: 40, background: GOLD }} />
                      <span dir="ltr" style={{ fontFamily: FONT_SUBTITLE, fontSize: 50, lineHeight: 1, color: WINE, fontWeight: 400 }}>
                        {dayNumber}
                      </span>
                      <span aria-hidden style={{ width: 1, height: 40, background: GOLD }} />
                      <span className="ev-label" style={{ ...LABEL, fontSize: 10.5, letterSpacing: "0.22em", color: INK, minWidth: 76, textAlign: "start" }}>{monthName}</span>
                    </div>
                    <p dir="ltr" style={{ ...LABEL, fontSize: 11, letterSpacing: "0.5em", color: GOLD, marginTop: 8 }}>
                      {year}
                    </p>
                  </div>
                )}
                {(heroTime || heroPlace) && (
                  <div style={{ marginTop: 16, ...heroIn(7) }}>
                    {heroTime && (
                      <p dir="ltr" style={{ ...LABEL, fontSize: 10, letterSpacing: "0.26em", color: MUTED }}>
                        {heroTime}
                      </p>
                    )}
                    {heroPlace && <p className="ev-label" style={{ ...LABEL, fontSize: 11, letterSpacing: "0.2em", lineHeight: 1.7, color: INK, marginTop: 6 }}>{heroPlace}</p>}
                  </div>
                )}
                <div style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 17, color: MUTED, marginTop: 10, ...heroIn(8) }}>
                  {editable("envelope-hero-note", t("envelope.toFollow", "Dinner and dancing to follow"))}
                </div>
              </div>

              {/* watercolour florals tucked into the lower corners of the card */}
              {[false, true].map((mirror) => (
                <img
                  key={String(mirror)}
                  src={bouquet}
                  alt=""
                  aria-hidden
                  draggable={false}
                  className="pointer-events-none absolute"
                  style={
                    {
                      width: "35%",
                      bottom: "-8%",
                      [mirror ? "right" : "left"]: "-15%",
                      ["--ev-to" as string]: `${mirror ? "scaleX(-1) " : ""}rotate(28deg)`,
                      ["--ev-from" as string]: `${mirror ? "scaleX(-1) " : ""}rotate(36deg) translateY(30px) scale(.92)`,
                      transform: "var(--ev-to)",
                      transformOrigin: "50% 90%",
                      opacity: reducedMotion ? 1 : 0,
                      animation:
                        reducedMotion
                          ? undefined
                          : revealed || opened
                            ? `ev-bloom 1.6s cubic-bezier(.2,.7,.2,1) ${mirror ? 0.55 : 0.35}s both, ev-sway 5s ease-in-out ${mirror ? 2.6 : 2.2}s infinite alternate`
                            : undefined,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>

            <div className="flex flex-col items-center" style={{ marginTop: 34, ...heroIn(9) }}>
              <span className="ev-label" style={{ ...LABEL, fontSize: 9, letterSpacing: "0.42em", color: MUTED }}>{t("envelope.scroll", "Scroll")}</span>
              <span className="block" style={{ width: 1, height: 34, marginTop: 10, background: GOLD, animation: reducedMotion ? undefined : "ev-cue 2.2s ease-in-out infinite" }} />
            </div>
          </div>

          {!opened && (
            <EnvelopeOpening
              opening={opening}
              onOpen={openInvitation}
              onReveal={reveal}
              kicker={t("envelope.noteFromHeart", "A note from the heart")}
              names={`${groomName} & ${brideName}`}
              dateText={dottedDate}
              onDone={finishOpening}
              tapLabel={t("envelope.tapToOpen", "Tap to open")}
              skipLabel={t("envelope.tapToSkip", "Tap to skip")}
              openLabel={t("envelope.openInvitation", "Open the invitation")}
              guestLabel={t("envelope.specially", "Specially for")}
              guestName={guestName}
              invitedLabel={t("envelope.youAreInvited", "You are invited")}
              saveDateLabel={t("envelope.saveTheDate", "Save the date")}
              heartDate={heartDate}
              initials={initials}
              photo={storyPhoto}
            />
          )}
        </section>

        {/* ==================== LETTER: on wine, with torn-paper edges ==================== */}
        <section style={{ background: WINE }}>
          <TornEdge paper={IVORY} band={WINE} seed={3} />
          <div
            className="text-center"
            style={{
              padding: "64px 26px 70px",
              backgroundImage: `radial-gradient(90% 60% at 50% 0%, rgba(255,255,255,.06), rgba(255,255,255,0) 70%), ${paperGrain(0.25)}`,
            }}
          >
            <Reveal>
              <DrawOnView className="flex justify-center" duration={1600} style={{ ["--dt-step" as string]: "90ms" }}>
                <EnvelopeMark />
              </DrawOnView>
              <div style={{ marginTop: 18 }}>
                <SectionTitle title={t("envelope.dearTitle", "Dear Family & Friends")} color={ON_WINE} />
              </div>
              <div style={{ fontFamily: FONT_SUBTITLE, fontSize: 19, lineHeight: 1.75, color: ON_WINE_MUTED, maxWidth: 440, margin: "20px auto 0" }}>
                {editable(
                  "envelope-letter",
                  t(
                    "envelope.letter",
                    "With hearts full of love, we would be honoured to have you by our side as we say “I do”. Your love and friendship have shaped who we are, and our day would not be complete without you.",
                  ),
                  { multiline: true },
                )}
              </div>
            </Reveal>
            <Reveal delay={150}>
              <div className="flex justify-center" style={{ margin: "34px 0 26px" }}>
                <Filigree color={GOLD_LIGHT} width={210} />
              </div>
              {(groomFamily.trim() || brideFamily.trim()) && (
                <>
                  <p className="ev-label" style={{ ...LABEL, color: GOLD_LIGHT }}>{t("envelope.together", "Together with their families")}</p>
                  <div style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 22, lineHeight: 1.5, color: ON_WINE, marginTop: 12 }}>
                    <EditableField
                      fieldId="groom-family"
                      text={formatFamily("groom_family", groomFamily)}
                      style={getFieldStyle("groom-family")}
                      onUpdate={onFieldUpdate}
                      isPreview={isPreview}
                      tag="p"
                      className="whitespace-pre-line"
                    />
                    {groomFamily.trim() && brideFamily.trim() ? (
                      <p aria-hidden style={{ fontSize: 20, lineHeight: 1.2, color: GOLD_LIGHT, margin: "2px 0" }}>
                        &amp;
                      </p>
                    ) : null}
                    <EditableField
                      fieldId="bride-family"
                      text={formatFamily("bride_family", brideFamily)}
                      style={getFieldStyle("bride-family")}
                      onUpdate={onFieldUpdate}
                      isPreview={isPreview}
                      tag="p"
                      className="whitespace-pre-line"
                    />
                  </div>
                </>
              )}
              <div style={{ fontFamily: FONT_SUBTITLE, fontSize: 17.5, lineHeight: 1.7, color: ON_WINE_MUTED, maxWidth: 420, margin: "16px auto 0" }}>
                {editable(
                  "envelope-invitation-body",
                  getLocalizedValue("main_description", wedding.main_description || t("family.defaultInvitation")),
                  { multiline: true },
                )}
              </div>
              <p style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 16, color: ON_WINE_MUTED, marginTop: 30 }}>{t("envelope.withLove", "With love,")}</p>
              <p style={{ fontFamily: FONT_TITLE, fontSize: "clamp(44px, 12vw, 58px)", lineHeight: 1.1, color: GOLD_LIGHT, marginTop: 2 }}>
                {groomName} <span style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: "0.4em" }}>&amp;</span> {brideName}
              </p>
            </Reveal>
          </div>
          <TornEdge paper={IVORY} band={WINE} flip seed={11} />
        </section>

        {/* ==================== COUNTDOWN: between gold filigree ==================== */}
        {validDate && (
          <section className="text-center" style={{ padding: "84px 18px 90px" }}>
            <Reveal>
              <div className="flex justify-center">
                <Filigree width={250} />
              </div>
              <div style={{ marginTop: 26 }}>
                <SectionTitle kicker={t("envelope.countdownKicker", "Until we say I do")} title={t("envelope.countdownTitle", "Counting the Days")} />
              </div>
              <div dir="ltr" className="flex items-start justify-center" style={{ marginTop: 30, gap: "clamp(6px, 2.6vw, 16px)" }}>
                {countdownUnits.map((u, i) => (
                  <div key={u.label} className="flex items-start">
                    {i > 0 && (
                      <span aria-hidden style={{ fontFamily: FONT_COUNTDOWN, fontSize: "clamp(30px, 8vw, 44px)", lineHeight: 1.1, color: GOLD, marginInlineEnd: "clamp(6px, 2.6vw, 16px)" }}>
                        :
                      </span>
                    )}
                    <div style={{ minWidth: "clamp(50px, 15vw, 74px)" }}>
                      <div style={{ fontFamily: FONT_COUNTDOWN, fontSize: "clamp(40px, 11vw, 58px)", lineHeight: 1, color: WINE, fontWeight: 400 }}>
                        {i === 3 ? <RollingNumber value={u.value} /> : u.value}
                      </div>
                      <div className="ev-label" style={{ ...LABEL, fontSize: 8.5, letterSpacing: "0.26em", color: MUTED, marginTop: 10 }}>{u.label}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex justify-center" style={{ marginTop: 30 }}>
                <Filigree width={250} />
              </div>
              {longDate && <p style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 18, color: MUTED, marginTop: 22 }}>{longDate}</p>}
              {calendarUrl && (
                <div style={{ marginTop: 22 }}>
                  <Pill href={calendarUrl}>
                    <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <rect x="3" y="5" width="18" height="16" rx="2" />
                      <path d="M3 10h18M8 3v4M16 3v4" />
                    </svg>
                    {t("envelope.addToCalendar", "Add to calendar")}
                  </Pill>
                </div>
              )}
            </Reveal>
          </section>
        )}

        {/* ==================== OUR STORY: an oval portrait in a pearl mount ==================== */}
        {storyPhoto && (
          <section style={{ background: LINEN }}>
            <LaceTrim lace={IVORY} band={LINEN} />
            <div className="text-center" style={{ padding: "70px 24px 80px", backgroundImage: paperGrain(0.12) }}>
              <Reveal>
                <SectionTitle kicker={t("envelope.storyKicker", "Two hearts, one journey")} title={t("envelope.storyTitle", "Our Story")} />
              </Reveal>
              <Reveal delay={120}>
                <div className="relative mx-auto" style={{ width: "min(64vw, 268px)", marginTop: 34 }}>
                  <img
                    src={bouquet}
                    alt=""
                    aria-hidden
                    draggable={false}
                    className="pointer-events-none absolute"
                    style={{ width: "62%", left: "-30%", bottom: "-16%", transform: "rotate(-16deg)", transformOrigin: "50% 90%" }}
                  />
                  <img
                    src={bouquet}
                    alt=""
                    aria-hidden
                    draggable={false}
                    className="pointer-events-none absolute"
                    style={{ width: "46%", right: "-24%", bottom: "-10%", transform: "scaleX(-1) rotate(-22deg)", transformOrigin: "50% 90%" }}
                  />
                  <div className="relative">
                    <OvalPhoto src={storyPhoto.src} position={storyPhoto.position} width="100%" height="min(83vw, 348px)" alt={`${groomName} & ${brideName}`} />
                  </div>
                </div>
              </Reveal>
              <Reveal delay={200}>
                <div style={{ fontFamily: FONT_SUBTITLE, fontSize: 18.5, lineHeight: 1.75, color: INK, maxWidth: 420, margin: "54px auto 0" }}>
                  {editable(
                    "envelope-story",
                    t(
                      "envelope.storyText",
                      "Two paths, one beautiful meeting. What began with a simple hello grew into laughter, adventures and a love we can't wait to celebrate with the people who mean the most to us.",
                    ),
                    { multiline: true },
                  )}
                </div>
                <div className="flex items-center justify-center" style={{ gap: 12, marginTop: 22 }}>
                  <span style={{ fontFamily: FONT_HEADING, fontSize: 40, lineHeight: 1, color: WINE }}>{t("envelope.betterTogether", "Better together")}</span>
                  <Heart size={16} color={WINE_SOFT} />
                </div>
              </Reveal>
            </div>
            <LaceTrim lace={IVORY} band={LINEN} flip />
          </section>
        )}

        {/* ==================== THE DETAILS: a hand-drawn timeline ==================== */}
        {dayEntries.length > 0 && (
          <section style={{ padding: "84px 16px 70px" }}>
            <Reveal>
              <SectionTitle kicker={t("envelope.detailsKicker", "The order of the day")} title={t("envelope.detailsTitle", "The Details")} />
              {longDate && <p className="text-center" style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 17, color: MUTED, marginTop: 8 }}>{longDate}</p>}
            </Reveal>
            <div className="relative mx-auto" style={{ maxWidth: 460, marginTop: 44 }}>
              <span
                aria-hidden
                className="absolute"
                style={{ left: "50%", top: 10, bottom: 46, width: 1, marginLeft: -0.5, background: `linear-gradient(180deg, ${GOLD} 0%, ${GOLD} 85%, rgba(184,151,106,0) 100%)` }}
              />
              <div className="flex flex-col" style={{ gap: 14 }}>
                {dayEntries.map((e, i) => (
                  <TimelineStop
                    key={e.key}
                    entry={e}
                    index={i}
                    last={i === dayEntries.length - 1}
                    rtl={isArabic}
                    note={
                      // only the note the couple wrote for this event in the form
                      getFieldValue(`envelope-day-${e.key}-note`, e.note).trim() ? (
                        <div style={{ fontFamily: FONT_BODY, fontSize: 14.5, lineHeight: 1.55, color: MUTED, marginTop: 5 }}>
                          {editable(`envelope-day-${e.key}-note`, e.note, { multiline: true })}
                        </div>
                      ) : null
                    }
                  />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ==================== THE VENUE: sketched cards with a map link ==================== */}
        {places.length > 0 && (
          <section style={{ padding: "20px 18px 92px" }}>
            <Reveal>
              <div className="flex justify-center" style={{ marginBottom: 40 }}>
                <Filigree width={210} />
              </div>
              <SectionTitle kicker={t("envelope.venueKicker", "Where to find us")} title={t("envelope.venueTitle", "The Venue")} />
            </Reveal>
            <div className="mx-auto flex flex-col" style={{ maxWidth: 420, gap: 26, marginTop: 34 }}>
              {places.map(({ key, loc, label, name, Sketch }, i) => (
                <Reveal key={key} delay={i * 120}>
                  <div
                    className="text-center"
                    style={{
                      background: `${paperGrain(0.14)}, ${PAPER}`,
                      border: `1px solid ${GOLD}`,
                      outline: `1px solid rgba(107,30,43,.28)`,
                      outlineOffset: -9,
                      borderRadius: 4,
                      padding: "34px 24px 32px",
                      boxShadow: "0 24px 40px -28px rgba(74,19,32,.45)",
                    }}
                  >
                    <DrawOnView className="flex justify-center" duration={2200} style={{ color: WINE_SOFT, ["--dt-step" as string]: "60ms" }}>
                      <Sketch />
                    </DrawOnView>
                    <p className="ev-label" style={{ ...LABEL, fontSize: 10, color: GOLD, marginTop: 16 }}>{label}</p>
                    <p style={{ fontFamily: FONT_SUBTITLE, fontSize: 27, lineHeight: 1.2, color: INK, marginTop: 6 }}>{name}</p>
                    {(loc.time || longDate) && (
                      <p className="ev-label" style={{ ...LABEL, fontSize: 9.5, letterSpacing: "0.2em", color: MUTED, marginTop: 10, lineHeight: 1.7 }}>
                        <span dir="ltr">{formatTimeTo12Hour(loc.time) || ""}</span>
                        {loc.time && longDate ? " · " : ""}
                        {longDate}
                      </p>
                    )}
                    <div style={{ marginTop: 22 }}>
                      <Pill href={mapsHref(loc)} solid>
                        <MapPin aria-hidden className="h-3.5 w-3.5" />
                        {t("envelope.viewOnMap", "View on map")}
                      </Pill>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {/* ==================== OUR MOMENTS ==================== */}
        {galleryImages.length > 0 && (
          <section style={{ background: LINEN }}>
            <LaceTrim lace={IVORY} band={LINEN} />
            <div style={{ padding: "70px 18px 84px", backgroundImage: paperGrain(0.12) }}>
              <Reveal>
                <SectionTitle kicker={t("envelope.momentsKicker", "Captured with love")} title={t("envelope.moments", "Our Moments")} />
              </Reveal>
              <div style={{ marginTop: 40 }}>
                <EnvelopeGallery
                  images={galleryImages}
                  labels={{
                    open: (n) => t("envelope.openPhoto", { n, defaultValue: `Open photo ${n}` }),
                    close: t("envelope.closePhoto", "Close"),
                    previous: t("envelope.previousPhoto", "Previous photo"),
                    next: t("envelope.nextPhoto", "Next photo"),
                  }}
                />
              </div>
            </div>
            <LaceTrim lace={IVORY} band={LINEN} flip />
          </section>
        )}

        {/* ==================== WEDDING GIFT ==================== */}
        {giftCards.length > 0 && (
          <section style={{ padding: "84px 20px 96px" }}>
            <Reveal>
              <div
                className="mx-auto text-center"
                style={{
                  maxWidth: 500,
                  background: `${paperGrain(0.14)}, ${PAPER}`,
                  border: `1px solid ${GOLD}`,
                  borderRadius: 16,
                  padding: "46px 22px 36px",
                  boxShadow: "0 26px 44px -30px rgba(74,19,32,.45)",
                }}
              >
                <DrawOnView className="flex justify-center" duration={1500} style={{ ["--dt-step" as string]: "70ms", marginBottom: 14 }}>
                  <GiftMark />
                </DrawOnView>
                <SectionTitle title={t("envelope.giftTitle", "Wedding Gift")} />
                {giftMessage ? (
                  // the couple's own sentence, set in the form
                  <p className="whitespace-pre-line" style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 21, lineHeight: 1.45, color: WINE, marginTop: 14, maxWidth: 420, marginInline: "auto" }}>
                    {giftMessage}
                  </p>
                ) : (
                  <>
                    <p style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 23, lineHeight: 1.35, color: WINE, marginTop: 14 }}>
                      {t("envelope.giftLead", "Your presence is our greatest gift.")}
                    </p>
                    <div style={{ marginTop: 10, fontSize: 16, lineHeight: 1.7, color: INK, maxWidth: 400, marginInline: "auto" }}>
                      {editable("envelope-gift-text", t("envelope.giftText", "Should you wish to give a gift, you can use the details below."), { multiline: true })}
                    </div>
                  </>
                )}
                <div style={{ marginTop: 26 }}>
                  <GiftList giftCards={giftCards} />
                </div>
              </div>
            </Reveal>
          </section>
        )}

        {/* ==================== RSVP: on wine ==================== */}
        {(wedding.rsvp_deadline || invitees.length > 0) && (
          <section style={{ background: WINE }}>
            <TornEdge paper={IVORY} band={WINE} seed={21} />
            <div style={{ padding: "60px 16px 66px", backgroundImage: paperGrain(0.25) }}>
              <Reveal>
                <div className="flex justify-center" style={{ marginBottom: 14 }}>
                  <Heart size={20} color={BLUSH} />
                </div>
                <SectionTitle kicker={t("envelope.rsvpKicker", "Kindly reply")} title={t("envelope.rsvpTitle", "Will You Join Us?")} color={ON_WINE} kickerColor={GOLD_LIGHT} />
              </Reveal>
              <div
                className="mx-auto"
                style={{
                  maxWidth: 720,
                  marginTop: 30,
                  background: IVORY,
                  borderRadius: 14,
                  overflow: "hidden",
                  border: `1px solid ${GOLD_LIGHT}`,
                  boxShadow: "0 30px 60px -30px rgba(0,0,0,.5)",
                }}
              >
                <RsvpSection
                  wedding={wedding}
                  isPreview={isPreview}
                  invitees={invitees}
                  rsvpResponses={rsvpResponses}
                  handleRsvpToggle={handleRsvpToggle}
                  handleRsvpSubmit={handleRsvpSubmit}
                  numberOfPersons={numberOfPersons}
                  isRsvpDeadlinePassed={isRsvpDeadlinePassed}
                  submittingRsvp={submittingRsvp}
                  bgClassName="bg-transparent"
                  cardBgClassName="bg-white"
                  accentColorClass="text-[#6b1e2b]"
                  buttonClassName="border-[#6b1e2b] bg-[#6b1e2b] hover:bg-[#4a1320] text-[#fbf7f1]"
                />
              </div>
            </div>
            <TornEdge paper={IVORY} band={WINE} flip seed={29} />
          </section>
        )}

        {/* ==================== CLOSING ==================== */}
        <section className="text-center" style={{ padding: "76px 24px 92px" }}>
          <Reveal>
            <img src={bouquet} alt="" aria-hidden draggable={false} className="mx-auto pointer-events-none" style={{ width: "min(46vw, 190px)", display: "block" }} />
          </Reveal>
          <Reveal delay={150}>
            <div style={{ marginTop: 18, fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 23, lineHeight: 1.45, color: INK }}>
              {editable("envelope-closing", t("envelope.closing", "We hope to see you there."), { multiline: true })}
            </div>
            <p style={{ marginTop: 24, fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 16, color: MUTED }}>{t("envelope.withLove", "With love,")}</p>
            <p style={{ fontFamily: FONT_TITLE, fontSize: "clamp(52px, 14.5vw, 74px)", lineHeight: 1.1, color: WINE, marginTop: 2 }}>
              {groomName} <span style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: "0.38em", color: GOLD }}>&amp;</span> {brideName}
            </p>
            {dottedDate && (
              <p dir="ltr" style={{ ...LABEL, fontSize: 11, letterSpacing: "0.32em", color: GOLD, marginTop: 8 }}>
                {dottedDate}
              </p>
            )}
          </Reveal>
        </section>

        <footer style={{ background: WINE_DEEP }}>
          <TornEdge paper={IVORY} band={WINE_DEEP} seed={37} />
          <div style={{ padding: "26px 20px 34px", textAlign: "center", color: ON_WINE_MUTED, ...LABEL, fontSize: 9 }}>Auréa Invites</div>
          <div style={{ background: "#fff" }}>
            <TemplatePreviewFooter />
          </div>
        </footer>
      </div>
    </div>
  );
};

export default EnvelopeTemplate;
