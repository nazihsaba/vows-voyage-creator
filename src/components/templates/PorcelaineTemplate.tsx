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
import florals from "@/assets/porcelaine/florals.webp";
import linen from "@/assets/porcelaine/linen.webp";
import { ChapelSketch, CurvedArrow, DinnerIcon, GiftMark, HeartIcon, MusicIcon, RingsIcon, ToastIcon, VillaSketch } from "./envelope/EnvelopeArt";
import { ArchCard, CardRules, Floret, GiltRule, PlatePhoto, Sprig } from "./porcelaine/PorcelaineArt";
import { PorcelaineGallery, type PorcelaineGalleryImage } from "./porcelaine/PorcelaineGallery";
import { PorcelaineOpening } from "./porcelaine/PorcelaineOpening";
import {
  CREAM,
  EVERGREEN,
  EVERGREEN_DEEP,
  GLOSS,
  GOLD,
  GOLD_DEEP,
  GOLD_LIGHT,
  INK,
  IVORY,
  MUTED,
  ON_DARK,
  ON_DARK_MUTED,
  PAPER,
  SAGE,
  SAGE_MIST,
  glazeGrain,
} from "./porcelaine/porcelaineTheme";

/**
 * Porcelaine — celadon porcelain with gilt rims: warm ivory paper, sage brushwork and
 * champagne gold. Opens on ivory linen in dappled sunlight with a toile gatefold tied by a
 * champagne silk bow and a name tag; untying it opens the doors onto the invitation card.
 * Then: the card, a letter on one deep evergreen band, the countdown on gilt-rimmed plates,
 * our story in a porcelain plate, the programme card, glazed-tile venue cards, moments in
 * arched frames, gifts, RSVP and a closing note. Everything comes from the couple's form; event
 * notes only show when the couple wrote one.
 */

interface PorcelaineWedding {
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

interface PorcelaineLocation {
  type: string;
  location_name?: string | null;
  location_link?: string | null;
  time?: string | null;
  note?: string | null;
  icon?: string;
  custom_title?: string | null;
  display_order?: number | null;
}

interface PorcelaineGift {
  id: string;
  card_name: string;
  card_number: string;
}

type FieldStyle = Record<string, unknown>;

interface PorcelaineTemplateProps {
  wedding: PorcelaineWedding;
  locations: PorcelaineLocation[];
  gallery?: PorcelaineGalleryImage[];
  giftCards?: PorcelaineGift[];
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
const LABEL_FONT = '"Jost", "Montserrat", sans-serif';

const LABEL: React.CSSProperties = {
  fontFamily: LABEL_FONT,
  fontSize: 10.5,
  fontWeight: 400,
  letterSpacing: "0.3em",
  textTransform: "uppercase",
};

const KEYFRAMES = `
.po-ar .po-label { font-size: 12.5px !important; letter-spacing: 0 !important; text-transform: none !important; line-height: 1.7 !important; }
.po-ar .po-label-sm { font-size: 11px !important; letter-spacing: 0 !important; text-transform: none !important; }
@keyframes po-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes po-rise { from { opacity: 0; transform: translateY(22px); } to { opacity: 1; transform: none; } }
@keyframes po-bloom { from { opacity: 0; transform: var(--po-from); } to { opacity: 1; transform: var(--po-to); } }
@keyframes po-sway { from { transform: var(--po-to) rotate(-1deg); } to { transform: var(--po-to) rotate(1.2deg); } }
@keyframes po-gleam { from { background-position: 150% 0; } to { background-position: -50% 0; } }
@keyframes po-drop { 0%, 100% { transform: scaleY(.3); transform-origin: top; opacity: .4; } 50% { transform: scaleY(1); transform-origin: top; opacity: 1; } }
`;

const pad = (n: number) => String(n).padStart(2, "0");

/** An editorial section title: a small spaced label, a light serif title and a gilt rule. */
const SectionTitle = ({
  kicker,
  title,
  color = EVERGREEN,
  kickerColor = SAGE,
  rule = GOLD,
}: {
  kicker?: string;
  title: string;
  color?: string;
  kickerColor?: string;
  rule?: string | null;
}) => (
  <div className="text-center">
    {kicker && <p className="po-label" style={{ ...LABEL, color: kickerColor }}>{kicker}</p>}
    <h2 style={{ fontFamily: FONT_HEADING, fontWeight: 300, fontSize: "clamp(36px, 10vw, 50px)", lineHeight: 1.12, letterSpacing: "0.01em", color, marginTop: kicker ? 10 : 0 }}>
      {title}
    </h2>
    {rule && (
      <div className="flex justify-center" style={{ marginTop: 14 }}>
        <GiltRule width={120} color={rule} />
      </div>
    )}
  </div>
);

/** A rounded link button (map, calendar). */
const Pill = ({ href, children, solid = false }: { href: string; children: React.ReactNode; solid?: boolean }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className="inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b39460] po-label"
    style={{
      ...LABEL,
      fontSize: 10,
      letterSpacing: "0.24em",
      gap: 9,
      padding: "13px 26px",
      borderRadius: 999,
      textDecoration: "none",
      border: `1px solid ${EVERGREEN}`,
      background: solid ? EVERGREEN : "transparent",
      color: solid ? ON_DARK : EVERGREEN,
      boxShadow: solid ? "0 12px 22px -12px rgba(36,51,41,.6)" : undefined,
    }}
  >
    {children}
  </a>
);

/** Gift details, each with a copy button. */
const GiftList = ({ giftCards }: { giftCards: PorcelaineGift[] }) => {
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
            {i > 0 && (
              <span style={{ margin: "20px 0" }}>
                <Floret size={12} />
              </span>
            )}
            <p className="po-label" style={{ ...LABEL, fontSize: 10, color: SAGE }}>{card.card_name}</p>
            <p
              dir="ltr"
              style={{ fontFamily: FONT_SUBTITLE, fontSize: "clamp(24px, 7vw, 30px)", lineHeight: 1.2, letterSpacing: "0.08em", color: INK, marginTop: 6, whiteSpace: "pre-line", overflowWrap: "anywhere" }}
            >
              {card.card_number}
            </p>
            <button
              type="button"
              onClick={() => copy(card.id, card.card_number)}
              aria-label={`${t("porcelaine.copy", "Copy")} ${card.card_name}`}
              className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b39460] po-label"
              style={{
                ...LABEL,
                fontSize: 9.5,
                letterSpacing: "0.22em",
                gap: 8,
                marginTop: 14,
                padding: "9px 18px",
                borderRadius: 999,
                border: `1px solid ${EVERGREEN}`,
                background: copied ? EVERGREEN : "transparent",
                color: copied ? ON_DARK : EVERGREEN,
                transition: "background .25s ease, color .25s ease",
                cursor: "pointer",
              }}
            >
              {copied ? <Check aria-hidden className="h-3.5 w-3.5" /> : <Copy aria-hidden className="h-3.5 w-3.5" />}
              <span aria-live="polite">{copied ? t("porcelaine.copied", "Copied") : t("porcelaine.copy", "Copy")}</span>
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

/** One stop on the programme: text on one side of the gilt line, the event's icon on the other, a floret on the line. */
const TimelineStop = ({ entry, index, last, rtl, note }: { entry: DayEntry; index: number; last: boolean; rtl: boolean; note: React.ReactNode }) => {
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
    <div style={{ textAlign: textFirst ? "end" : "start", paddingTop: 4, minWidth: 0, ...slide(textFirst) }}>
      {entry.time && (
        <p dir="ltr" style={{ fontFamily: FONT_SUBTITLE, fontSize: "clamp(24px, 6.6vw, 30px)", lineHeight: 1, color: EVERGREEN, textAlign: textFirst !== rtl ? "right" : "left" }}>
          {entry.time}
        </p>
      )}
      <p className="po-label" style={{ ...LABEL, fontSize: 10.5, letterSpacing: "0.2em", color: INK, marginTop: 8, lineHeight: 1.6 }}>{entry.title}</p>
      {entry.place && <p style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 16.5, color: MUTED, marginTop: 3, lineHeight: 1.35 }}>{entry.place}</p>}
      {note}
    </div>
  );
  const icon = (
    <div className="flex flex-col" style={{ alignItems: textFirst ? "flex-start" : "flex-end", ...slide(!textFirst) }}>
      <span
        className="flex items-center justify-center rounded-full"
        style={{ width: 58, height: 58, background: GLOSS, border: `1px solid ${GOLD}`, boxShadow: `0 0 0 3px ${PAPER}, 0 0 0 4px ${GOLD_LIGHT}, 0 10px 16px -10px rgba(60,52,36,.4)`, color: SAGE }}
      >
        {entry.icon ? <EventIcon icon={entry.icon} className="w-7 h-7" /> : <Drawn />}
      </span>
      {!last && (
        <span style={{ marginTop: 12, marginInline: 6 }}>
          <CurvedArrow color={GOLD} mirror={textFirst === rtl} />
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
          <Floret size={14} color={GOLD} center={IVORY} />
        </span>
      </span>
      {textFirst ? icon : text}
    </div>
  );
};

export const PorcelaineTemplate = ({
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
}: PorcelaineTemplateProps) => {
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
  const firstLetter = (s: string | null | undefined) => (s || "").trim().charAt(0).toUpperCase() || "A";
  const initials: [string, string] = [firstLetter(wedding.groom_name), firstLetter(wedding.bride_name)];

  const weddingDate = parseLocalDate(wedding.wedding_date);
  const validDate = !Number.isNaN(weddingDate.getTime());
  const dayNumber = validDate ? weddingDate.getDate() : "";
  const year = validDate ? weddingDate.getFullYear() : "";
  const weekday = validDate ? formatLocalizedDate(weddingDate, { weekday: "long" }, isArabic) : "";
  const monthName = validDate ? formatLocalizedDate(weddingDate, { month: "long" }, isArabic) : "";
  const longDate = validDate ? formatLocalizedDate(weddingDate, { weekday: "long", day: "numeric", month: "long", year: "numeric" }, isArabic) : "";
  const dottedDate = validDate ? `${pad(weddingDate.getDate())} · ${pad(weddingDate.getMonth() + 1)} · ${weddingDate.getFullYear()}` : "";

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
  // Who the tag is addressed to: the guests on this link, or a warm default.
  const guestNames = invitees.map((g) => g.name.trim()).filter(Boolean);
  const guestName =
    guestNames.length === 0
      ? t("porcelaine.dearestGuest", "Our dearest guest")
      : guestNames.length === 1
        ? guestNames[0]
        : guestNames.length === 2
          ? `${guestNames[0]} ${t("porcelaine.and", "and")} ${guestNames[1]}`
          : t("porcelaine.andFamily", { name: guestNames[0], defaultValue: "{{name}} & family" });
  const heroIn = (i: number, extra?: React.CSSProperties): React.CSSProperties =>
    reducedMotion
      ? { ...extra }
      : { opacity: 0, ...extra, animation: revealed || opened ? `po-rise 1.1s cubic-bezier(.2,.7,.2,1) ${(0.1 + i * 0.12).toFixed(2)}s both` : undefined };

  const rootRef = useRef<HTMLDivElement>(null);

  // No scrolling until the invitation has been opened. Locks the page and, inside a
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
  const orderOf = (loc?: PorcelaineLocation) => (typeof loc?.display_order === "number" ? loc.display_order : 999);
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
  ].filter(Boolean) as Array<{ key: string; loc: PorcelaineLocation; label: string; name: string; Sketch: () => JSX.Element }>;
  const mapsHref = (loc: PorcelaineLocation) =>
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

  const shown = reducedMotion || revealed || opened;

  return (
    <div
      ref={rootRef}
      className={`w-full min-h-screen overflow-x-clip${isArabic ? " po-ar" : ""}`}
      style={{ backgroundColor: IVORY, color: INK, fontFamily: FONT_BODY, ...buildTemplateFontStyle("porcelaine-blue", wedding.template_fonts) }}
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
        {/* ==================== HERO: the invitation card on linen ==================== */}
        <section
          className="relative overflow-hidden"
          style={{
            minHeight: "100svh",
            backgroundColor: IVORY,
            backgroundImage: `linear-gradient(180deg, rgba(251,248,242,.36) 0%, rgba(251,248,242,.66) 55%, ${IVORY} 97%), url(${linen})`,
            backgroundSize: "100% 100%, cover",
            backgroundPosition: "center, center top",
          }}
        >
          <div className="relative mx-auto flex flex-col items-center justify-center" style={{ minHeight: "100svh", padding: "56px 0 52px" }}>
            <div className="relative" style={{ width: "min(84vw, 400px)", ...heroIn(0) }}>
              <div
                className="relative flex flex-col items-center text-center"
                style={{
                  background: `${glazeGrain(0.08)}, ${PAPER}`,
                  borderRadius: 3,
                  boxShadow: "0 34px 54px -30px rgba(60,52,36,.45), 0 3px 10px rgba(60,52,36,.08)",
                  padding: "clamp(64px, 10vh, 84px) 28px clamp(60px, 9vh, 76px)",
                }}
              >
                <CardRules inset={10} gap={5} />
                {/* a single sweep of light over the gilt once the card arrives */}
                {!reducedMotion && shown && (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute"
                    style={{
                      inset: 0,
                      background: "linear-gradient(115deg, rgba(255,250,232,0) 38%, rgba(255,250,232,.55) 48%, rgba(255,250,232,0) 58%)",
                      backgroundSize: "260% 100%",
                      mixBlendMode: "screen",
                      animation: "po-gleam 2.4s ease-in-out 1.4s both",
                    }}
                  />
                )}
                <p className="po-label" style={{ ...LABEL, fontSize: 10, letterSpacing: "0.32em", lineHeight: 1.9, color: SAGE, maxWidth: 230, ...heroIn(1) }}>
                  {t("porcelaine.together", "Together with their families")}
                </p>
                <div style={{ fontFamily: FONT_TITLE, fontSize: "clamp(52px, 15vw, 76px)", lineHeight: 1.12, color: EVERGREEN, marginTop: 16, ...heroIn(2) }}>
                  {editable("groom-name", groomName, { tag: "span", className: "" })}
                </div>
                <div style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 21, color: GOLD_DEEP, margin: "0 0 2px", ...heroIn(3) }}>{t("porcelaine.and", "and")}</div>
                <div style={{ fontFamily: FONT_TITLE, fontSize: "clamp(52px, 15vw, 76px)", lineHeight: 1.12, color: EVERGREEN, ...heroIn(4) }}>
                  {editable("bride-name", brideName, { tag: "span", className: "" })}
                </div>
                <div style={{ marginTop: 12, ...heroIn(5) }}>
                  <Sprig width={170} color={GOLD} />
                </div>
                <p className="po-label" style={{ ...LABEL, fontSize: 9.5, letterSpacing: "0.26em", lineHeight: 1.9, color: INK, maxWidth: 250, marginTop: 12, ...heroIn(5) }}>
                  {t("porcelaine.inviteYou", "Invite you to celebrate their wedding")}
                </p>
                {validDate && (
                  <div style={{ marginTop: 20, ...heroIn(6) }}>
                    <div className="flex items-center justify-center" style={{ gap: 14 }}>
                      <span className="po-label" style={{ ...LABEL, fontSize: 10.5, letterSpacing: "0.2em", color: INK, minWidth: 76, textAlign: "end" }}>{weekday}</span>
                      <span
                        dir="ltr"
                        className="flex items-center justify-center"
                        style={{ width: 62, height: 62, borderRadius: "50%", border: `1.2px solid ${GOLD}`, boxShadow: `0 0 0 3px ${PAPER}, 0 0 0 4px ${GOLD_LIGHT}`, fontFamily: FONT_SUBTITLE, fontSize: 34, color: EVERGREEN }}
                      >
                        {dayNumber}
                      </span>
                      <span className="po-label" style={{ ...LABEL, fontSize: 10.5, letterSpacing: "0.2em", color: INK, minWidth: 76, textAlign: "start" }}>{monthName}</span>
                    </div>
                    <p dir="ltr" style={{ ...LABEL, fontSize: 11, letterSpacing: "0.5em", color: SAGE, marginTop: 10 }}>
                      {year}
                    </p>
                  </div>
                )}
                {(heroTime || heroPlace) && (
                  <div style={{ marginTop: 14, ...heroIn(7) }}>
                    {heroTime && (
                      <p dir="ltr" style={{ ...LABEL, fontSize: 10, letterSpacing: "0.24em", color: MUTED }}>
                        {heroTime}
                      </p>
                    )}
                    {heroPlace && <p className="po-label" style={{ ...LABEL, fontSize: 11, letterSpacing: "0.18em", lineHeight: 1.7, color: INK, marginTop: 6 }}>{heroPlace}</p>}
                  </div>
                )}
                <div style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 17, color: MUTED, marginTop: 10, ...heroIn(8) }}>
                  {editable("porcelaine-hero-note", t("porcelaine.toFollow", "Dinner and dancing to follow"))}
                </div>
              </div>

              {/* painted florals spilling over two corners of the card */}
              {[
                { key: "tl", from: "rotate(-42deg) translate(-16px, -14px) scale(.92)", to: "rotate(-34deg)", pos: { width: "54%", left: "-17%", top: "-15%" }, delay: 0.45 },
                { key: "br", from: "rotate(138deg) translate(-16px, -14px) scale(.92)", to: "rotate(146deg)", pos: { width: "46%", right: "-14%", bottom: "-12%" }, delay: 0.7 },
              ].map((f) => (
                <img
                  key={f.key}
                  src={florals}
                  alt=""
                  aria-hidden
                  draggable={false}
                  className="pointer-events-none absolute"
                  style={
                    {
                      ...f.pos,
                      ["--po-from" as string]: f.from,
                      ["--po-to" as string]: f.to,
                      transform: "var(--po-to)",
                      opacity: reducedMotion ? 1 : 0,
                      animation: reducedMotion
                        ? undefined
                        : shown
                          ? `po-bloom 1.5s cubic-bezier(.2,.7,.2,1) ${f.delay}s both, po-sway 6s ease-in-out ${f.delay + 1.6}s infinite alternate`
                          : undefined,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>

            <div className="flex flex-col items-center" style={{ marginTop: 34, ...heroIn(9) }}>
              <span className="po-label" style={{ ...LABEL, fontSize: 9, letterSpacing: "0.42em", color: MUTED }}>{t("porcelaine.scroll", "Scroll")}</span>
              <span className="block" style={{ width: 1, height: 34, marginTop: 10, background: GOLD, animation: reducedMotion ? undefined : "po-drop 2.2s ease-in-out infinite" }} />
            </div>
          </div>

          {!opened && (
            <PorcelaineOpening
              opening={opening}
              onOpen={openInvitation}
              onReveal={reveal}
              onDone={finishOpening}
              kicker={t("porcelaine.kicker", "With joy in our hearts")}
              names={`${groomName} & ${brideName}`}
              dateText={dottedDate}
              tapLabel={t("porcelaine.untie", "Tap to untie the ribbon")}
              skipLabel={t("porcelaine.tapToSkip", "Tap to skip")}
              openLabel={t("porcelaine.openInvitation", "Open the invitation")}
              guestLabel={t("porcelaine.forGuest", "For")}
              guestName={guestName}
              invitedLabel={t("porcelaine.youAreInvited", "You are invited")}
              groomName={groomName}
              brideName={brideName}
              andLabel={t("porcelaine.and", "and")}
              placeText={heroPlace}
              initials={initials}
            />
          )}
        </section>

        {/* ==================== LETTER: the one deep evergreen band, framed in gilt ==================== */}
        <section
          className="relative overflow-hidden text-center"
          style={{ background: `radial-gradient(120% 70% at 50% 0%, #3a4f41 0%, ${EVERGREEN} 55%, ${EVERGREEN_DEEP} 100%)`, padding: "84px 30px 88px" }}
        >
          <span aria-hidden className="pointer-events-none absolute" style={{ inset: 12, border: "1px solid rgba(179,148,96,.6)" }} />
          <span aria-hidden className="pointer-events-none absolute" style={{ inset: 16, border: "0.6px solid rgba(179,148,96,.35)" }} />
          <img
            src={florals}
            alt=""
            aria-hidden
            draggable={false}
            className="pointer-events-none absolute"
            style={{ width: "min(52vw, 260px)", right: "-15%", top: "-7%", opacity: 0.2, transform: "rotate(160deg)" }}
          />
          <img
            src={florals}
            alt=""
            aria-hidden
            draggable={false}
            className="pointer-events-none absolute"
            style={{ width: "min(44vw, 220px)", left: "-14%", bottom: "-6%", opacity: 0.14, transform: "rotate(-20deg)" }}
          />
          <div className="relative">
            <Reveal>
              <DrawOnView className="flex justify-center" duration={1500} style={{ ["--dt-step" as string]: "80ms" }}>
                <Sprig width={190} color={GOLD_LIGHT} />
              </DrawOnView>
              <div style={{ marginTop: 16 }}>
                <SectionTitle title={t("porcelaine.dearTitle", "Dear Family & Friends")} color={ON_DARK} rule={null} />
              </div>
              <div style={{ fontFamily: FONT_SUBTITLE, fontSize: 19, lineHeight: 1.75, color: ON_DARK_MUTED, maxWidth: 440, margin: "18px auto 0" }}>
                {editable(
                  "porcelaine-letter",
                  t(
                    "porcelaine.letter",
                    "With hearts full of love, we would be honoured to have you by our side as we say “I do”. Your love and friendship have shaped who we are, and our day would not be complete without you.",
                  ),
                  { multiline: true },
                )}
              </div>
            </Reveal>
            <Reveal delay={150}>
              <div className="flex justify-center" style={{ margin: "30px 0 24px" }}>
                <Floret size={16} color={GOLD_LIGHT} center={EVERGREEN} />
              </div>
              {(groomFamily.trim() || brideFamily.trim()) && (
                <>
                  <p className="po-label" style={{ ...LABEL, color: ON_DARK_MUTED }}>{t("porcelaine.together", "Together with their families")}</p>
                  <div style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 22, lineHeight: 1.5, color: ON_DARK, marginTop: 12 }}>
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
              <div style={{ fontFamily: FONT_SUBTITLE, fontSize: 17.5, lineHeight: 1.7, color: ON_DARK_MUTED, maxWidth: 420, margin: "16px auto 0" }}>
                {editable("porcelaine-invitation-body", getLocalizedValue("main_description", wedding.main_description || t("family.defaultInvitation")), { multiline: true })}
              </div>
              <p style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 16, color: ON_DARK_MUTED, marginTop: 28 }}>{t("porcelaine.withLove", "With love,")}</p>
              <p style={{ fontFamily: FONT_TITLE, fontSize: "clamp(40px, 11vw, 52px)", lineHeight: 1.2, color: ON_DARK, marginTop: 2 }}>
                {groomName} <span style={{ fontSize: "0.78em", color: GOLD_LIGHT }}>&amp;</span> {brideName}
              </p>
            </Reveal>
          </div>
        </section>

        {/* ==================== COUNTDOWN: four figures in a row, between gilt sprigs ==================== */}
        {validDate && (
          <section className="text-center" style={{ padding: "84px 18px 88px" }}>
            <Reveal>
              <div className="flex justify-center">
                <Sprig width={220} color={GOLD} />
              </div>
              <div style={{ marginTop: 24 }}>
                <SectionTitle kicker={t("porcelaine.countdownKicker", "Until we say I do")} title={t("porcelaine.countdownTitle", "Counting Down")} rule={null} />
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
                      <div style={{ fontFamily: FONT_COUNTDOWN, fontWeight: 300, fontSize: "clamp(40px, 11vw, 58px)", lineHeight: 1, color: EVERGREEN, fontVariantNumeric: "lining-nums tabular-nums" }}>
                        {i === 3 ? <RollingNumber value={u.value} /> : u.value}
                      </div>
                      <div className="po-label" style={{ ...LABEL, fontSize: 8.5, letterSpacing: "0.24em", color: SAGE, marginTop: 10 }}>{u.label}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex justify-center" style={{ marginTop: 30 }}>
                <Sprig width={220} color={GOLD} />
              </div>
              {longDate && <p style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 19, color: MUTED, marginTop: 22 }}>{longDate}</p>}
              {calendarUrl && (
                <div style={{ marginTop: 20 }}>
                  <Pill href={calendarUrl}>
                    <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <rect x="3" y="5" width="18" height="16" rx="2" />
                      <path d="M3 10h18M8 3v4M16 3v4" />
                    </svg>
                    {t("porcelaine.addToCalendar", "Add to calendar")}
                  </Pill>
                </div>
              )}
            </Reveal>
          </section>
        )}

        {/* ==================== OUR STORY: a portrait in a porcelain plate ==================== */}
        {storyPhoto && (
          <section style={{ background: `linear-gradient(180deg, ${IVORY} 0%, ${CREAM} 12%, ${CREAM} 88%, ${IVORY} 100%)` }}>
            <div className="text-center" style={{ padding: "84px 24px 92px" }}>
              <Reveal>
                <SectionTitle kicker={t("porcelaine.storyKicker", "Two hearts, one story")} title={t("porcelaine.storyTitle", "Our Story")} />
              </Reveal>
              <Reveal delay={120}>
                <div className="relative mx-auto" style={{ width: "min(74vw, 310px)", marginTop: 34 }}>
                  <img
                    src={florals}
                    alt=""
                    aria-hidden
                    draggable={false}
                    className="pointer-events-none absolute"
                    style={{ width: "50%", left: "-24%", bottom: "-6%", transform: "rotate(232deg)", zIndex: 1 }}
                  />
                  <img
                    src={florals}
                    alt=""
                    aria-hidden
                    draggable={false}
                    className="pointer-events-none absolute"
                    style={{ width: "40%", right: "-18%", top: "-2%", transform: "rotate(52deg)", zIndex: 1 }}
                  />
                  <PlatePhoto src={storyPhoto.src} position={storyPhoto.position} size="min(74vw, 310px)" alt={`${groomName} & ${brideName}`} />
                </div>
              </Reveal>
              <Reveal delay={200}>
                <div style={{ fontFamily: FONT_SUBTITLE, fontSize: 18.5, lineHeight: 1.75, color: INK, maxWidth: 420, margin: "48px auto 0" }}>
                  {editable(
                    "porcelaine-story",
                    t(
                      "porcelaine.storyText",
                      "Two paths, one beautiful meeting. What began with a simple hello grew into laughter, adventures and a love we can't wait to celebrate with the people who mean the most to us.",
                    ),
                    { multiline: true },
                  )}
                </div>
                <div className="flex items-center justify-center" style={{ gap: 10, marginTop: 20 }}>
                  <Floret size={13} />
                  <span style={{ fontFamily: FONT_TITLE, fontSize: 36, lineHeight: 1.2, color: GOLD_DEEP }}>{t("porcelaine.betterTogether", "Better together")}</span>
                  <Floret size={13} />
                </div>
              </Reveal>
            </div>
          </section>
        )}

        {/* ==================== THE PROGRAMME: stops either side of a gilt line ==================== */}
        {dayEntries.length > 0 && (
          <section style={{ padding: "84px 16px 70px" }}>
            <Reveal>
              <SectionTitle kicker={t("porcelaine.programmeKicker", "The order of the day")} title={t("porcelaine.programmeTitle", "The Programme")} />
              {longDate && <p className="text-center" style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 17, color: MUTED, marginTop: 10 }}>{longDate}</p>}
            </Reveal>
            <div className="relative mx-auto" style={{ maxWidth: 460, marginTop: 44 }}>
              <span
                aria-hidden
                className="absolute"
                style={{ left: "50%", top: 10, bottom: 46, width: 1, marginLeft: -0.5, background: `linear-gradient(180deg, ${GOLD} 0%, ${GOLD} 85%, rgba(179,148,96,0) 100%)` }}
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
                      getFieldValue(`porcelaine-day-${e.key}-note`, e.note).trim() ? (
                        <div style={{ fontFamily: FONT_BODY, fontSize: 15, lineHeight: 1.55, color: MUTED, marginTop: 5 }}>
                          {editable(`porcelaine-day-${e.key}-note`, e.note, { multiline: true })}
                        </div>
                      ) : null
                    }
                  />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ==================== THE VENUE: gilt arch cards ==================== */}
        {places.length > 0 && (
          <section style={{ padding: "20px 18px 76px" }}>
            <Reveal>
              <SectionTitle kicker={t("porcelaine.venueKicker", "Where to find us")} title={t("porcelaine.venueTitle", "The Venue")} />
            </Reveal>
            <div className="mx-auto flex flex-wrap justify-center" style={{ maxWidth: 760, gap: 36, marginTop: 40 }}>
              {places.map(({ key, loc, label, name, Sketch }, i) => (
                <Reveal key={key} delay={i * 120}>
                  <ArchCard style={{ width: "min(84vw, 330px)", padding: "34px 24px 34px" }}>
                    <div className="flex justify-center">
                      <Floret size={14} color={GOLD} center={PAPER} />
                    </div>
                    <DrawOnView
                      className="mx-auto flex justify-center [&>svg]:h-auto [&>svg]:w-full"
                      duration={1300}
                      style={{ width: "64%", marginTop: 26, color: SAGE, ["--dt-step" as string]: "35ms" }}
                    >
                      <Sketch />
                    </DrawOnView>
                    <div className="flex justify-center" style={{ marginTop: 22 }}>
                      <GiltRule width={110} />
                    </div>
                    <p className="po-label" style={{ ...LABEL, fontSize: 10, color: SAGE, marginTop: 18 }}>{label}</p>
                    <p style={{ fontFamily: FONT_HEADING, fontWeight: 400, fontSize: 28, lineHeight: 1.2, color: EVERGREEN, marginTop: 8 }}>{name}</p>
                    {(loc.time || longDate) && (
                      <p style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 16.5, color: MUTED, marginTop: 8, lineHeight: 1.5 }}>
                        <span dir="ltr">{formatTimeTo12Hour(loc.time) || ""}</span>
                        {loc.time && longDate ? " · " : ""}
                        {longDate}
                      </p>
                    )}
                    <div style={{ marginTop: 22 }}>
                      <Pill href={mapsHref(loc)} solid>
                        <MapPin aria-hidden className="h-3.5 w-3.5" />
                        {t("porcelaine.viewOnMap", "View on map")}
                      </Pill>
                    </div>
                  </ArchCard>
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {/* ==================== OUR MOMENTS ==================== */}
        {galleryImages.length > 0 && (
          <section style={{ background: `linear-gradient(180deg, ${IVORY} 0%, ${SAGE_MIST} 14%, ${SAGE_MIST} 86%, ${IVORY} 100%)` }}>
            <div style={{ padding: "64px 18px 92px" }}>
              <Reveal>
                <SectionTitle kicker={t("porcelaine.momentsKicker", "Captured with love")} title={t("porcelaine.moments", "Our Moments")} />
              </Reveal>
              <div style={{ marginTop: 38 }}>
                <PorcelaineGallery
                  images={galleryImages}
                  labels={{
                    open: (n) => t("porcelaine.openPhoto", { n, defaultValue: `Open photo ${n}` }),
                    close: t("porcelaine.closePhoto", "Close"),
                    previous: t("porcelaine.previousPhoto", "Previous photo"),
                    next: t("porcelaine.nextPhoto", "Next photo"),
                  }}
                />
              </div>
            </div>
          </section>
        )}

        {/* ==================== WEDDING GIFT ==================== */}
        {giftCards.length > 0 && (
          <section style={{ padding: "84px 20px 96px" }}>
            <Reveal>
              <div
                className="relative mx-auto text-center"
                style={{
                  maxWidth: 500,
                  background: `${glazeGrain(0.08)}, ${PAPER}`,
                  borderRadius: 3,
                  padding: "48px 24px 40px",
                  boxShadow: "0 26px 44px -30px rgba(60,52,36,.45), 0 2px 6px rgba(60,52,36,.07)",
                }}
              >
                <CardRules inset={9} gap={4} />
                <DrawOnView className="flex justify-center" duration={1500} style={{ ["--dt-step" as string]: "70ms", marginBottom: 12 }}>
                  <GiftMark color={GOLD} />
                </DrawOnView>
                <SectionTitle title={t("porcelaine.giftTitle", "Wedding Gift")} />
                {giftMessage ? (
                  // the couple's own sentence, set in the form
                  <p className="whitespace-pre-line" style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 21, lineHeight: 1.45, color: EVERGREEN, marginTop: 12, maxWidth: 420, marginInline: "auto" }}>
                    {giftMessage}
                  </p>
                ) : (
                  <>
                    <p style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 23, lineHeight: 1.35, color: EVERGREEN, marginTop: 12 }}>
                      {t("porcelaine.giftLead", "Your presence is our greatest gift.")}
                    </p>
                    <div style={{ marginTop: 10, fontSize: 16.5, lineHeight: 1.7, color: INK, maxWidth: 400, marginInline: "auto" }}>
                      {editable("porcelaine-gift-text", t("porcelaine.giftText", "Should you wish to give a gift, you can use the details below."), { multiline: true })}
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

        {/* ==================== RSVP: an ivory card in gilt on a pale celadon wash ==================== */}
        {(wedding.rsvp_deadline || invitees.length > 0) && (
          <section style={{ background: `linear-gradient(180deg, ${IVORY} 0%, ${SAGE_MIST} 16%, ${SAGE_MIST} 84%, ${IVORY} 100%)` }}>
            <div style={{ padding: "84px 16px 92px" }}>
              <Reveal>
                <div className="flex justify-center" style={{ marginBottom: 14 }}>
                  <Floret size={18} color={GOLD} center={PAPER} />
                </div>
                <SectionTitle kicker={t("porcelaine.rsvpKicker", "Kindly reply")} title={t("porcelaine.rsvpTitle", "Will You Join Us?")} />
              </Reveal>
              <div
                className="mx-auto"
                style={{
                  maxWidth: 720,
                  marginTop: 32,
                  background: PAPER,
                  borderRadius: 6,
                  overflow: "hidden",
                  border: `1px solid ${GOLD_LIGHT}`,
                  boxShadow: "0 30px 60px -34px rgba(60,52,36,.45), 0 2px 8px rgba(60,52,36,.06)",
                  // Scope the shared checkboxes (border-primary / bg-primary) to evergreen for this card only.
                  ["--primary" as string]: "140 16% 22%",
                  ["--primary-foreground" as string]: "40 50% 97%",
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
                  accentColorClass="text-[#2f4135]"
                  buttonClassName="border-[#2f4135] bg-[#2f4135] hover:bg-[#243329] text-[#fbf8f2]"
                />
              </div>
            </div>
          </section>
        )}

        {/* ==================== CLOSING ==================== */}
        <section className="text-center" style={{ padding: "76px 24px 92px" }}>
          <Reveal>
            <img src={florals} alt="" aria-hidden draggable={false} className="mx-auto pointer-events-none" style={{ width: "min(54vw, 230px)", display: "block", transform: "rotate(-8deg)" }} />
          </Reveal>
          <Reveal delay={150}>
            <div style={{ marginTop: 18, fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 23, lineHeight: 1.45, color: INK }}>
              {editable("porcelaine-closing", t("porcelaine.closing", "We can't wait to celebrate with you."), { multiline: true })}
            </div>
            <p style={{ marginTop: 24, fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 16, color: MUTED }}>{t("porcelaine.withLove", "With love,")}</p>
            <p style={{ fontFamily: FONT_TITLE, fontSize: "clamp(46px, 13vw, 64px)", lineHeight: 1.2, color: EVERGREEN, marginTop: 2 }}>
              {groomName} <span style={{ fontSize: "0.78em", color: GOLD_DEEP }}>&amp;</span> {brideName}
            </p>
            {dottedDate && (
              <p dir="ltr" style={{ ...LABEL, fontSize: 11, letterSpacing: "0.32em", color: SAGE, marginTop: 8 }}>
                {dottedDate}
              </p>
            )}
          </Reveal>
        </section>

        <footer style={{ background: EVERGREEN }}>
          <div className="flex justify-center" style={{ paddingTop: 30 }}>
            <GiltRule width={140} color={GOLD_LIGHT} />
          </div>
          <div style={{ padding: "16px 20px 32px", textAlign: "center", color: ON_DARK_MUTED, ...LABEL, fontSize: 9 }}>Auréa Invites</div>
          <div style={{ background: "#fff" }}>
            <TemplatePreviewFooter />
          </div>
        </footer>
      </div>
    </div>
  );
};

export default PorcelaineTemplate;
