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
import plaster from "@/assets/rideaux/plaster.webp";
import { ChapelSketch, CurvedArrow, DinnerIcon, GiftMark, HeartIcon, MusicIcon, RingsIcon, ToastIcon, VillaSketch } from "./envelope/EnvelopeArt";
import { Diamond, HairRule, SwagRule } from "./rideaux/RideauxArt";
import { RideauxGallery, type RideauxGalleryImage } from "./rideaux/RideauxGallery";
import { RideauxHero } from "./rideaux/RideauxHero";
import {
  COCOA,
  COCOA_DEEP,
  GOLD,
  GOLD_DEEP,
  GOLD_FOIL_DEEP,
  GOLD_LIGHT,
  INK,
  MUTED,
  ON_DARK,
  ON_DARK_MUTED,
  PAPER,
  TAUPE,
  WALL,
  WALL_DEEP,
} from "./rideaux/rideauxTheme";

/**
 * Rideaux — ivory silk drapes on a limewash wall in afternoon light. Opens on drawn drapes
 * carrying the guest's name; a tap draws them aside onto tassel tiebacks and the
 * invitation comes forward in an arched niche. Then: a letter on a cocoa velvet band hung
 * from a scalloped valance, the countdown as a plain row of figures, our story behind sheer voile that
 * parts as it scrolls into view, the programme, arched venue cards, a gallery wall of
 * gilt frames, gifts, RSVP and a closing note. Everything comes from the couple's form;
 * event notes only show when the couple wrote one.
 */

interface RideauxWedding {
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

interface RideauxLocation {
  type: string;
  location_name?: string | null;
  location_link?: string | null;
  time?: string | null;
  note?: string | null;
  icon?: string;
  custom_title?: string | null;
  display_order?: number | null;
}

interface RideauxGift {
  id: string;
  card_name: string;
  card_number: string;
}

type FieldStyle = Record<string, unknown>;

interface RideauxTemplateProps {
  wedding: RideauxWedding;
  locations: RideauxLocation[];
  gallery?: RideauxGalleryImage[];
  giftCards?: RideauxGift[];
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
const FONT_SCRIPT = "var(--font-template-monogram)";
const LABEL_FONT = '"Jost", "Montserrat", sans-serif';

const LABEL: React.CSSProperties = {
  fontFamily: LABEL_FONT,
  fontSize: 10.5,
  fontWeight: 400,
  letterSpacing: "0.3em",
  textTransform: "uppercase",
};

const KEYFRAMES = `
.ri-ar .ri-label { font-size: 12.5px !important; letter-spacing: 0 !important; text-transform: none !important; line-height: 1.7 !important; }
@keyframes ri-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes ri-rise { from { opacity: 0; transform: translateY(18px); filter: blur(3px); } to { opacity: 1; transform: none; filter: none; } }
@keyframes ri-drop { 0%, 100% { transform: scaleY(.3); transform-origin: top; opacity: .4; } 50% { transform: scaleY(1); transform-origin: top; opacity: 1; } }
`;

/** The plaster wall, shared by every light section. */
const WALL_BG: React.CSSProperties = { backgroundColor: WALL, backgroundImage: `url(${plaster})`, backgroundSize: "512px 512px" };

/** Cocoa velvet hanging in soft vertical folds. */
const VELVET = `repeating-linear-gradient(90deg, rgba(255,236,214,0) 0px, rgba(255,236,214,.045) 34px, rgba(0,0,0,.07) 70px, rgba(255,236,214,0) 104px), radial-gradient(120% 80% at 50% 0%, #54443a 0%, ${COCOA} 50%, ${COCOA_DEEP} 100%)`;

const pad = (n: number) => String(n).padStart(2, "0");

/** An editorial section title: a small spaced label, a light serif title and a gold hairline. */
const SectionTitle = ({ kicker, title, color = COCOA, kickerColor = TAUPE, rule = GOLD }: { kicker?: string; title: string; color?: string; kickerColor?: string; rule?: string | null }) => (
  <div className="text-center">
    {kicker && <p className="ri-label" style={{ ...LABEL, color: kickerColor }}>{kicker}</p>}
    <h2 style={{ fontFamily: FONT_HEADING, fontWeight: 300, fontStyle: "italic", fontSize: "clamp(38px, 10.5vw, 54px)", lineHeight: 1.1, color, marginTop: kicker ? 10 : 0 }}>{title}</h2>
    {rule && (
      <div className="flex justify-center" style={{ marginTop: 16 }}>
        <HairRule width={130} color={rule} />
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
    className="inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b2925f] ri-label"
    style={{
      ...LABEL,
      fontSize: 10,
      letterSpacing: "0.24em",
      gap: 9,
      padding: "13px 26px",
      borderRadius: 999,
      textDecoration: "none",
      border: `1px solid ${COCOA}`,
      background: solid ? COCOA : "transparent",
      color: solid ? ON_DARK : COCOA,
      boxShadow: solid ? "0 12px 22px -12px rgba(47,37,30,.6)" : undefined,
    }}
  >
    {children}
  </a>
);

/** An ivory card with a fine gilt rule inset, lying on the wall. */
const Card = ({ children, style, arched = false }: { children: React.ReactNode; style?: React.CSSProperties; arched?: boolean }) => (
  <div
    className="relative"
    style={{
      background: `linear-gradient(170deg, #fffdf9 0%, ${PAPER} 55%, #f7f0e4 100%)`,
      borderRadius: arched ? "999px 999px 4px 4px" : 4,
      boxShadow: "0 30px 48px -32px rgba(60,44,28,.5), 0 2px 8px rgba(60,44,28,.07)",
      ...style,
    }}
  >
    <span aria-hidden className="pointer-events-none absolute" style={{ inset: 9, borderRadius: arched ? "999px 999px 2px 2px" : 2, border: `1px solid rgba(178,146,95,.55)` }} />
    {children}
  </div>
);

/** Gift details, each with a copy button. */
const GiftList = ({ giftCards }: { giftCards: RideauxGift[] }) => {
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
                <Diamond size={7} />
              </span>
            )}
            <p className="ri-label" style={{ ...LABEL, fontSize: 10, color: TAUPE }}>{card.card_name}</p>
            <p dir="ltr" style={{ fontFamily: FONT_SUBTITLE, fontSize: "clamp(24px, 7vw, 30px)", lineHeight: 1.2, letterSpacing: "0.08em", color: INK, marginTop: 6, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>
              {card.card_number}
            </p>
            <button
              type="button"
              onClick={() => copy(card.id, card.card_number)}
              aria-label={`${t("rideaux.copy", "Copy")} ${card.card_name}`}
              className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b2925f] ri-label"
              style={{
                ...LABEL,
                fontSize: 9.5,
                letterSpacing: "0.22em",
                gap: 8,
                marginTop: 14,
                padding: "9px 18px",
                borderRadius: 999,
                border: `1px solid ${COCOA}`,
                background: copied ? COCOA : "transparent",
                color: copied ? ON_DARK : COCOA,
                transition: "background .25s ease, color .25s ease",
                cursor: "pointer",
              }}
            >
              {copied ? <Check aria-hidden className="h-3.5 w-3.5" /> : <Copy aria-hidden className="h-3.5 w-3.5" />}
              <span aria-live="polite">{copied ? t("rideaux.copied", "Copied") : t("rideaux.copy", "Copy")}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
};

/** The couple's photo in a tall arched window, veiled by sheer voile that parts as it comes into view. */
const VoiledPortrait = ({ src, position, alt }: { src: string; position: string; alt: string }) => {
  const reduced = prefersReducedMotion();
  const { ref, inView } = useInView<HTMLDivElement>({ rootMargin: "0px 0px -18% 0px", threshold: 0.25 });
  const parted = reduced || inView;
  const voile = (left: boolean): React.CSSProperties => ({
    position: "absolute",
    top: -6,
    bottom: -6,
    [left ? "left" : "right"]: -2,
    width: "54%",
    background:
      "repeating-linear-gradient(90deg, rgba(255,252,246,.62) 0px, rgba(255,252,246,.86) 7px, rgba(255,252,246,.58) 15px, rgba(240,232,220,.72) 22px, rgba(255,252,246,.62) 30px)",
    backdropFilter: "blur(3px)",
    WebkitBackdropFilter: "blur(3px)",
    boxShadow: left ? "6px 0 14px -6px rgba(60,44,28,.25)" : "-6px 0 14px -6px rgba(60,44,28,.25)",
    transformOrigin: left ? "0 50%" : "100% 50%",
    transform: parted ? `translateX(${left ? -78 : 78}%) scaleX(.42)` : "none",
    opacity: parted ? 0.9 : 1,
    transition: reduced ? "none" : "transform 2.2s cubic-bezier(.6,0,.25,1) .25s, opacity 2s ease .25s",
  });
  return (
    <div ref={ref} className="relative mx-auto" style={{ width: "min(70vw, 300px)" }}>
      {/* the window's gilt surround */}
      <div
        style={{
          padding: 9,
          borderRadius: "999px 999px 3px 3px",
          background: `linear-gradient(160deg, #fffdf8, ${PAPER} 50%, #efe6d6)`,
          boxShadow: `0 0 0 1px ${GOLD}, 0 0 0 4px #faf5ea, 0 0 0 4.6px rgba(178,146,95,.5), 0 34px 50px -30px rgba(60,44,28,.55)`,
        }}
      >
        <div className="relative overflow-hidden" style={{ aspectRatio: "3 / 4.4", borderRadius: "999px 999px 2px 2px", background: WALL_DEEP }}>
          <img src={src} alt={alt} loading="lazy" draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: position, display: "block" }} />
          <span aria-hidden className="pointer-events-none absolute inset-0" style={{ boxShadow: "inset 0 4px 12px rgba(40,30,20,.25)", borderRadius: "999px 999px 2px 2px" }} />
          <span aria-hidden style={voile(true)} />
          <span aria-hidden style={voile(false)} />
        </div>
      </div>
      {/* the sill */}
      <span aria-hidden className="absolute" style={{ left: -14, right: -14, bottom: -10, height: 10, borderRadius: 2, background: `linear-gradient(180deg, #faf5ec, ${WALL} 60%, #d9cdb9)`, boxShadow: "0 10px 14px -8px rgba(60,44,28,.45)" }} />
    </div>
  );
};

/** The scalloped valance edge the velvet band hangs from. */
const Valance = ({ flip = false }: { flip?: boolean }) => (
  <svg aria-hidden viewBox="0 0 400 26" preserveAspectRatio="none" className="pointer-events-none absolute left-0 w-full" style={{ height: 26, [flip ? "bottom" : "top"]: -25, transform: flip ? "scaleY(-1)" : undefined }}>
    <defs>
      <linearGradient id="ri-valance" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#4c3d33" />
        <stop offset="1" stopColor="#54443a" />
      </linearGradient>
    </defs>
    <path
      d={`M0 26 V 8 ${Array.from({ length: 8 }, (_, i) => `Q ${i * 50 + 25} -6 ${(i + 1) * 50} 8`).join(" ")} V 26 Z`}
      fill="url(#ri-valance)"
    />
    <path d={`M0 8 ${Array.from({ length: 8 }, (_, i) => `Q ${i * 50 + 25} -6 ${(i + 1) * 50} 8`).join(" ")}`} fill="none" stroke="rgba(226,209,172,.55)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
  </svg>
);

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

/** One stop on the programme: text on one side of the gilt line, the event's icon on the other, a gold diamond on the line. */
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
        <p dir="ltr" style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: "clamp(24px, 6.6vw, 30px)", lineHeight: 1, color: COCOA, textAlign: textFirst !== rtl ? "right" : "left" }}>
          {entry.time}
        </p>
      )}
      <p className="ri-label" style={{ ...LABEL, fontSize: 10.5, letterSpacing: "0.2em", color: INK, marginTop: 8, lineHeight: 1.6 }}>{entry.title}</p>
      {entry.place && <p style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 16.5, color: MUTED, marginTop: 3, lineHeight: 1.35 }}>{entry.place}</p>}
      {note}
    </div>
  );
  const icon = (
    <div className="flex flex-col" style={{ alignItems: textFirst ? "flex-start" : "flex-end", ...slide(!textFirst) }}>
      <span
        className="flex items-center justify-center rounded-full"
        style={{
          width: 58,
          height: 58,
          background: `radial-gradient(circle at 36% 30%, #fffdf8, ${PAPER} 50%, #efe6d6)`,
          border: `1px solid ${GOLD}`,
          boxShadow: `0 0 0 3px ${PAPER}, 0 0 0 4px ${GOLD_LIGHT}, 0 10px 16px -10px rgba(60,44,28,.45)`,
          color: TAUPE,
        }}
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
          className="flex items-center justify-center"
          style={{ width: 26, height: 26, transform: lit ? "scale(1)" : "scale(.4)", opacity: lit ? 1 : 0.3, transition: "transform .6s cubic-bezier(.3,1.6,.5,1), opacity .6s ease" }}
        >
          <span style={{ width: 9, height: 9, transform: "rotate(45deg)", background: GOLD_FOIL_DEEP, boxShadow: `0 0 0 3px ${WALL}` }} />
        </span>
      </span>
      {textFirst ? icon : text}
    </div>
  );
};

export const RideauxTemplate = ({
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
}: RideauxTemplateProps) => {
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
  const weekday = validDate ? formatLocalizedDate(weddingDate, { weekday: "long" }, isArabic) : "";
  const dayMonthYear = validDate ? formatLocalizedDate(weddingDate, { day: "numeric", month: "long", year: "numeric" }, isArabic) : "";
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
  // Who the drapes are addressed to: the guests on this link, or a warm default.
  const guestNames = invitees.map((g) => g.name.trim()).filter(Boolean);
  const guestName =
    guestNames.length === 0
      ? t("rideaux.dearestGuest", "Our dearest guest")
      : guestNames.length === 1
        ? guestNames[0]
        : guestNames.length === 2
          ? `${guestNames[0]} ${t("rideaux.and", "and")} ${guestNames[1]}`
          : t("rideaux.andFamily", { name: guestNames[0], defaultValue: "{{name}} & family" });
  const heroIn = (i: number, extra?: React.CSSProperties): React.CSSProperties =>
    reducedMotion
      ? { ...extra }
      : { opacity: 0, ...extra, animation: revealed || opened ? `ri-rise 1.2s cubic-bezier(.2,.7,.2,1) ${(0.15 + i * 0.13).toFixed(2)}s both` : undefined };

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
  const orderOf = (loc?: RideauxLocation) => (typeof loc?.display_order === "number" ? loc.display_order : 999);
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
  ].filter(Boolean) as Array<{ key: string; loc: RideauxLocation; label: string; name: string; Sketch: () => JSX.Element }>;
  const mapsHref = (loc: RideauxLocation) => loc?.location_link || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc?.location_name || "")}`;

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

  const nameStyle: React.CSSProperties = { fontFamily: FONT_TITLE, fontWeight: 300, fontStyle: "italic", fontSize: "clamp(44px, 12.5vw, 66px)", lineHeight: 1.02, color: COCOA };

  return (
    <div
      ref={rootRef}
      className={`w-full min-h-screen overflow-x-clip${isArabic ? " ri-ar" : ""}`}
      style={{ ...WALL_BG, color: INK, fontFamily: FONT_BODY, ...buildTemplateFontStyle("rideaux-silk", wedding.template_fonts) }}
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
        {/* ==================== HERO: drapes, the wall in daylight, and the invitation in a niche ==================== */}
        <section>
          <RideauxHero
            opening={opening}
            opened={opened}
            reduced={reducedMotion}
            onOpen={openInvitation}
            onReveal={reveal}
            onDone={finishOpening}
            initials={initials}
            guestName={guestName}
            labels={{
              dear: t("rideaux.dear", "Dear"),
              invited: t("rideaux.warmlyInvited", "You are warmly invited"),
              tap: t("rideaux.tapToOpen", "Tap to open the curtains"),
              skip: t("rideaux.tapToSkip", "Tap to skip"),
              open: t("rideaux.openInvitation", "Open the invitation"),
            }}
            footer={
              <div className="flex flex-col items-center">
                <span className="ri-label" style={{ ...LABEL, fontSize: 9, letterSpacing: "0.42em", color: TAUPE }}>{t("rideaux.scroll", "Scroll")}</span>
                <span className="block" style={{ width: 1, height: 30, marginTop: 9, background: GOLD, animation: reducedMotion ? undefined : "ri-drop 2.2s ease-in-out infinite" }} />
              </div>
            }
          >
            <p className="ri-label" style={{ ...LABEL, fontSize: 9.5, letterSpacing: "0.32em", lineHeight: 1.9, color: TAUPE, maxWidth: 220, ...heroIn(0) }}>{t("rideaux.together", "Together with their families")}</p>
            <div style={{ ...nameStyle, marginTop: "clamp(8px, 2svh, 16px)", ...heroIn(1) }}>{editable("groom-name", groomName, { tag: "span", className: "" })}</div>
            <div
              dir="ltr"
              style={{
                display: "inline-block",
                padding: "0 0.25em",
                fontFamily: FONT_SCRIPT,
                fontSize: "clamp(40px, 11vw, 52px)",
                lineHeight: 1.05,
                color: "transparent",
                backgroundImage: GOLD_FOIL_DEEP,
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                ...heroIn(2),
              }}
            >
              &amp;
            </div>
            <div style={{ ...nameStyle, ...heroIn(3) }}>{editable("bride-name", brideName, { tag: "span", className: "" })}</div>
            <div style={{ marginTop: "clamp(10px, 2.2svh, 18px)", ...heroIn(4) }}>
              <HairRule width={120} />
            </div>
            <p className="ri-label" style={{ ...LABEL, fontSize: 9, letterSpacing: "0.26em", lineHeight: 1.9, color: INK, maxWidth: 230, marginTop: 10, ...heroIn(4) }}>
              {t("rideaux.inviteYou", "Invite you to celebrate their wedding")}
            </p>
            {validDate && (
              <div style={{ marginTop: "clamp(10px, 2.2svh, 18px)", ...heroIn(5) }}>
                <p className="ri-label" style={{ ...LABEL, fontSize: 9.5, letterSpacing: "0.34em", color: TAUPE }}>{weekday}</p>
                <p style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: "clamp(21px, 5.8vw, 26px)", lineHeight: 1.25, color: COCOA, marginTop: 4 }}>{dayMonthYear}</p>
              </div>
            )}
            {(heroTime || heroPlace) && (
              <div style={{ marginTop: 8, ...heroIn(6) }}>
                {heroTime && (
                  <p dir="ltr" style={{ ...LABEL, fontSize: 9.5, letterSpacing: "0.24em", color: MUTED }}>
                    {heroTime}
                  </p>
                )}
                {heroPlace && <p className="ri-label" style={{ ...LABEL, fontSize: 10, letterSpacing: "0.18em", lineHeight: 1.7, color: INK, marginTop: 4 }}>{heroPlace}</p>}
              </div>
            )}
            <div style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 16, color: MUTED, marginTop: 8, ...heroIn(7) }}>
              {editable("rideaux-hero-note", t("rideaux.toFollow", "Dinner and dancing to follow"))}
            </div>
          </RideauxHero>
        </section>

        {/* ==================== LETTER: cocoa velvet hung from a scalloped valance ==================== */}
        <section className="relative text-center" style={{ background: VELVET, padding: "88px 30px 92px", marginTop: 26 }}>
          <Valance />
          <span aria-hidden className="pointer-events-none absolute" style={{ left: 14, right: 14, top: 14, bottom: 14, border: "1px solid rgba(178,146,95,.45)" }} />
          <div className="relative">
            <Reveal>
              <DrawOnView className="flex justify-center" duration={1500} style={{ ["--dt-step" as string]: "80ms" }}>
                <SwagRule width={170} color={GOLD_LIGHT} />
              </DrawOnView>
              <div style={{ marginTop: 16 }}>
                <SectionTitle title={t("rideaux.dearTitle", "Dear Family & Friends")} color={ON_DARK} rule={null} />
              </div>
              <div style={{ fontFamily: FONT_SUBTITLE, fontSize: 19, lineHeight: 1.75, color: ON_DARK_MUTED, maxWidth: 440, margin: "18px auto 0" }}>
                {editable(
                  "rideaux-letter",
                  t(
                    "rideaux.letter",
                    "With hearts full of love, we would be honoured to have you by our side as we say “I do”. Your love and friendship have shaped who we are, and our day would not be complete without you.",
                  ),
                  { multiline: true },
                )}
              </div>
            </Reveal>
            <Reveal delay={150}>
              <div className="flex justify-center" style={{ margin: "30px 0 24px" }}>
                <HairRule width={110} color={GOLD_LIGHT} />
              </div>
              {(groomFamily.trim() || brideFamily.trim()) && (
                <>
                  <p className="ri-label" style={{ ...LABEL, color: ON_DARK_MUTED }}>{t("rideaux.together", "Together with their families")}</p>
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
                {editable("rideaux-invitation-body", getLocalizedValue("main_description", wedding.main_description || t("family.defaultInvitation")), { multiline: true })}
              </div>
              <p style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 16, color: ON_DARK_MUTED, marginTop: 28 }}>{t("rideaux.withLove", "With love,")}</p>
              <p style={{ fontFamily: FONT_TITLE, fontWeight: 300, fontStyle: "italic", fontSize: "clamp(36px, 10vw, 48px)", lineHeight: 1.2, color: ON_DARK, marginTop: 2 }}>
                {groomName} <span style={{ fontFamily: FONT_SCRIPT, fontStyle: "normal", fontSize: "0.8em", color: GOLD_LIGHT }}>&amp;</span> {brideName}
              </p>
            </Reveal>
          </div>
        </section>

        {/* ==================== COUNTDOWN: four figures in a row, under a gold festoon ==================== */}
        {validDate && (
          <section className="text-center" style={{ padding: "88px 18px 88px" }}>
            <Reveal>
              <div className="flex justify-center">
                <SwagRule width={170} />
              </div>
              <div style={{ marginTop: 20 }}>
                <SectionTitle kicker={t("rideaux.countdownKicker", "Until we say I do")} title={t("rideaux.countdownTitle", "Counting Down")} rule={null} />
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
                      <div style={{ fontFamily: FONT_COUNTDOWN, fontWeight: 300, fontSize: "clamp(40px, 11vw, 58px)", lineHeight: 1, color: COCOA, fontVariantNumeric: "lining-nums tabular-nums" }}>
                        {i === 3 ? <RollingNumber value={u.value} /> : u.value}
                      </div>
                      <div className="ri-label" style={{ ...LABEL, fontSize: 8.5, letterSpacing: "0.24em", color: TAUPE, marginTop: 10 }}>{u.label}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex justify-center" style={{ marginTop: 30 }}>
                <HairRule width={220} color={GOLD} />
              </div>
              {longDate && <p style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 19, color: MUTED, marginTop: 22 }}>{longDate}</p>}
              {calendarUrl && (
                <div style={{ marginTop: 20 }}>
                  <Pill href={calendarUrl}>
                    <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <rect x="3" y="5" width="18" height="16" rx="2" />
                      <path d="M3 10h18M8 3v4M16 3v4" />
                    </svg>
                    {t("rideaux.addToCalendar", "Add to calendar")}
                  </Pill>
                </div>
              )}
            </Reveal>
          </section>
        )}

        {/* ==================== OUR STORY: a portrait behind sheer voile ==================== */}
        {storyPhoto && (
          <section style={{ background: `linear-gradient(180deg, rgba(229,220,205,0) 0%, rgba(229,220,205,.55) 14%, rgba(229,220,205,.55) 86%, rgba(229,220,205,0) 100%)` }}>
            <div className="text-center" style={{ padding: "80px 24px 92px" }}>
              <Reveal>
                <SectionTitle kicker={t("rideaux.storyKicker", "Two hearts, one story")} title={t("rideaux.storyTitle", "Our Story")} />
              </Reveal>
              <div style={{ marginTop: 40 }}>
                <VoiledPortrait src={storyPhoto.src} position={storyPhoto.position} alt={`${groomName} & ${brideName}`} />
              </div>
              <Reveal delay={200}>
                <div style={{ fontFamily: FONT_SUBTITLE, fontSize: 18.5, lineHeight: 1.75, color: INK, maxWidth: 420, margin: "50px auto 0" }}>
                  {editable(
                    "rideaux-story",
                    t(
                      "rideaux.storyText",
                      "Two paths, one beautiful meeting. What began with a simple hello grew into laughter, adventures and a love we can't wait to celebrate with the people who mean the most to us.",
                    ),
                    { multiline: true },
                  )}
                </div>
                <div className="flex items-center justify-center" style={{ gap: 12, marginTop: 18 }}>
                  <Diamond size={6} />
                  <span style={{ fontFamily: FONT_SCRIPT, fontSize: 38, lineHeight: 1.3, color: GOLD_DEEP }}>{t("rideaux.betterTogether", "Better together")}</span>
                  <Diamond size={6} />
                </div>
              </Reveal>
            </div>
          </section>
        )}

        {/* ==================== THE PROGRAMME: stops either side of a gilt line ==================== */}
        {dayEntries.length > 0 && (
          <section style={{ padding: "84px 16px 70px" }}>
            <Reveal>
              <SectionTitle kicker={t("rideaux.programmeKicker", "The order of the day")} title={t("rideaux.programmeTitle", "The Programme")} />
              {longDate && <p className="text-center" style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 17, color: MUTED, marginTop: 10 }}>{longDate}</p>}
            </Reveal>
            <div className="relative mx-auto" style={{ maxWidth: 460, marginTop: 44 }}>
              <span
                aria-hidden
                className="absolute"
                style={{ left: "50%", top: 23, bottom: 46, width: 1, marginLeft: -0.5, background: `linear-gradient(180deg, ${GOLD} 0%, ${GOLD} 85%, rgba(178,146,95,0) 100%)` }}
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
                      getFieldValue(`rideaux-day-${e.key}-note`, e.note).trim() ? (
                        <div style={{ fontFamily: FONT_BODY, fontSize: 15, lineHeight: 1.55, color: MUTED, marginTop: 5 }}>
                          {editable(`rideaux-day-${e.key}-note`, e.note, { multiline: true })}
                        </div>
                      ) : null
                    }
                  />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ==================== THE VENUE: arched cards ==================== */}
        {places.length > 0 && (
          <section style={{ padding: "30px 18px 76px" }}>
            <Reveal>
              <SectionTitle kicker={t("rideaux.venueKicker", "Where to find us")} title={t("rideaux.venueTitle", "The Venue")} />
            </Reveal>
            <div className="mx-auto flex flex-wrap justify-center" style={{ maxWidth: 760, gap: 36, marginTop: 40 }}>
              {places.map(({ key, loc, label, name, Sketch }, i) => (
                <Reveal key={key} delay={i * 120}>
                  <Card arched style={{ width: "min(84vw, 330px)", padding: "76px 24px 36px", textAlign: "center" }}>
                    <DrawOnView className="mx-auto flex justify-center [&>svg]:h-auto [&>svg]:w-full" duration={1300} style={{ width: "62%", color: TAUPE, ["--dt-step" as string]: "35ms" }}>
                      <Sketch />
                    </DrawOnView>
                    <div className="flex justify-center" style={{ marginTop: 22 }}>
                      <HairRule width={110} />
                    </div>
                    <p className="ri-label" style={{ ...LABEL, fontSize: 10, color: TAUPE, marginTop: 18 }}>{label}</p>
                    <p style={{ fontFamily: FONT_HEADING, fontWeight: 400, fontStyle: "italic", fontSize: 28, lineHeight: 1.2, color: COCOA, marginTop: 8 }}>{name}</p>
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
                        {t("rideaux.viewOnMap", "View on map")}
                      </Pill>
                    </div>
                  </Card>
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {/* ==================== OUR MOMENTS: a gallery wall ==================== */}
        {galleryImages.length > 0 && (
          <section style={{ background: `linear-gradient(180deg, rgba(229,220,205,0) 0%, rgba(229,220,205,.55) 12%, rgba(229,220,205,.55) 88%, rgba(229,220,205,0) 100%)` }}>
            <div style={{ padding: "70px 18px 96px" }}>
              <Reveal>
                <SectionTitle kicker={t("rideaux.momentsKicker", "Captured with love")} title={t("rideaux.moments", "Our Moments")} />
              </Reveal>
              <div style={{ marginTop: 40 }}>
                <RideauxGallery
                  images={galleryImages}
                  labels={{
                    open: (n) => t("rideaux.openPhoto", { n, defaultValue: `Open photo ${n}` }),
                    close: t("rideaux.closePhoto", "Close"),
                    previous: t("rideaux.previousPhoto", "Previous photo"),
                    next: t("rideaux.nextPhoto", "Next photo"),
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
              <Card style={{ maxWidth: 500, margin: "0 auto", padding: "48px 24px 40px", textAlign: "center" }}>
                <DrawOnView className="flex justify-center" duration={1500} style={{ ["--dt-step" as string]: "70ms", marginBottom: 12, color: GOLD }}>
                  <GiftMark color={GOLD} />
                </DrawOnView>
                <SectionTitle title={t("rideaux.giftTitle", "Wedding Gift")} />
                {giftMessage ? (
                  // the couple's own sentence, set in the form
                  <p className="whitespace-pre-line" style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 21, lineHeight: 1.45, color: COCOA, marginTop: 12, maxWidth: 420, marginInline: "auto" }}>
                    {giftMessage}
                  </p>
                ) : (
                  <>
                    <p style={{ fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 23, lineHeight: 1.35, color: COCOA, marginTop: 12 }}>{t("rideaux.giftLead", "Your presence is our greatest gift.")}</p>
                    <div style={{ marginTop: 10, fontSize: 16.5, lineHeight: 1.7, color: INK, maxWidth: 400, marginInline: "auto" }}>
                      {editable("rideaux-gift-text", t("rideaux.giftText", "Should you wish to give a gift, you can use the details below."), { multiline: true })}
                    </div>
                  </>
                )}
                <div style={{ marginTop: 26 }}>
                  <GiftList giftCards={giftCards} />
                </div>
              </Card>
            </Reveal>
          </section>
        )}

        {/* ==================== RSVP ==================== */}
        {(wedding.rsvp_deadline || invitees.length > 0) && (
          <section style={{ background: `linear-gradient(180deg, rgba(229,220,205,0) 0%, rgba(229,220,205,.6) 16%, rgba(229,220,205,.6) 84%, rgba(229,220,205,0) 100%)` }}>
            <div style={{ padding: "84px 16px 92px" }}>
              <Reveal>
                <div className="flex justify-center" style={{ marginBottom: 14 }}>
                  <SwagRule width={120} />
                </div>
                <SectionTitle kicker={t("rideaux.rsvpKicker", "Kindly reply")} title={t("rideaux.rsvpTitle", "Will You Join Us?")} />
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
                  boxShadow: "0 30px 60px -34px rgba(60,44,28,.5), 0 2px 8px rgba(60,44,28,.06)",
                  // Scope the shared checkboxes (border-primary / bg-primary) to cocoa for this card only.
                  ["--primary" as string]: "25 22% 20%",
                  ["--primary-foreground" as string]: "37 56% 93%",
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
                  accentColorClass="text-[#3e3128]"
                  buttonClassName="border-[#3e3128] bg-[#3e3128] hover:bg-[#2f251e] text-[#f6efe4]"
                />
              </div>
            </div>
          </section>
        )}

        {/* ==================== CLOSING ==================== */}
        <section className="text-center" style={{ padding: "76px 24px 92px" }}>
          <Reveal>
            <DrawOnView className="flex justify-center" duration={1600} style={{ ["--dt-step" as string]: "80ms" }}>
              <SwagRule width={200} />
            </DrawOnView>
          </Reveal>
          <Reveal delay={150}>
            <div style={{ marginTop: 22, fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 23, lineHeight: 1.45, color: INK }}>
              {editable("rideaux-closing", t("rideaux.closing", "We can't wait to celebrate with you."), { multiline: true })}
            </div>
            <p style={{ marginTop: 24, fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 16, color: MUTED }}>{t("rideaux.withLove", "With love,")}</p>
            <p style={{ fontFamily: FONT_TITLE, fontWeight: 300, fontStyle: "italic", fontSize: "clamp(42px, 12vw, 60px)", lineHeight: 1.2, color: COCOA, marginTop: 2 }}>
              {groomName} <span style={{ fontFamily: FONT_SCRIPT, fontStyle: "normal", fontSize: "0.8em", color: GOLD_DEEP }}>&amp;</span> {brideName}
            </p>
            {dottedDate && (
              <p dir="ltr" style={{ ...LABEL, fontSize: 11, letterSpacing: "0.32em", color: TAUPE, marginTop: 8 }}>
                {dottedDate}
              </p>
            )}
          </Reveal>
        </section>

        <footer style={{ background: VELVET }}>
          <div className="flex justify-center" style={{ paddingTop: 30 }}>
            <HairRule width={140} color={GOLD_LIGHT} />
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

export default RideauxTemplate;
