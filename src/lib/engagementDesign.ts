/**
 * Engagement invitations.
 *
 * Engagements live in the same `weddings` table as weddings, so guest links,
 * RSVPs, payments, sharing and social previews keep working unchanged.
 * What makes a row an engagement:
 *  - `template_type` starts with "engagement-" (the starting design the couple picked)
 *  - its look and layout live in `field_customizations.engagement` (an EngagementDesign)
 *
 * The couple's text lives in the usual columns:
 *  bride_name / groom_name (names), wedding_date (date), main_description (message),
 *  main_picture_url (cover photo), audio_url (music), rsvp_deadline.
 *
 * Each starting design has its own layout (classic / modern / soirée), drawn by
 * EngagementInvite (link) and EngagementImageCard (WhatsApp image). Colours, the
 * names font, the frame and the sections are settings the couple can change.
 */

export type EngagementBlockId =
  | "cover"
  | "message"
  | "countdown"
  | "location"
  | "rsvp"
  | "gallery";

export type EngagementFontId = "script" | "serif" | "classic" | "garamond";

/**
 * How the invitation is laid out. It comes with the starting design (template_type)
 * and doesn't change when the couple edits colours or fonts:
 *  - classic: a formal stationery card — monogram crest, double frame, ornaments.
 *  - modern:  editorial — full-bleed colour or photo cover, big left-aligned names, numbered sections.
 *  - soiree:  evening — arch windows, script names, gold sparkles.
 */
export type EngagementLayout = "classic" | "modern" | "soiree";

export interface EngagementPalette {
  id: string;
  name: string;
  background: string;
  accent: string;
  text: string;
  soft: string;
  /** Light text on a dark background. */
  dark?: boolean;
}

/** "link" = interactive web invite; "image" = one WhatsApp picture the couple downloads. */
export type EngagementFormat = "link" | "image";

export interface EngagementDesign {
  format: EngagementFormat;
  layout: EngagementLayout;
  palette: string;
  /** Optional custom accent colour that overrides the palette's accent. */
  accent?: string | null;
  font: EngagementFontId;
  /** Double gold frame around the cover text. */
  framed: boolean;
  /** Block order, top to bottom. "cover" is always shown. */
  order: EngagementBlockId[];
  /** Blocks the couple switched off. */
  hidden: EngagementBlockId[];
  /** Line above the names, e.g. "The Haddad & Khoury families". */
  hosts: string;
  /** Line between the hosts and the names. */
  announcement: string;
  venueName: string;
  venueTime: string;
  venueLink: string;
}

export const ENGAGEMENT_PREFIX = "engagement-";

export const isEngagementTemplate = (templateType?: string | null) =>
  !!templateType && templateType.startsWith(ENGAGEMENT_PREFIX);

/** Warm neutrals and gold, in the family of Auréa's ivory, mocha and bronze. */
export const ENGAGEMENT_PALETTES: EngagementPalette[] = [
  { id: "ivory", name: "Ivory & Gold", background: "#FBF7F0", accent: "#A47E45", text: "#3A2F27", soft: "#F0E6D5" },
  { id: "mocha", name: "Mocha & Cream", background: "#F6EFE7", accent: "#6B4F44", text: "#2E2422", soft: "#E8DACC" },
  { id: "stone", name: "Stone & Taupe", background: "#F7F5F1", accent: "#7E7368", text: "#34302C", soft: "#E7E1D9" },
  { id: "espresso", name: "Espresso & Gold", background: "#2A211D", accent: "#D4B47E", text: "#F3EADF", soft: "#3A2F29", dark: true },
];

/** Palettes from the first version of Engagements, mapped to their closest new palette. */
const LEGACY_PALETTES: Record<string, string> = { blush: "mocha", champagne: "ivory", sage: "stone", midnight: "espresso" };

export const ENGAGEMENT_FONTS: { id: EngagementFontId; name: string; family: string; size: string; weight: number; italic?: boolean; tracking?: string }[] = [
  { id: "script", name: "Script", family: "'Great Vibes', cursive", size: "3.4rem", weight: 400 },
  { id: "serif", name: "Serif italic", family: "'Playfair Display', serif", size: "2.5rem", weight: 400, italic: true },
  { id: "classic", name: "Classic capitals", family: "'Cinzel', serif", size: "1.9rem", weight: 600, tracking: "0.08em" },
  { id: "garamond", name: "Garamond", family: "'Cormorant Garamond', serif", size: "2.7rem", weight: 600 },
];

export const ENGAGEMENT_BLOCK_LABELS: Record<EngagementBlockId, string> = {
  cover: "Cover & names",
  message: "Invitation message",
  countdown: "Countdown",
  location: "Location",
  rsvp: "RSVP",
  gallery: "Photo gallery",
};

const ALL_BLOCKS: EngagementBlockId[] = ["cover", "message", "countdown", "location", "rsvp", "gallery"];

const BASE_DESIGN: EngagementDesign = {
  format: "link",
  layout: "classic",
  palette: "ivory",
  accent: null,
  font: "script",
  framed: true,
  order: ALL_BLOCKS,
  hidden: ["gallery"],
  hosts: "",
  announcement: "are delighted to announce the engagement of",
  venueName: "",
  venueTime: "",
  venueLink: "",
};

export interface EngagementStarterDesign {
  /** Saved as template_type. */
  id: string;
  name: string;
  description: string;
  design: EngagementDesign;
}

// The ids are kept from the first version so saved engagements keep their design.
export const ENGAGEMENT_DESIGNS: EngagementStarterDesign[] = [
  {
    id: "engagement-gold",
    name: "Éternelle",
    description: "A formal stationery card: monogram crest, double gold frame and classic capital names.",
    design: { ...BASE_DESIGN, layout: "classic", palette: "ivory", font: "classic", framed: true },
  },
  {
    id: "engagement-blush",
    name: "Moderne",
    description: "Editorial and bold: a full-bleed colour or photo cover, big italic names and numbered sections.",
    design: { ...BASE_DESIGN, layout: "modern", palette: "mocha", font: "serif", framed: false },
  },
  {
    id: "engagement-midnight",
    name: "Soirée",
    description: "Light and romantic: a soft golden glow, flowing script names, gold sparkles and fine gold lines.",
    design: { ...BASE_DESIGN, layout: "soiree", palette: "ivory", font: "script", framed: true },
  },
];

/**
 * Engagement publish fees shown to the couple (USD).
 * Keep in sync with supabase/functions/whish-pay-collect — the server decides what is charged.
 */
export const ENGAGEMENT_FEES: Record<EngagementFormat, number> = { link: 100, image: 15 };

/** Size of the downloadable WhatsApp image (portrait 4:5). */
export const ENGAGEMENT_IMAGE_SIZE = { width: 1080, height: 1350 };

export const getStarterDesign = (templateType?: string | null): EngagementStarterDesign =>
  ENGAGEMENT_DESIGNS.find((d) => d.id === templateType) || ENGAGEMENT_DESIGNS[0];

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- free-form JSON column
type Customizations = Record<string, any>;

const parseCustomizations = (raw: unknown): Customizations => {
  if (!raw) return {};
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) || {};
    } catch {
      return {};
    }
  }
  return raw as Customizations;
};

/**
 * The design for an engagement row: the starting design's settings, with the
 * couple's saved changes on top. Unknown or missing values fall back safely.
 */
export const getEngagementDesign = (wedding: { template_type?: string | null; field_customizations?: unknown } | null | undefined): EngagementDesign => {
  const starter = getStarterDesign(wedding?.template_type).design;
  const saved = parseCustomizations(wedding?.field_customizations).engagement || {};
  const merged: EngagementDesign = { ...starter, ...saved };

  // Keep the block list valid: known ids only, each once, every block present.
  const seen = new Set<EngagementBlockId>();
  const order = (Array.isArray(merged.order) ? merged.order : starter.order).filter(
    (id): id is EngagementBlockId => ALL_BLOCKS.includes(id) && !seen.has(id) && !!seen.add(id),
  );
  ALL_BLOCKS.forEach((id) => {
    if (!seen.has(id)) order.push(id);
  });
  merged.order = order;
  merged.hidden = (Array.isArray(merged.hidden) ? merged.hidden : []).filter((id) => ALL_BLOCKS.includes(id) && id !== "cover");
  if (merged.format !== "image") merged.format = "link";
  // The layout belongs to the starting design.
  merged.layout = starter.layout;
  if (LEGACY_PALETTES[merged.palette]) merged.palette = LEGACY_PALETTES[merged.palette];
  if (!ENGAGEMENT_PALETTES.some((p) => p.id === merged.palette)) merged.palette = starter.palette;
  if (!ENGAGEMENT_FONTS.some((f) => f.id === merged.font)) merged.font = starter.font;
  return merged;
};

/** Store a design inside field_customizations without touching its other keys. */
export const withEngagementDesign = (fieldCustomizations: unknown, design: EngagementDesign) => ({
  ...parseCustomizations(fieldCustomizations),
  engagement: design,
});

export const resolvePalette = (design: EngagementDesign): EngagementPalette => {
  const base = ENGAGEMENT_PALETTES.find((p) => p.id === design.palette) || ENGAGEMENT_PALETTES[0];
  const accent = design.accent && /^#[0-9a-fA-F]{6}$/.test(design.accent) ? design.accent : base.accent;
  return { ...base, accent };
};

/** "#A47E45", 0.4 -> "rgba(164,126,69,0.4)" (works in html2canvas, unlike 8-digit hex). */
export const withAlpha = (hex: string, alpha: number) => {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return hex;
  return `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${alpha})`;
};

/** "Maya", "Karim" -> "MK" */
export const engagementInitials = (first?: string | null, second?: string | null) =>
  `${(first || "M").trim().charAt(0)}${(second || "K").trim().charAt(0)}`.toUpperCase();

export const resolveFont = (design: EngagementDesign) =>
  ENGAGEMENT_FONTS.find((f) => f.id === design.font) || ENGAGEMENT_FONTS[0];

/** "Maya", "Karim" -> "maya-karim-engagement" */
export const engagementSlugBase = (first: string, second: string) =>
  `${first}-${second}-engagement`
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9؀-ۿ]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Publish fee for any event row: engagements depend on their format; null for other events. */
export const getEngagementPublishFee = (wedding: { template_type?: string | null; field_customizations?: unknown } | null | undefined) =>
  isEngagementTemplate(wedding?.template_type) ? ENGAGEMENT_FEES[getEngagementDesign(wedding).format] : null;

export const isImageEngagement = (wedding: { template_type?: string | null; field_customizations?: unknown } | null | undefined) =>
  isEngagementTemplate(wedding?.template_type) && getEngagementDesign(wedding).format === "image";
