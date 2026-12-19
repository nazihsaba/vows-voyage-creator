import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { useNavigate, useParams, useSearchParams, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  Loader2,
  Eye,
  Upload,
  X,
  Languages,
  Mail,
  ChevronUp,
  ChevronDown,
  Plus,
  Minus,
  ArrowUp,
  ArrowDown,
  User,
  UserRound,
} from "lucide-react";
import { Icon } from "@iconify/react";
import AudioTrimField from "@/components/AudioTrimField";
import MainPhotoPositionSlider from "@/components/MainPhotoPositionSlider";
import GalleryImageEditor from "@/components/GalleryImageEditor";
import NotificationEmailsField from "@/components/NotificationEmailsField";
import { compressSocialPreview } from "@/lib/compressSocialPreview";
import { compressImage } from "@/lib/compressImage";
import { getGiftMessage } from "@/lib/giftMessage";
import { getEtoileGallerySettings } from "@/lib/etoileGallery";

import { extractFirstFrame } from "@/lib/extractVideoPoster";
import FontCustomizer, {
  type TemplateFonts,
  applyTemplateFonts,
  resetTemplateFonts,
} from "@/components/FontCustomizer";
import { getTemplateFontDefaults } from "@/components/templateFontDefaults";
import iconBride from "@/assets/icon-bride.png";
import iconBrideFlowers from "@/assets/icon-bride-flowers.png";
import iconSuit from "@/assets/icon-suit.png";
import iconCheers from "@/assets/icon-cheers.png";
import iconChurch from "@/assets/icon-church.png";
import iconHome from "@/assets/icon-home.png";
import iconMartiniGlass from "@/assets/icon-martini-glass.png";
import iconPartyPopper from "@/assets/icon-party-popper.png";
import iconPartyDress from "@/assets/icon-party-dress.png";
import iconSuitVest from "@/assets/icon-suit-vest.png";
import iconWeddingDress from "@/assets/icon-wedding-dress.png";

const ASSET_ICON_MAP: Record<string, string> = {
  "asset:bride": iconBride,
  "asset:bride-flowers": iconBrideFlowers,
  "asset:suit": iconSuit,
  "asset:cheers": iconCheers,
  "asset:church": iconChurch,
  "asset:home": iconHome,
  "asset:martini-glass": iconMartiniGlass,
  "asset:party-popper": iconPartyPopper,
  "asset:party-dress": iconPartyDress,
  "asset:suit-vest": iconSuitVest,
  "asset:wedding-dress": iconWeddingDress,
};

const LOCATION_ICON_OPTIONS = [
  { value: "heroicons:home-20-solid", label: "Home" },
  { value: "asset:home", label: "Home (Outline)" },
  { value: "material-symbols:church-rounded", label: "Church" },
  { value: "asset:church", label: "Church (Outline)" },
  { value: "streamline:champagne-party-alcohol-remix", label: "Champagne" },
  { value: "asset:cheers", label: "Cheers" },
  { value: "flowbite:martini-glass-solid", label: "Martini Glass" },
  { value: "asset:martini-glass", label: "Martini Glass (Outline)" },
  { value: "solar:confetti-bold", label: "Confetti" },
  { value: "asset:party-popper", label: "Party Popper" },
  { value: "asset:bride", label: "Bride" },
  { value: "asset:wedding-dress", label: "Wedding Dress" },
  { value: "emojione-monotone:dress", label: "Dress" },
  { value: "asset:party-dress", label: "Party Dress" },
  { value: "asset:suit", label: "Suit" },
  { value: "asset:suit-vest", label: "Suit (Vest)" },
  { value: "emojione-monotone:man-in-tuxedo", label: "Groom" },
];

const LUCIDE_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  "lucide:user": User,
  "lucide:user-round": UserRound,
};

const RenderIcon = ({ icon, className }: { icon: string; className?: string }) => {
  const assetSrc = ASSET_ICON_MAP[icon];
  if (assetSrc) return <img src={assetSrc} alt="" className={className} />;
  const Lucide = LUCIDE_ICON_MAP[icon];
  if (Lucide) return <Lucide className={className} />;
  return <Icon icon={icon} className={className} />;
};

const WeddingForm = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const cameFromMyEvents = (location.state as any)?.from === "my-events";
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [initialLoaded, setInitialLoaded] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [createdWeddingId, setCreatedWeddingId] = useState<string | null>(null);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string>("");
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [galleryPreviews, setGalleryPreviews] = useState<string[]>([]);
  const [galleryFilePositions, setGalleryFilePositions] = useState<number[]>([]);
  const [existingGalleryImages, setExistingGalleryImages] = useState<any[]>([]);
  const [graceFeaturedFile, setGraceFeaturedFile] = useState<File | null>(null);
  const [graceFeaturedPreview, setGraceFeaturedPreview] = useState<string>("");
  const [graceFeaturedPositionY, setGraceFeaturedPositionY] = useState<number>(50);
  const graceFeaturedImgRef = useRef<HTMLImageElement>(null);
  const [socialPreviewFile, setSocialPreviewFile] = useState<File | null>(null);
  const [socialPreviewUrl, setSocialPreviewUrl] = useState<string>("");
  const [lumiereEndingFile, setLumiereEndingFile] = useState<File | null>(null);
  const [lumiereEndingPreview, setLumiereEndingPreview] = useState<string>("");
  const [auraEndingFile, setAuraEndingFile] = useState<File | null>(null);
  const [auraEndingPreview, setAuraEndingPreview] = useState<string>("");
  const [veriteEndingFile, setVeriteEndingFile] = useState<File | null>(null);
  const [veriteEndingPreview, setVeriteEndingPreview] = useState<string>("");
  const [locations, setLocations] = useState({
    ceremony_location: "",
    ceremony_time: "",
    ceremony_location_link: "",
    ceremony_icon: "material-symbols:church-rounded",
    ceremony_note: "",
    venue_location: "",
    venue_time: "",
    venue_location_link: "",
    venue_icon: "solar:confetti-bold",
    venue_note: "",
    welcome_drink_time: "",
    welcome_drink_icon: "asset:cheers",
    welcome_drink_note: "",
  });
  const [showCeremony, setShowCeremony] = useState(true);
  const [showVenue, setShowVenue] = useState(true);
  type CustomSection = {
    uid: string;
    title: string;
    location_name: string;
    time: string;
    location_link: string;
    icon: string;
    note: string;
  };
  const MAX_CUSTOM_SECTIONS = 4;
  const newCustomUid = () => `c_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const [customSections, setCustomSections] = useState<CustomSection[]>([]);
  // Visual order of timeline cards. Keys: "ceremony", "welcome_drink", "venue", or a custom uid.
  const [timelineOrder, setTimelineOrder] = useState<string[]>(["ceremony", "welcome_drink", "venue"]);
  // Collapsed state per location card (collapsed by default for compact UX)
  const [openLocationCards, setOpenLocationCards] = useState<Record<string, boolean>>({});
  const toggleLocationCard = (key: string) => setOpenLocationCards((prev) => ({ ...prev, [key]: !prev[key] }));
  const [giftCards, setGiftCards] = useState<Array<{ card_name: string; card_number: string; logo_url?: string }>>([
    { card_name: "", card_number: "" },
  ]);
  const [audioFile, setAudioFile] = useState<Blob | null>(null);
  const [audioTrimSettings, setAudioTrimSettings] = useState<{ startTime: number; endTime: number } | null>(null);
  const [auraQuote, setAuraQuote] = useState("Two are better than one. For if they fall, one will lift up the other.");
  const [auraReference, setAuraReference] = useState("— Ecclesiastes 4:9-12");
  const [familyNameFormat, setFamilyNameFormat] = useState<"family" | "mr_mrs" | "none">("family");
  const [hideOurMoments, setHideOurMoments] = useState(false);
  // the couple's own sentence above the gift cards (empty = the template's default)
  const [giftMessage, setGiftMessage] = useState("");
  const [formData, setFormData] = useState({
    groom_name: "",
    bride_name: "",
    groom_family: "",
    bride_family: "",
    wedding_date: "",
    rsvp_deadline: "",
    welcoming_text: "It is with the greatest pleasure that the",
    main_description: "Cordially invite you to celebrate the wedding of their son and daughter",
    slug: "",
    status: "draft",
    main_picture_url: "",
    video_url: "",
    video_poster_url: "",
    lumiere_ending_image_url: "",
    aura_ending_image_url: "",
    verite_ending_image_url: "",
    gallery_subtitle: "",
    rsvp_subtitle: "Please let us know if you can join us on our special day. Your presence would mean the world to us.",
    template_type: searchParams.get("template") || "template1",
    custom_primary_color: "#E2C497",
    audio_url: "",
    audio_start_time: 0,
    audio_end_time: 0,
    main_picture_position_y: 50,
    envelope_animation_enabled: false,
    wishes_enabled: false,
    notification_email: "",
    template_fonts: {} as Record<string, string>,
  });
  const mainImgRef = useRef<HTMLImageElement>(null);

  const template = formData.template_type;
  const isAuraTemplate =
    template === "bible-verse-tabs" || template === "lumiere-editorial" || template === "etoile-carousel";
  const isVideoTemplate =
    template === "template6" || template === "video-cinematic" || template === "lumiere-editorial";
  const isOpulenceTemplate = template === "opulence-curtain";
  const isGraceTemplate = template === "video-cinematic" || template === "template6";
  const isLumiereTemplate = template === "lumiere-editorial";
  const isDoreeTemplate = template === "bible-verse-tabs";
  const isEclatTemplate = template === "classic-romance";
  const isVeriteTemplate = template === "modern-wedding" || template === "template2";
  // Templates that show an optional Welcome Drink Time inside Venue Details
  // (in addition to the Aura family which already shows it as required).
  const showsWelcomeDrinkField = isAuraTemplate || isEclatTemplate || isGraceTemplate || isVeriteTemplate;

  // Live-apply typography choices to CSS variables so the in-form preview
  // (and any modal preview opened from this page) reflects the picker instantly.
  // Each template falls back to its own default font set.
  const templateFontDefaults = useMemo(() => getTemplateFontDefaults(template), [template]);
  useEffect(() => {
    applyTemplateFonts((formData.template_fonts as TemplateFonts) || {}, templateFontDefaults);
    return () => resetTemplateFonts();
  }, [formData.template_fonts, templateFontDefaults]);

  // Arabic toggle and fields
  const [enableArabic, setEnableArabic] = useState(false);
  const [enableArabicOnly, setEnableArabicOnly] = useState(false);
  const arabicEnabled = enableArabic || enableArabicOnly;
  const [arabicFields, setArabicFields] = useState<Record<string, string>>({
    groom_name: "",
    bride_name: "",
    groom_family: "",
    bride_family: "",
    welcoming_text: "",
    main_description: "",
    aura_quote: "",
    aura_reference: "",
    ceremony_location: "",
    venue_location: "",
  });
  const [translatingFields, setTranslatingFields] = useState<Record<string, boolean>>({});
  const translationTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const translateToArabic = useCallback(async (fieldName: string, text: string) => {
    if (!text || text.trim().length === 0) {
      setArabicFields((prev) => ({ ...prev, [fieldName]: "" }));
      return;
    }
    setTranslatingFields((prev) => ({ ...prev, [fieldName]: true }));
    try {
      const { data, error } = await supabase.functions.invoke("translate-arabic", {
        body: { text, fieldName },
      });
      if (error) throw error;
      if (data?.translatedText) {
        setArabicFields((prev) => ({ ...prev, [fieldName]: data.translatedText }));
      }
    } catch (err) {
      console.error(`Translation error for ${fieldName}:`, err);
    } finally {
      setTranslatingFields((prev) => ({ ...prev, [fieldName]: false }));
    }
  }, []);

  // Reorder a timeline key (ceremony / venue / custom_N) up or down.
  // welcome_drink is excluded — it is auto-positioned right before venue.
  const moveTimelineKey = useCallback((key: string, direction: -1 | 1) => {
    setTimelineOrder((prev) => {
      const visible = prev.filter((k) => k !== "welcome_drink");
      const visIdx = visible.indexOf(key);
      if (visIdx === -1) return prev;
      const target = visIdx + direction;
      if (target < 0 || target >= visible.length) return prev;
      [visible[visIdx], visible[target]] = [visible[target], visible[visIdx]];
      // Re-insert welcome_drink in its original relative slot (kept at end of array if present).
      const next = [...visible];
      if (prev.includes("welcome_drink")) next.push("welcome_drink");
      return next;
    });
  }, []);

  const visibleTimelineOrder = () => timelineOrder.filter((k) => k !== "welcome_drink");
  const timelineIndex = (key: string) => visibleTimelineOrder().indexOf(key);
  const timelinePosition = (key: string) => {
    const i = timelineIndex(key);
    return i === -1 ? null : i + 1;
  };
  const canMoveUp = (key: string) => timelineIndex(key) > 0;
  const canMoveDown = (key: string) => {
    const i = timelineIndex(key);
    return i !== -1 && i < visibleTimelineOrder().length - 1;
  };

  // Reusable inline arrows + position label for timeline ordering.
  const TimelineOrderControls = ({ orderKey }: { orderKey: string }) => {
    const pos = timelinePosition(orderKey);
    return (
      <div className="flex items-center gap-2">
        {pos !== null && (
          <span
            className="inline-flex items-center justify-center min-w-[1.75rem] h-7 px-2 rounded-full text-xs font-semibold tabular-nums whitespace-nowrap shadow-sm border"
            style={{
              backgroundColor: "#865814",
              color: "#ffffff",
              borderColor: "#6b4410",
            }}
            aria-label={`Timeline position ${pos}`}
            title={`Timeline position ${pos}`}
          >
            #{pos}
          </span>
        )}
        <div
          className="flex items-center rounded-md border border-border bg-background overflow-hidden"
          onClick={(e) => e.stopPropagation()}
          role="group"
          aria-label="Reorder section"
        >
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 rounded-none"
            disabled={!canMoveUp(orderKey)}
            onClick={(e) => {
              e.stopPropagation();
              moveTimelineKey(orderKey, -1);
            }}
            aria-label="Move up in timeline"
            title="Move up"
          >
            <ArrowUp className="w-4 h-4" />
          </Button>
          <div className="w-px h-5 bg-border" />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 rounded-none"
            disabled={!canMoveDown(orderKey)}
            onClick={(e) => {
              e.stopPropagation();
              moveTimelineKey(orderKey, 1);
            }}
            aria-label="Move down in timeline"
            title="Move down"
          >
            <ArrowDown className="w-4 h-4" />
          </Button>
        </div>
      </div>
    );
  };

  const debouncedTranslate = useCallback(
    (fieldName: string, text: string) => {
      if (translationTimers.current[fieldName]) {
        clearTimeout(translationTimers.current[fieldName]);
      }
      translationTimers.current[fieldName] = setTimeout(() => {
        translateToArabic(fieldName, text);
      }, 800);
    },
    [translateToArabic],
  );

  const triggerArabicTranslations = useCallback(() => {
    const fieldsToTranslate: Record<string, string> = {
      groom_name: formData.groom_name,
      bride_name: formData.bride_name,
      groom_family: formData.groom_family || "",
      bride_family: formData.bride_family || "",
      welcoming_text: formData.welcoming_text || "",
      main_description: formData.main_description || "",
      ceremony_location: locations.ceremony_location,
      venue_location: locations.venue_location,
      ceremony_note: locations.ceremony_note || "",
      venue_note: locations.venue_note || "",
      welcome_drink_note: locations.welcome_drink_note || "",
      gallery_subtitle: (formData as any).gallery_subtitle || "",
      rsvp_subtitle: (formData as any).rsvp_subtitle || "",
      gift_message: giftMessage,
    };
    if (isAuraTemplate) {
      fieldsToTranslate.aura_quote = auraQuote;
      fieldsToTranslate.aura_reference = auraReference;
      customSections.forEach((s) => {
        if (s.title) fieldsToTranslate[`custom_title_${s.uid}`] = s.title;
        if (s.location_name) fieldsToTranslate[`custom_location_${s.uid}`] = s.location_name;
        if (s.note) fieldsToTranslate[`custom_note_${s.uid}`] = s.note;
      });
    }
    Object.entries(fieldsToTranslate).forEach(([key, value]) => {
      if (value && value.trim().length > 0 && !arabicFields[key]) {
        translateToArabic(key, value);
      }
    });
  }, [formData, locations, auraQuote, auraReference, isAuraTemplate, arabicFields, customSections, translateToArabic, giftMessage]);

  const handleEnableArabic = useCallback(
    (enabled: boolean) => {
      setEnableArabic(enabled);
      if (enabled) {
        setEnableArabicOnly(false);
        triggerArabicTranslations();
      }
    },
    [triggerArabicTranslations],
  );

  const handleEnableArabicOnly = useCallback(
    (enabled: boolean) => {
      setEnableArabicOnly(enabled);
      if (enabled) {
        setEnableArabic(false);
        triggerArabicTranslations();
      }
    },
    [triggerArabicTranslations],
  );

  const getMaxGalleryImages = () => {
    if (template === "classic-romance") return 4;
    if (template === "lumiere-editorial" || template === "etoile-carousel") return 6;
    if (template === "tresor-swipe") return 7;
    return 6; // Vérité and Aura templates
  };
  const maxGalleryImages = getMaxGalleryImages();

  const shouldShowGalleryUpload =
    template === "template2" ||
    template === "classic-gallery" ||
    template === "template4" ||
    template === "elegant-fullscreen" ||
    template === "template5" ||
    template === "modern-wedding" ||
    template === "classic-romance" ||
    template === "bible-verse-tabs" ||
    template === "opulence-curtain" ||
    template === "lumiere-editorial" ||
    template === "etoile-carousel" ||
    template === "tresor-swipe" ||
    template === "dentelle-lace" ||
    template === "envelope-ivory" ||
    template === "porcelaine-blue" ||
    template === "rideaux-silk";
  // Rêverie's, Envelope Ivory's, Porcelaine's and Rideaux's "Our Moments" galleries are optional: the section only appears when photos are added.
  const galleryRequired =
    template !== "dentelle-lace" && template !== "envelope-ivory" && template !== "porcelaine-blue" && template !== "rideaux-silk";

  useEffect(() => {
    if (id) {
      fetchWedding();
    } else {
      setInitialLoaded(true);
    }
  }, [id]);

  const fetchWedding = async () => {
    try {
      const { data, error } = await supabase.from("weddings").select("*").eq("id", id).single();

      if (error) throw error;
      setHideOurMoments(getEtoileGallerySettings(data.field_customizations).hideOurMoments);
      setFormData({
        ...data,
        main_picture_position_y: data.main_picture_position_y ?? 50,
        rsvp_subtitle: data.rsvp_subtitle || "Please let us know if you can join us on our special day. Your presence would mean the world to us.",
      } as any);
      // Load Aura quote/reference from field_customizations
      if (data.field_customizations) {
        const fc =
          typeof data.field_customizations === "string"
            ? JSON.parse(data.field_customizations)
            : data.field_customizations;
        if (fc["bible-verse"]?.text) setAuraQuote(fc["bible-verse"].text);
        if (fc["bible-verse-reference"]?.text) setAuraReference(fc["bible-verse-reference"].text);
        if (fc.family_name_format) setFamilyNameFormat(fc.family_name_format);
        setGiftMessage(getGiftMessage(fc));
        // Load Arabic fields
        if (fc["arabic"]) {
          setArabicFields((prev) => ({ ...prev, ...fc["arabic"] }));
        }
        if (fc["arabic_only"] === true) {
          setEnableArabicOnly(true);
        } else if (fc["arabic"]) {
          setEnableArabic(true);
        }
      }
      if (data.main_picture_url) {
        setImagePreview(data.main_picture_url);
      }
      // Try to load existing social preview image (best-effort, may 404 if not uploaded yet)
      if (data.slug) {
        const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL || "";
        const candidate = `${supabaseUrl}/storage/v1/object/public/invitation-images/invites/${data.slug}/main.jpg?t=${Date.now()}`;
        // We don't HEAD-check; just set it and let the <img onError> hide it
        setSocialPreviewUrl(candidate);
      }
      if (data.video_url) {
        setVideoPreview(data.video_url);
      }
      if ((data as any).lumiere_ending_image_url) {
        setLumiereEndingPreview((data as any).lumiere_ending_image_url);
      }
      if ((data as any).aura_ending_image_url) {
        setAuraEndingPreview((data as any).aura_ending_image_url);
      }
      if ((data as any).verite_ending_image_url) {
        setVeriteEndingPreview((data as any).verite_ending_image_url);
      }
      if (data.audio_url) {
        // Audio is already uploaded, just show it in the preview
      }
      if (data.audio_start_time !== undefined) {
        setAudioTrimSettings({
          startTime: data.audio_start_time,
          endTime: data.audio_end_time,
        });
      }

      // Fetch existing gallery images
      const { data: galleryData } = await supabase
        .from("gallery_images")
        .select("*")
        .eq("wedding_id", id)
        .order("image_order");

      if (galleryData) {
        setExistingGalleryImages(galleryData);
        // Load Grace featured image preview if applicable
        if (
          (data.template_type === "video-cinematic" || data.template_type === "template6") &&
          galleryData.length > 0
        ) {
          setGraceFeaturedPreview(galleryData[0].image_url);
          setGraceFeaturedPositionY(galleryData[0].position_y ?? 50);
        }
      }

      // Fetch locations
      const { data: locationsData } = await supabase.from("wedding_locations").select("*").eq("wedding_id", id);

      if (locationsData) {
        const ceremony = locationsData.find((l) => l.type === "ceremony");
        const venue = locationsData.find((l) => l.type === "venue");
        const welcomeDrink = locationsData.find((l) => l.type === "welcome_drink");
        setLocations({
          ceremony_location: ceremony?.location_name || "",
          ceremony_time: ceremony?.time || "",
          ceremony_location_link: ceremony?.location_link || "",
          ceremony_icon: ceremony?.icon || "material-symbols:church-rounded",
          ceremony_note: (ceremony as any)?.note || "",
          venue_location: venue?.location_name || "",
          venue_time: venue?.time || "",
          venue_location_link: venue?.location_link || "",
          venue_icon: venue?.icon || "solar:confetti-bold",
          venue_note: (venue as any)?.note || "",
          welcome_drink_time: welcomeDrink?.time || "",
          welcome_drink_icon: welcomeDrink?.icon || "asset:cheers",
          welcome_drink_note: (welcomeDrink as any)?.note || "",
        });
        setShowCeremony(!!(ceremony?.location_name || ceremony?.time || ceremony?.location_link));
        setShowVenue(!!(venue?.location_name || venue?.time || venue?.location_link));

        // Load custom sections (type starts with "custom_"), sorted by display_order then suffix index
        const customRowsRaw = locationsData
          .filter((l) => typeof l.type === "string" && l.type.startsWith("custom_"))
          .sort((a: any, b: any) => {
            const ao = typeof a.display_order === "number" ? a.display_order : 999;
            const bo = typeof b.display_order === "number" ? b.display_order : 999;
            if (ao !== bo) return ao - bo;
            const ai = parseInt(a.type.slice("custom_".length), 10) || 0;
            const bi = parseInt(b.type.slice("custom_".length), 10) || 0;
            return ai - bi;
          })
          .slice(0, MAX_CUSTOM_SECTIONS);

        // Map raw row -> CustomSection with stable uid; remember original DB type to seed timelineOrder
        const customRows: CustomSection[] = customRowsRaw.map((l: any) => ({
          uid: newCustomUid(),
          title: l.custom_title || "",
          location_name: l.location_name || "",
          time: l.time || "",
          location_link: l.location_link || "",
          icon: l.icon || "solar:confetti-bold",
          note: l.note || "",
        }));
        const customDbTypeByUid = new Map<string, string>();
        customRowsRaw.forEach((l: any, i) => customDbTypeByUid.set(customRows[i].uid, l.type));
        setCustomSections(customRows);

        // Remap stored Arabic keys (custom_title_custom_1) to current session uids
        setArabicFields((prev) => {
          const remapped: Record<string, string> = { ...prev };
          customDbTypeByUid.forEach((dbType, uid) => {
            const tKey = `custom_title_${dbType}`;
            const lKey = `custom_location_${dbType}`;
            const nKey = `custom_note_${dbType}`;
            if (prev[tKey]) remapped[`custom_title_${uid}`] = prev[tKey];
            if (prev[lKey]) remapped[`custom_location_${uid}`] = prev[lKey];
            if (prev[nKey]) remapped[`custom_note_${uid}`] = prev[nKey];
          });
          return remapped;
        });

        // Build timeline order from display_order on existing rows.
        // Keys: "ceremony" | "welcome_drink" | "venue" | <custom uid>
        const fixedKeys = [
          { key: "ceremony", row: ceremony },
          { key: "welcome_drink", row: welcomeDrink },
          { key: "venue", row: venue },
        ];
        const entries: Array<{ key: string; order: number }> = [];
        fixedKeys.forEach(({ key, row }) => {
          if (row) {
            entries.push({ key, order: typeof row.display_order === "number" ? row.display_order : 999 });
          }
        });
        customRows.forEach((c) => {
          const dbType = customDbTypeByUid.get(c.uid);
          const raw: any = customRowsRaw.find((r: any) => r.type === dbType);
          entries.push({ key: c.uid, order: typeof raw?.display_order === "number" ? raw.display_order : 999 });
        });

        const hasOrder = entries.some((e) => e.order > 0);
        if (hasOrder) {
          entries.sort((a, b) => a.order - b.order);
        }
        const finalKeys = entries.map((e) => e.key);
        // Ensure ceremony/welcome_drink/venue keys exist in order even if not yet saved
        ["ceremony", "welcome_drink", "venue"].forEach((k) => {
          if (!finalKeys.includes(k)) finalKeys.push(k);
        });
        setTimelineOrder(finalKeys);
      }

      // Fetch gift cards
      const { data: cardsData } = await supabase
        .from("gift_cards")
        .select("*")
        .eq("wedding_id", id)
        .order("card_order");

      if (cardsData && cardsData.length > 0) {
        setGiftCards(cardsData.map((c) => ({ card_name: c.card_name, card_number: c.card_number })));
      }
    } catch (error) {
      console.error("Error fetching wedding:", error);
    } finally {
      setInitialLoaded(true);
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview("");
    setFormData({ ...formData, main_picture_url: "", main_picture_position_y: 50 });
  };

  const handleVideoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const SIZE_LIMIT = 15 * 1024 * 1024;
    if (file.size > SIZE_LIMIT) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      toast({
        title: `Video too large (${sizeMb} MB)`,
        description:
          "Please upload a video under 15 MB. You can easily compress it at videocompress.ai before uploading.",
        duration: 9000,
        action: (
          <a
            href="https://videocompress.ai/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted transition-colors"
          >
            Compress
          </a>
        ),
      });
      e.target.value = "";
      return;
    }
    setVideoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setVideoPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const removeVideo = () => {
    setVideoFile(null);
    setVideoPreview("");
    setFormData({ ...formData, video_url: "", video_poster_url: "" } as any);
  };

  const handleLumiereEndingChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLumiereEndingFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setLumiereEndingPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const removeLumiereEnding = () => {
    setLumiereEndingFile(null);
    setLumiereEndingPreview("");
    setFormData({ ...formData, lumiere_ending_image_url: "" } as any);
  };

  const handleAuraEndingChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAuraEndingFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setAuraEndingPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const removeAuraEnding = () => {
    setAuraEndingFile(null);
    setAuraEndingPreview("");
    setFormData({ ...formData, aura_ending_image_url: "" } as any);
  };

  const handleVeriteEndingChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setVeriteEndingFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setVeriteEndingPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const removeVeriteEnding = () => {
    setVeriteEndingFile(null);
    setVeriteEndingPreview("");
    setFormData({ ...formData, verite_ending_image_url: "" } as any);
  };

  // Aggressive but high-quality gallery compression: smaller files = faster template render.
  const GALLERY_COMPRESS_OPTS = {
    maxDimension: 1600,
    quality: 0.78,
    skipIfSmallerThan: 150 * 1024,
    mimeType: "image/jpeg" as const,
  };

  const handleGalleryChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    // Reset the input value early to allow re-uploading the same file
    e.target.value = "";

    const totalImages = existingGalleryImages.length + galleryFiles.length + files.length;
    if (totalImages > maxGalleryImages) {
      toast({
        title: `Maximum ${maxGalleryImages} images allowed`,
        description: "Please select fewer images for the gallery.",
        variant: "destructive",
      });
      return;
    }

    if (files.length === 0) return;

    try {
      // Compress immediately on selection so stored & previewed assets are already optimized.
      const compressedFiles = await Promise.all(
        files.map((file) =>
          compressImage(file, GALLERY_COMPRESS_OPTS).catch(() => file),
        ),
      );

      const previews = await Promise.all(
        compressedFiles.map(
          (file) =>
            new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onloadend = () => resolve(reader.result as string);
              reader.readAsDataURL(file);
            }),
        ),
      );

      setGalleryFiles((prev) => [...prev, ...compressedFiles]);
      setGalleryFilePositions((prev) => [...prev, ...compressedFiles.map(() => 50)]);
      setGalleryPreviews((prev) => [...prev, ...previews]);
    } catch (err) {
      console.error("Gallery image compression failed:", err);
      toast({
        title: "Could not process images",
        description: "Please try a different file or smaller images.",
        variant: "destructive",
      });
    }
  };

  const removeGalleryImage = (index: number) => {
    const newFiles = [...galleryFiles];
    const newPreviews = [...galleryPreviews];
    const newPositions = [...galleryFilePositions];
    newFiles.splice(index, 1);
    newPreviews.splice(index, 1);
    newPositions.splice(index, 1);
    setGalleryFiles(newFiles);
    setGalleryPreviews(newPreviews);
    setGalleryFilePositions(newPositions);
  };

  /** Persist a single existing gallery image's vertical position immediately. */
  const updateExistingGalleryPosition = async (imageId: string, value: number) => {
    const clamped = Math.min(100, Math.max(0, value));
    setExistingGalleryImages((prev) => prev.map((img) => (img.id === imageId ? { ...img, position_y: clamped } : img)));
    try {
      await supabase
        .from("gallery_images")
        .update({ position_y: clamped } as any)
        .eq("id", imageId);
    } catch (err) {
      console.error("Failed to save gallery position:", err);
    }
  };

  const updatePendingGalleryPosition = (index: number, value: number) => {
    const clamped = Math.min(100, Math.max(0, value));
    setGalleryFilePositions((prev) => {
      const next = [...prev];
      next[index] = clamped;
      return next;
    });
  };

  const movePendingGalleryImage = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= galleryFiles.length) return;
    const swap = <T,>(arr: T[]) => {
      const next = [...arr];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    };
    setGalleryFiles((prev) => swap(prev));
    setGalleryPreviews((prev) => swap(prev));
    setGalleryFilePositions((prev) => swap(prev));
  };

  const moveExistingGalleryImage = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= existingGalleryImages.length) return;
    const reordered = [...existingGalleryImages];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setExistingGalleryImages(reordered);
    try {
      await Promise.all(
        reordered.map((img, i) =>
          supabase
            .from("gallery_images")
            .update({ image_order: i + 1 } as any)
            .eq("id", img.id),
        ),
      );
    } catch (err) {
      console.error("Failed to save gallery order:", err);
    }
  };

  const removeExistingGalleryImage = async (imageId: string) => {
    try {
      const { error } = await supabase.from("gallery_images").delete().eq("id", imageId);

      if (error) throw error;

      setExistingGalleryImages(existingGalleryImages.filter((img) => img.id !== imageId));
      toast({ title: "Image removed successfully" });
    } catch (error: any) {
      toast({
        title: "Error removing image",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const uploadImage = async (file: File, userId: string, index?: number) => {
    const fileExt = file.name.split(".").pop();
    const uniqueId = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}${index !== undefined ? `-${index}` : ""}`;
    const fileName = `${userId}/${uniqueId}.${fileExt}`;

    const { error: uploadError, data } = await supabase.storage.from("wedding-images").upload(fileName, file);

    if (uploadError) throw uploadError;

    const {
      data: { publicUrl },
    } = supabase.storage.from("wedding-images").getPublicUrl(fileName);

    return publicUrl;
  };

  const generateSlug = (groomName: string, brideName: string) => {
    return `${groomName}-${brideName}`.toLowerCase().replace(/\s+/g, "-");
  };

  /**
   * Ensure the slug is unique by appending an extra dash between the names
   * if a wedding with the same slug already exists. e.g. "chris-janette" -> "chris--janette".
   */
  const ensureUniqueSlug = async (baseSlug: string, currentId?: string): Promise<string> => {
    let candidate = baseSlug;
    // Safety cap to avoid infinite loops
    for (let i = 0; i < 20; i++) {
      const { data, error } = await supabase.from("weddings").select("id").eq("slug", candidate).maybeSingle();
      if (error) break;
      if (!data || (currentId && data.id === currentId)) return candidate;
      // Add an extra dash between the two names (or at the end if no dash)
      const dashIdx = candidate.indexOf("-");
      if (dashIdx === -1) {
        candidate = `${candidate}-`;
      } else {
        candidate = `${candidate.slice(0, dashIdx)}-${candidate.slice(dashIdx)}`;
      }
    }
    return candidate;
  };

  /**
   * Copy the main wedding image into the invitation-images bucket
   * at invites/{slug}/main.{ext} for reliable OG previews.
   */
  const uploadOgImage = async (mainPictureUrl: string, slug: string) => {
    try {
      if (!mainPictureUrl) return;

      // Fetch the image as a blob
      const response = await fetch(mainPictureUrl);
      if (!response.ok) return;
      const blob = await response.blob();

      // Determine extension from content-type
      const contentType = response.headers.get("content-type") || "image/jpeg";
      const extMap: Record<string, string> = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
        "image/gif": "gif",
      };
      const ext = extMap[contentType] || "jpg";
      const filePath = `invites/${slug}/main.${ext}`;

      // Upload (upsert) to invitation-images bucket
      await supabase.storage.from("invitation-images").upload(filePath, blob, {
        contentType,
        upsert: true,
        cacheControl: "0",
      });
    } catch (err) {
      console.warn("OG image copy failed (non-blocking):", err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate gallery images are required for templates that show gallery
    if (shouldShowGalleryUpload && galleryRequired && existingGalleryImages.length + galleryFiles.length === 0) {
      toast({
        title: "Gallery images required",
        description: "Please upload at least one gallery image.",
        variant: "destructive",
      });
      return;
    }

    // Validate main wedding photo is required (skip for video templates and carousel/swipe templates which use video/gallery instead)
    const isEtoileTemplate = template === "etoile-carousel";
    const isTresorTemplate = template === "tresor-swipe";
    const isReverieTemplate = template === "dentelle-lace";
    // Envelope Ivory, Porcelaine and Rideaux fall back to the first gallery photo, so the main photo is optional.
    const isEnvelopeTemplate = template === "envelope-ivory" || template === "porcelaine-blue" || template === "rideaux-silk";
    if (!isVideoTemplate && !isEtoileTemplate && !isTresorTemplate && !isReverieTemplate && !isEnvelopeTemplate && !isAuraTemplate && !imageFile && !formData.main_picture_url) {
      toast({
        title: "Main photo required",
        description: "Please upload a main wedding photo.",
        variant: "destructive",
      });
      return;
    }

    // Validate Grace featured image is required
    if (isGraceTemplate && !graceFeaturedFile && !graceFeaturedPreview) {
      toast({
        title: "Featured image required",
        description: "Please upload a featured image for your invitation.",
        variant: "destructive",
      });
      return;
    }

    // Welcome Drink Time is optional for all templates.

    // Validate Additional Sections: Title and Location Name are required for each
    if (customSections.length > 0) {
      const incomplete = customSections.findIndex(
        (s) => !s.title?.trim() || !s.location_name?.trim(),
      );
      if (incomplete !== -1) {
        toast({
          title: "Additional section incomplete",
          description: `Please fill in title and location name for section ${incomplete + 1}.`,
          variant: "destructive",
        });
        return;
      }
    }


    // Validate video is required for video templates
    if (isVideoTemplate && !videoFile && !formData.video_url) {
      toast({
        title: "Video required",
        description: "Please upload a video for your invitation.",
        variant: "destructive",
      });
      return;
    }

    // Ending image is optional for Lumière and Dorée (Aura family)

    // Validate Vérité ending image is required
    if (isVeriteTemplate && !veriteEndingFile && !veriteEndingPreview) {
      toast({
        title: "Ending image required",
        description: "Please upload an ending image for your invitation.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    setUploading(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      let imageUrl = formData.main_picture_url;
      let videoUrl = formData.video_url;
      let videoPosterUrl = (formData as any).video_poster_url || "";
      let lumiereEndingUrl = (formData as any).lumiere_ending_image_url || "";
      let auraEndingUrl = (formData as any).aura_ending_image_url || "";
      let veriteEndingUrl = (formData as any).verite_ending_image_url || "";
      let audioUrl = formData.audio_url;

      // Upload new image if selected (compressed for size/quality balance)
      if (imageFile) {
        const compressedImage = await compressImage(imageFile);
        imageUrl = await uploadImage(compressedImage, user.id);
      }

      // Upload new video if selected — extract & upload first-frame poster
      if (videoFile) {
        videoUrl = await uploadImage(videoFile, user.id);
        try {
          const posterBlob = await extractFirstFrame(videoFile);
          if (posterBlob) {
            const posterFile = new File([posterBlob], "poster.jpg", { type: "image/jpeg" });
            const compressedPoster = await compressImage(posterFile);
            videoPosterUrl = await uploadImage(compressedPoster, user.id);
          } else {
            videoPosterUrl = "";
          }
        } catch (err) {
          console.warn("Video poster extraction failed (non-blocking):", err);
          videoPosterUrl = "";
        }
      }

      // Upload Lumiere ending image if selected
      if (lumiereEndingFile) {
        const compressed = await compressImage(lumiereEndingFile);
        lumiereEndingUrl = await uploadImage(compressed, user.id);
      }

      // Upload Aura (Dorée) ending image if selected
      if (auraEndingFile) {
        const compressed = await compressImage(auraEndingFile);
        auraEndingUrl = await uploadImage(compressed, user.id);
      }

      // Upload Vérité ending image if selected
      if (veriteEndingFile) {
        const compressed = await compressImage(veriteEndingFile);
        veriteEndingUrl = await uploadImage(compressed, user.id);
      }

      // Upload new audio if selected, or clear if removed
      if (audioFile) {
        // Convert Blob to File with a proper name
        const audioFileWithName = new File([audioFile], "audio.wav", { type: "audio/wav" });
        audioUrl = await uploadImage(audioFileWithName, user.id);
      } else if (!formData.audio_url) {
        // Audio was removed, clear it
        audioUrl = null;
      }

      // Trim and Title Case name fields before persisting
      const toTitleCase = (s: string) =>
        s
          .trim()
          .replace(/\s+/g, " ")
          .replace(/(^|\s)(\S)/g, (_m, s, c) => s + c.toUpperCase());
      // Preserve newlines (e.g. multi-line custom family text) by title-casing per line
      const toTitleCaseMultiline = (s: string) =>
        s
          .replace(/[ \t]+/g, " ")
          .split("\n")
          .map((line) => line.trim().replace(/(^|\s)(\S)/g, (_m, s, c) => s + c.toUpperCase()))
          .join("\n")
          .replace(/^\n+|\n+$/g, "");
      formData.groom_name = toTitleCase(formData.groom_name);
      formData.bride_name = toTitleCase(formData.bride_name);
      const familyCaser = familyNameFormat === "none" ? (s: string) => s : toTitleCase;
      formData.groom_family = formData.groom_family ? familyCaser(formData.groom_family) : formData.groom_family;
      formData.bride_family = formData.bride_family ? familyCaser(formData.bride_family) : formData.bride_family;

      const baseSlug = formData.slug || generateSlug(formData.groom_name, formData.bride_name);
      const slug = await ensureUniqueSlug(baseSlug, id);

      // Build field_customizations with Aura quote/reference if applicable
      const rawFc = (formData as any).field_customizations;
      const existingCustomizations = typeof rawFc === "string" ? JSON.parse(rawFc || "{}") : rawFc || {};
      let fieldCustomizations: any = isAuraTemplate
        ? {
            ...existingCustomizations,
            "bible-verse": { text: auraQuote },
            "bible-verse-reference": { text: auraReference },
          }
        : { ...existingCustomizations };
      fieldCustomizations.family_name_format = familyNameFormat;
      if (giftMessage.trim()) {
        fieldCustomizations.gift_message = giftMessage.trim();
      } else {
        delete fieldCustomizations.gift_message;
      }
      if (template === "etoile-carousel") {
        fieldCustomizations.hide_our_moments = hideOurMoments;
      }

      // Save Arabic translations if enabled
      if (arabicEnabled) {
        // Remap custom section uid keys to stable DB keys (custom_1, custom_2, ...)
        const remappedArabic: Record<string, string> = {};
        const uidToDbType = new Map<string, string>();
        customSections.slice(0, MAX_CUSTOM_SECTIONS).forEach((s, idx) => {
          uidToDbType.set(s.uid, `custom_${idx + 1}`);
        });
        Object.entries(arabicFields).forEach(([key, value]) => {
          if (!value) return;
          const titleMatch = key.match(/^custom_title_(.+)$/);
          const locMatch = key.match(/^custom_location_(.+)$/);
          const noteMatch = key.match(/^custom_note_(.+)$/);
          if (titleMatch && uidToDbType.has(titleMatch[1])) {
            remappedArabic[`custom_title_${uidToDbType.get(titleMatch[1])}`] = value;
          } else if (locMatch && uidToDbType.has(locMatch[1])) {
            remappedArabic[`custom_location_${uidToDbType.get(locMatch[1])}`] = value;
          } else if (noteMatch && uidToDbType.has(noteMatch[1])) {
            remappedArabic[`custom_note_${uidToDbType.get(noteMatch[1])}`] = value;
          } else if (!titleMatch && !locMatch && !noteMatch) {
            remappedArabic[key] = value;
          }
        });
        fieldCustomizations = { ...fieldCustomizations, arabic: remappedArabic };
        if (enableArabicOnly) {
          fieldCustomizations.arabic_only = true;
        } else {
          delete fieldCustomizations.arabic_only;
        }
      } else {
        // Remove arabic keys if disabled
        const { arabic, arabic_only, ...rest } = fieldCustomizations;
        fieldCustomizations = rest;
      }

      let weddingId = id;

      if (id) {
        const { error } = await supabase
          .from("weddings")
          .update({
            ...formData,
            slug,
            main_picture_url: imageUrl,
            video_url: videoUrl,
            video_poster_url: videoPosterUrl || null,
            lumiere_ending_image_url: lumiereEndingUrl || null,
            aura_ending_image_url: auraEndingUrl || null,
            verite_ending_image_url: veriteEndingUrl || null,
            audio_url: audioUrl,
            audio_start_time: audioUrl ? audioTrimSettings?.startTime || 0 : null,
            audio_end_time: audioUrl ? audioTrimSettings?.endTime || 0 : null,
            field_customizations: fieldCustomizations,
          })
          .eq("id", id);

        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("weddings")
          .insert([
            {
              ...formData,
              slug,
              main_picture_url: imageUrl,
              video_url: videoUrl,
              video_poster_url: videoPosterUrl || null,
              lumiere_ending_image_url: lumiereEndingUrl || null,
              aura_ending_image_url: auraEndingUrl || null,
              verite_ending_image_url: veriteEndingUrl || null,
              audio_url: audioUrl,
              audio_start_time: audioTrimSettings?.startTime || 0,
              audio_end_time: audioTrimSettings?.endTime || 0,
              field_customizations: fieldCustomizations,
              user_id: user.id,
            },
          ])
          .select()
          .single();

        if (error) throw error;
        weddingId = data.id;
        setCreatedWeddingId(data.id);
        setFormData({
          ...formData,
          slug: data.slug,
          main_picture_url: imageUrl,
          video_url: videoUrl,
          video_poster_url: videoPosterUrl,
          lumiere_ending_image_url: lumiereEndingUrl,
          aura_ending_image_url: auraEndingUrl,
          verite_ending_image_url: veriteEndingUrl,
          audio_url: audioUrl,
          audio_start_time: audioTrimSettings?.startTime || 0,
          audio_end_time: audioTrimSettings?.endTime || 0,
        });
      }
      // Upload social preview image to invitation-images bucket for link previews (WhatsApp, Facebook, etc.)
      const finalSlug = slug;
      if (socialPreviewFile) {
        // User uploaded a dedicated social preview image — compress to ≤300KB for WhatsApp, store as main.jpg
        try {
          const compressed = await compressSocialPreview(socialPreviewFile);
          await supabase.storage.from("invitation-images").upload(`invites/${finalSlug}/main.jpg`, compressed, {
            contentType: "image/jpeg",
            upsert: true,
            cacheControl: "0",
          });
          // Sync local state to reflect the saved image so a later "remove" knows it exists in storage
          const { data: pub } = supabase.storage
            .from("invitation-images")
            .getPublicUrl(`invites/${finalSlug}/main.jpg`);
          setSocialPreviewUrl(`${pub.publicUrl}?t=${Date.now()}`);
          setSocialPreviewFile(null);
        } catch (err) {
          console.warn("Social preview upload failed (non-blocking):", err);
        }
      } else if (imageUrl) {
        // Fall back to copying the main wedding photo
        uploadOgImage(imageUrl, finalSlug);
      }

      // Upload gallery images if template supports gallery
      const galleryTemplates = [
        "template2",
        "template4",
        "classic-gallery",
        "elegant-fullscreen",
        "template5",
        "modern-wedding",
        "classic-romance",
        "bible-verse-tabs",
        "lumiere-editorial",
        "etoile-carousel",
        "tresor-swipe",
        "dentelle-lace",
        "envelope-ivory",
        "porcelaine-blue",
        "rideaux-silk",
      ];
      if (galleryTemplates.includes(formData.template_type) && galleryFiles.length > 0) {
        // Get the highest image_order to append new images
        const { data: maxOrderData } = await supabase
          .from("gallery_images")
          .select("image_order")
          .eq("wedding_id", weddingId)
          .order("image_order", { ascending: false })
          .limit(1)
          .maybeSingle();

        const startingOrder = (maxOrderData?.image_order || 0) + 1;

        const galleryUrls = await Promise.all(
          galleryFiles.map(async (file, index) => {
            // Files are already compressed at selection; re-run is a no-op for small files.
            const compressed = await compressImage(file, GALLERY_COMPRESS_OPTS).catch(() => file);
            return uploadImage(compressed, user.id, index);
          }),
        );

        const galleryInserts = galleryUrls.map((url, index) => ({
          wedding_id: weddingId,
          image_url: url,
          image_order: startingOrder + index,
          position_y: Math.min(100, Math.max(0, galleryFilePositions[index] ?? 50)),
        }));

        const { error: galleryError } = await supabase.from("gallery_images").insert(galleryInserts);

        if (galleryError) throw galleryError;
      }

      // Upload Grace featured image (single image for gallery section)
      if (formData.template_type === "video-cinematic" || formData.template_type === "template6") {
        if (graceFeaturedFile) {
          // Remove existing gallery images for Grace (only 1 allowed)
          if (id) {
            await supabase.from("gallery_images").delete().eq("wedding_id", weddingId);
          }
          const compressedFeatured = await compressImage(graceFeaturedFile);
          const featuredUrl = await uploadImage(compressedFeatured, user.id);
          const { error: featuredError } = await supabase.from("gallery_images").insert({
            wedding_id: weddingId,
            image_url: featuredUrl,
            image_order: 1,
            position_y: graceFeaturedPositionY,
          });
          if (featuredError) throw featuredError;
        } else if (id && existingGalleryImages.length > 0) {
          // Update position only when image is unchanged
          await supabase
            .from("gallery_images")
            .update({ position_y: graceFeaturedPositionY })
            .eq("id", existingGalleryImages[0].id);
        }
      }

      // Save locations
      if (id) {
        // Delete existing locations
        await supabase.from("wedding_locations").delete().eq("wedding_id", weddingId);
      }

      const locationInserts: any[] = [];
      if (locations.ceremony_location || locations.ceremony_time || locations.ceremony_location_link) {
        locationInserts.push({
          wedding_id: weddingId,
          type: "ceremony",
          location_name: locations.ceremony_location,
          time: locations.ceremony_time,
          location_link: locations.ceremony_location_link,
          icon: locations.ceremony_icon,
          note: locations.ceremony_note || null,
        });
      }
      if (locations.venue_location || locations.venue_time || locations.venue_location_link) {
        locationInserts.push({
          wedding_id: weddingId,
          type: "venue",
          location_name: locations.venue_location,
          time: locations.venue_time,
          location_link: locations.venue_location_link,
          icon: locations.venue_icon,
          note: locations.venue_note || null,
        });
      }
      if (showsWelcomeDrinkField && locations.welcome_drink_time) {
        locationInserts.push({
          wedding_id: weddingId,
          type: "welcome_drink",
          location_name: locations.venue_location,
          time: locations.welcome_drink_time,
          location_link: locations.venue_location_link,
          icon: locations.welcome_drink_icon || "asset:cheers",
          note: locations.welcome_drink_note || null,
        });
      }

      // Custom sections (available on all templates). Track uid -> DB type for ordering.
      const customUidToType = new Map<string, string>();
      customSections.slice(0, MAX_CUSTOM_SECTIONS).forEach((s, idx) => {
        const hasContent = s.title || s.location_name || s.time || s.location_link;
        if (!hasContent) return;
        const dbType = `custom_${idx + 1}`;
        customUidToType.set(s.uid, dbType);
        locationInserts.push({
          wedding_id: weddingId,
          type: dbType,
          location_name: s.location_name,
          time: s.time || null,
          location_link: s.location_link,
          icon: s.icon || "solar:confetti-bold",
          custom_title: s.title || null,
          note: s.note || null,
        });
      });

      // Apply user-defined display_order from timelineOrder.
      // timelineOrder uses "ceremony" / "welcome_drink" / "venue" / <custom uid>.
      // We translate uid -> DB type to find the corresponding row.
      const typeToOrder = new Map<string, number>();
      timelineOrder.forEach((key, i) => {
        const dbType = customUidToType.get(key) ?? key;
        typeToOrder.set(dbType, i);
      });
      locationInserts.forEach((row: any) => {
        row.display_order = typeToOrder.get(row.type) ?? 999;
      });

      if (locationInserts.length > 0) {
        const { error: locError } = await supabase.from("wedding_locations").insert(locationInserts);
        if (locError) throw locError;
      }

      // Save gift cards
      if (id) {
        // Delete existing gift cards
        await supabase.from("gift_cards").delete().eq("wedding_id", weddingId);
      }

      const validCards = giftCards.filter((card) => card.card_name && card.card_number);
      if (validCards.length > 0) {
        // Upload card icons if any
        const cardInserts = await Promise.all(
          validCards.map(async (card, index) => {
            return {
              wedding_id: weddingId,
              card_name: card.card_name,
              card_number: card.card_number,
              logo_url: card.logo_url || null,
              card_order: index + 1,
            };
          }),
        );

        const { error: cardError } = await supabase.from("gift_cards").insert(cardInserts);
        if (cardError) throw cardError;
      }

      toast({ title: id ? "Wedding updated successfully!" : "Wedding created successfully!" });

      // Clear gallery files after successful save
      setGalleryFiles([]);
      setGalleryPreviews([]);

      // Navigate to My Events page
      navigate("/dashboard/my-events");
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setUploading(false);
    }
  };

  if (id && !initialLoaded) {
    return (
      <div className="min-h-screen bg-gradient-soft flex items-center justify-center">
        <div className="text-sm text-muted-foreground">Loading…</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-soft py-4 sm:py-8 px-3 sm:px-4">
      <div className="max-w-2xl mx-auto">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-3 sm:mb-4 -ml-1">
          <ArrowLeft className="w-4 h-4 mr-2" />
          {cameFromMyEvents ? "My Events" : "Dashboard"}
        </Button>



        <Card className="shadow-elegant overflow-hidden">
          <CardHeader className="px-4 sm:px-6 pt-5 sm:pt-6 pb-2 sm:pb-4">
            <CardTitle className="text-2xl sm:text-3xl font-serif">
              {id ? "Edit Wedding" : "Create Wedding Invitation"}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 sm:px-6">
            <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6">
              {/* Enable Arabic Toggle */}
              <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/30">
                <div className="flex items-center gap-2">
                  <Languages className="w-4 h-4 text-muted-foreground" />
                  <Label htmlFor="enable-arabic" className="text-sm font-medium cursor-pointer">
                    Enable Arabic
                  </Label>
                </div>
                <Switch id="enable-arabic" checked={enableArabic} onCheckedChange={handleEnableArabic} />
              </div>

              {/* Enable Only Arabic Language Toggle */}
              <div className="flex items-start justify-between gap-3 p-3 rounded-lg border bg-muted/30">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Languages className="w-4 h-4 text-muted-foreground" />
                    <Label htmlFor="enable-arabic-only" className="text-sm font-medium cursor-pointer">
                      Enable Only Arabic Language
                    </Label>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Renders the invitation in Arabic only. The English/Arabic toggle is hidden for guests.
                  </p>
                </div>
                <Switch
                  id="enable-arabic-only"
                  checked={enableArabicOnly}
                  onCheckedChange={handleEnableArabicOnly}
                />
              </div>



              {/* Share Your Love & Wishes Toggle */}
              <div className="flex items-start justify-between gap-3 p-3 rounded-lg border bg-muted/30">
                <div className="flex-1 min-w-0">
                  <Label htmlFor="enable-wishes" className="text-sm font-medium cursor-pointer">
                    Enable "Share Your Love & Wishes"
                  </Label>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Adds an optional message field to the RSVP. Messages are emailed to you when guests confirm.
                  </p>
                </div>
                <Switch
                  id="enable-wishes"
                  checked={!!formData.wishes_enabled}
                  onCheckedChange={(checked) => setFormData({ ...formData, wishes_enabled: checked })}
                />
              </div>

              {formData.wishes_enabled && (
                <div className="space-y-1.5 p-3 rounded-lg border bg-muted/20">
                  <Label className="text-sm font-medium">
                    RSVP Notification Email(s) *
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Guest RSVPs and their wishes will be sent to these addresses.
                  </p>
                  <NotificationEmailsField
                    value={formData.notification_email || ""}
                    onChange={(v) => setFormData({ ...formData, notification_email: v })}
                  />
                </div>
              )}

              {/* RSVP subtitle — message shown under "Join Our Celebration" */}
              <div className="space-y-1.5 p-3 rounded-lg border bg-muted/20">
                <Label htmlFor="rsvp_subtitle" className="text-sm font-medium">
                  RSVP Subtitle (optional)
                </Label>
                <p className="text-xs text-muted-foreground">
                  The short message shown under "Join Our Celebration" on your invitation. Leave empty to use the
                  default text.
                </p>
                <Textarea
                  id="rsvp_subtitle"
                  value={(formData as any).rsvp_subtitle || ""}
                  onChange={(e) => {
                    setFormData({ ...formData, rsvp_subtitle: e.target.value } as any);
                    if (arabicEnabled) debouncedTranslate("rsvp_subtitle", e.target.value);
                  }}
                  rows={3}
                  maxLength={300}
                  placeholder="Please let us know if you can join us on our special day. Your presence would mean the world to us."
                  className="min-h-[72px] text-base sm:text-sm"
                />
                {arabicEnabled && (
                  <div className="space-y-1 mt-2">
                    <Label className="text-xs text-muted-foreground">عنوان فرعي للحضور (Arabic)</Label>
                    <Textarea
                      value={arabicFields.rsvp_subtitle || ""}
                      onChange={(e) => setArabicFields((prev) => ({ ...prev, rsvp_subtitle: e.target.value }))}
                      dir="rtl"
                      rows={3}
                      className="min-h-[72px] text-right font-arabic"
                      placeholder={translatingFields.rsvp_subtitle ? "Translating..." : ""}
                      disabled={translatingFields.rsvp_subtitle}
                    />
                  </div>
                )}
              </div>

              {/* Envelope Animation Toggle hidden */}



              {/* Typography customizer (works on every template, with per-template defaults) */}
              <FontCustomizer
                value={(formData.template_fonts as TemplateFonts) || {}}
                onChange={(next) => setFormData({ ...formData, template_fonts: next as Record<string, string> })}
                defaults={templateFontDefaults}
              />

              {/* Couple Names */}
              <div className="space-y-4 sm:space-y-0 sm:grid sm:grid-cols-2 sm:gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="groom_name" className="text-sm font-medium">
                    Groom Name *
                  </Label>
                  <Input
                    id="groom_name"
                    value={formData.groom_name}
                    onChange={(e) => {
                      const sanitized = e.target.value.replace(/^\s+/, "");
                      setFormData({ ...formData, groom_name: sanitized });
                      if (arabicEnabled) debouncedTranslate("groom_name", sanitized);
                    }}
                    required
                    disabled={!!id}
                    className="h-11 sm:h-10"
                  />
                  {id && <p className="text-xs text-muted-foreground">This field cannot be edited</p>}
                  {arabicEnabled && (
                    <div className="space-y-1 mt-2">
                      <Label className="text-xs text-muted-foreground">اسم العريس (Arabic)</Label>
                      <Input
                        value={arabicFields.groom_name}
                        onChange={(e) => setArabicFields((prev) => ({ ...prev, groom_name: e.target.value }))}
                        dir="rtl"
                        className="h-10 text-right font-arabic"
                        placeholder={translatingFields.groom_name ? "Translating..." : ""}
                        disabled={translatingFields.groom_name}
                      />
                    </div>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bride_name" className="text-sm font-medium">
                    Bride Name *
                  </Label>
                  <Input
                    id="bride_name"
                    value={formData.bride_name}
                    onChange={(e) => {
                      const sanitized = e.target.value.replace(/^\s+/, "");
                      setFormData({ ...formData, bride_name: sanitized });
                      if (arabicEnabled) debouncedTranslate("bride_name", sanitized);
                    }}
                    required
                    disabled={!!id}
                    className="h-11 sm:h-10"
                  />
                  {id && <p className="text-xs text-muted-foreground">This field cannot be edited</p>}
                  {arabicEnabled && (
                    <div className="space-y-1 mt-2">
                      <Label className="text-xs text-muted-foreground">اسم العروس (Arabic)</Label>
                      <Input
                        value={arabicFields.bride_name}
                        onChange={(e) => setArabicFields((prev) => ({ ...prev, bride_name: e.target.value }))}
                        dir="rtl"
                        className="h-10 text-right font-arabic"
                        placeholder={translatingFields.bride_name ? "Translating..." : ""}
                        disabled={translatingFields.bride_name}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Family Name Display Format */}
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Family Name Display Format</Label>
                <Select value={familyNameFormat} onValueChange={(v) => setFamilyNameFormat(v as any)}>
                  <SelectTrigger className="h-11 sm:h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="family">Family Name</SelectItem>
                    <SelectItem value="mr_mrs">Mr. &amp; Mrs.</SelectItem>
                    <SelectItem value="none">None (custom)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {familyNameFormat === "family" &&
                    "Shows \"[Groom's Family] Family\" and \"[Bride's Family] Family\" in the template."}
                  {familyNameFormat === "mr_mrs" &&
                    "Shows \"Mr. & Mrs. [Groom's Family]\" and \"Mr. & Mrs. [Bride's Family]\" in the template."}
                  {familyNameFormat === "none" &&
                    "Shows exactly what you write in the fields below — no extra text added."}
                </p>
              </div>

              {/* Family Names */}
              <div className="space-y-4 sm:space-y-0 sm:grid sm:grid-cols-2 sm:gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="groom_family" className="text-sm font-medium">
                    Groom's Family *
                  </Label>
                  {familyNameFormat === "none" ? (
                    <Textarea
                      id="groom_family"
                      required
                      value={formData.groom_family}
                      onChange={(e) => {
                        setFormData({ ...formData, groom_family: e.target.value });
                        if (arabicEnabled) debouncedTranslate("groom_family", e.target.value);
                      }}
                      rows={3}
                      className="min-h-[88px]"
                    />
                  ) : (
                    <Input
                      id="groom_family"
                      required
                      value={formData.groom_family}
                      onChange={(e) => {
                        setFormData({ ...formData, groom_family: e.target.value });
                        if (arabicEnabled) debouncedTranslate("groom_family", e.target.value);
                      }}
                      className="h-11 sm:h-10"
                    />
                  )}
                  {arabicEnabled && (
                    <div className="space-y-1 mt-2">
                      <Label className="text-xs text-muted-foreground">عائلة العريس (Arabic)</Label>
                      {familyNameFormat === "none" ? (
                        <Textarea
                          value={arabicFields.groom_family}
                          onChange={(e) => setArabicFields((prev) => ({ ...prev, groom_family: e.target.value }))}
                          dir="rtl"
                          rows={3}
                          className="min-h-[88px] text-right font-arabic"
                          placeholder={translatingFields.groom_family ? "Translating..." : ""}
                          disabled={translatingFields.groom_family}
                        />
                      ) : (
                        <Input
                          value={arabicFields.groom_family}
                          onChange={(e) => setArabicFields((prev) => ({ ...prev, groom_family: e.target.value }))}
                          dir="rtl"
                          className="h-10 text-right font-arabic"
                          placeholder={translatingFields.groom_family ? "Translating..." : ""}
                          disabled={translatingFields.groom_family}
                        />
                      )}
                    </div>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bride_family" className="text-sm font-medium">
                    Bride's Family *
                  </Label>
                  {familyNameFormat === "none" ? (
                    <Textarea
                      id="bride_family"
                      required
                      value={formData.bride_family}
                      onChange={(e) => {
                        setFormData({ ...formData, bride_family: e.target.value });
                        if (arabicEnabled) debouncedTranslate("bride_family", e.target.value);
                      }}
                      rows={3}
                      className="min-h-[88px]"
                    />
                  ) : (
                    <Input
                      id="bride_family"
                      required
                      value={formData.bride_family}
                      onChange={(e) => {
                        setFormData({ ...formData, bride_family: e.target.value });
                        if (arabicEnabled) debouncedTranslate("bride_family", e.target.value);
                      }}
                      className="h-11 sm:h-10"
                    />
                  )}
                  {arabicEnabled && (
                    <div className="space-y-1 mt-2">
                      <Label className="text-xs text-muted-foreground">عائلة العروس (Arabic)</Label>
                      {familyNameFormat === "none" ? (
                        <Textarea
                          value={arabicFields.bride_family}
                          onChange={(e) => setArabicFields((prev) => ({ ...prev, bride_family: e.target.value }))}
                          dir="rtl"
                          rows={3}
                          className="min-h-[88px] text-right font-arabic"
                          placeholder={translatingFields.bride_family ? "Translating..." : ""}
                          disabled={translatingFields.bride_family}
                        />
                      ) : (
                        <Input
                          value={arabicFields.bride_family}
                          onChange={(e) => setArabicFields((prev) => ({ ...prev, bride_family: e.target.value }))}
                          dir="rtl"
                          className="h-10 text-right font-arabic"
                          placeholder={translatingFields.bride_family ? "Translating..." : ""}
                          disabled={translatingFields.bride_family}
                        />
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Dates */}
              <div className="space-y-4 sm:space-y-0 sm:grid sm:grid-cols-2 sm:gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="wedding_date" className="text-sm font-medium">
                    Wedding Date *
                  </Label>
                  <Input
                    id="wedding_date"
                    type="date"
                    value={formData.wedding_date}
                    onChange={(e) => setFormData({ ...formData, wedding_date: e.target.value })}
                    required
                    className="h-11 sm:h-10"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="rsvp_deadline" className="text-sm font-medium">
                    Confirmation Deadline *
                  </Label>
                  <Input
                    id="rsvp_deadline"
                    type="date"
                    value={formData.rsvp_deadline}
                    onChange={(e) => setFormData({ ...formData, rsvp_deadline: e.target.value })}
                    required
                    className="h-11 sm:h-10"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="welcoming_text" className="text-sm font-medium">
                  Intro Text
                </Label>
                <Textarea
                  id="welcoming_text"
                  value={formData.welcoming_text}
                  onChange={(e) => {
                    setFormData({ ...formData, welcoming_text: e.target.value });
                    if (arabicEnabled) debouncedTranslate("welcoming_text", e.target.value);
                  }}
                  rows={2}
                  className="min-h-[60px] text-base sm:text-sm"
                />
                {arabicEnabled && (
                  <div className="space-y-1 mt-2">
                    <Label className="text-xs text-muted-foreground">نص الترحيب (Arabic)</Label>
                    <Textarea
                      value={arabicFields.welcoming_text}
                      onChange={(e) => setArabicFields((prev) => ({ ...prev, welcoming_text: e.target.value }))}
                      dir="rtl"
                      rows={2}
                      className="min-h-[60px] text-right font-arabic"
                      placeholder={translatingFields.welcoming_text ? "Translating..." : ""}
                      disabled={translatingFields.welcoming_text}
                    />
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="main_description" className="text-sm font-medium">
                  Invitation Text
                </Label>
                <Textarea
                  id="main_description"
                  value={formData.main_description}
                  onChange={(e) => {
                    setFormData({ ...formData, main_description: e.target.value });
                    if (arabicEnabled) debouncedTranslate("main_description", e.target.value);
                  }}
                  rows={3}
                  className="min-h-[80px] text-base sm:text-sm"
                />
                {arabicEnabled && (
                  <div className="space-y-1 mt-2">
                    <Label className="text-xs text-muted-foreground">الوصف (Arabic)</Label>
                    <Textarea
                      value={arabicFields.main_description}
                      onChange={(e) => setArabicFields((prev) => ({ ...prev, main_description: e.target.value }))}
                      dir="rtl"
                      rows={3}
                      className="min-h-[80px] text-right font-arabic"
                      placeholder={translatingFields.main_description ? "Translating..." : ""}
                      disabled={translatingFields.main_description}
                    />
                  </div>
                )}
              </div>

              {/* Aura Template: Quote & Reference */}
              {isAuraTemplate && (
                <div className="space-y-4 border-t pt-6">
                  <h3 className="text-lg font-semibold">Quote & Reference</h3>
                  <div className="space-y-2">
                    <Label htmlFor="aura_quote">Quote</Label>
                    <Textarea
                      id="aura_quote"
                      value={auraQuote}
                      onChange={(e) => {
                        setAuraQuote(e.target.value);
                        if (arabicEnabled) debouncedTranslate("aura_quote", e.target.value);
                      }}
                      rows={3}
                      placeholder="Two are better than one..."
                    />
                    {arabicEnabled && (
                      <div className="space-y-1 mt-2">
                        <Label className="text-xs text-muted-foreground">الاقتباس (Arabic)</Label>
                        <Textarea
                          value={arabicFields.aura_quote}
                          onChange={(e) => setArabicFields((prev) => ({ ...prev, aura_quote: e.target.value }))}
                          dir="rtl"
                          rows={3}
                          className="text-right font-arabic"
                          placeholder={translatingFields.aura_quote ? "Translating..." : ""}
                          disabled={translatingFields.aura_quote}
                        />
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="aura_reference">Reference</Label>
                    <Input
                      id="aura_reference"
                      value={auraReference}
                      onChange={(e) => {
                        setAuraReference(e.target.value);
                        if (arabicEnabled) debouncedTranslate("aura_reference", e.target.value);
                      }}
                      placeholder="— Ecclesiastes 4:9-12"
                    />
                    {arabicEnabled && (
                      <div className="space-y-1 mt-2">
                        <Label className="text-xs text-muted-foreground">المرجع (Arabic)</Label>
                        <Input
                          value={arabicFields.aura_reference}
                          onChange={(e) => setArabicFields((prev) => ({ ...prev, aura_reference: e.target.value }))}
                          dir="rtl"
                          className="h-10 text-right font-arabic"
                          placeholder={translatingFields.aura_reference ? "Translating..." : ""}
                          disabled={translatingFields.aura_reference}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* <div className="space-y-2">
                <Label htmlFor="custom_primary_color">Primary Color (Gold Tone)</Label>
                <div className="flex gap-2">
                  <Input
                    id="custom_primary_color"
                    type="color"
                    value={formData.custom_primary_color}
                    onChange={(e) => setFormData({ ...formData, custom_primary_color: e.target.value })}
                    className="w-20 h-10 p-1 cursor-pointer"
                  />
                  <Input
                    type="text"
                    value={formData.custom_primary_color}
                    onChange={(e) => setFormData({ ...formData, custom_primary_color: e.target.value })}
                    placeholder="#E2C497"
                    className="flex-1"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  This color will be used for accents and decorative elements throughout the invitation
                </p>
              </div> */}

              {/* Conditional: Show Video Upload for Video Template, Photo Upload for non-carousel, or nothing for carousel */}
              {isVideoTemplate ? (
                <div className="space-y-2">
                  <Label htmlFor="wedding_video">
                    Upload Video <span className="text-foreground">*</span>
                  </Label>
                  <div className="flex flex-col gap-4">
                    {videoPreview ? (
                      <div className="relative w-full aspect-video rounded-lg overflow-hidden border-2 border-border">
                        <video src={videoPreview} className="w-full h-full object-cover" controls />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute top-2 right-2"
                          onClick={removeVideo}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ) : (
                      <label
                        htmlFor="wedding_video"
                        className="flex flex-col items-center justify-center w-full aspect-video border-2 border-dashed border-border rounded-lg cursor-pointer bg-muted/20 hover:bg-muted/40 transition-colors"
                      >
                        <Upload className="w-12 h-12 mb-2 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">Click to upload video</span>
                        <span className="text-xs text-muted-foreground mt-1">MP4, MOV — up to 15 MB</span>
                      </label>
                    )}
                    <Input
                      id="wedding_video"
                      type="file"
                      accept="video/*"
                      onChange={handleVideoChange}
                      className="hidden"
                    />
                  </div>
                </div>
              ) : template !== "etoile-carousel" && template !== "tresor-swipe" && template !== "dentelle-lace" ? (
                <div className="space-y-2">
                  <Label htmlFor="main_picture">
                    Main Wedding Photo
                    {template === "envelope-ivory" || template === "porcelaine-blue" || template === "rideaux-silk" ? (
                      <span className="text-muted-foreground font-normal"> (optional)</span>
                    ) : (
                      !isAuraTemplate && <span className="text-foreground"> *</span>
                    )}
                  </Label>
                  {template === "envelope-ivory" && (
                    <p className="text-xs text-muted-foreground">
                      Shown in the oval frame that rises out of the envelope and in &ldquo;Our Story&rdquo;. Without it, the first gallery photo is used.
                    </p>
                  )}
                  {template === "porcelaine-blue" && (
                    <p className="text-xs text-muted-foreground">
                      Shown in the porcelain plate in &ldquo;Our Story&rdquo;. Without it, the first gallery photo is used.
                    </p>
                  )}
                  {template === "rideaux-silk" && (
                    <p className="text-xs text-muted-foreground">
                      Shown in the arched window behind the voile in &ldquo;Our Story&rdquo;. Without it, the first gallery photo is used.
                    </p>
                  )}
                  <div className="flex flex-col gap-4">
                    {imagePreview ? (
                      <>
                        <div className="relative w-full max-w-sm mx-auto aspect-[3/4] rounded-lg overflow-hidden border-2 border-border bg-muted">
                          <img
                            ref={mainImgRef}
                            src={imagePreview}
                            alt="Wedding preview"
                            loading="lazy"
                            className="w-full h-full object-cover"
                            style={{
                              objectPosition: `50% ${Math.min(100, Math.max(0, (formData as any).main_picture_position_y ?? 50))}%`,
                            }}
                          />
                          <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            className="absolute top-2 right-2"
                            onClick={removeImage}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                        <MainPhotoPositionSlider
                          imageUrl={imagePreview}
                          value={Math.min(100, Math.max(0, (formData as any).main_picture_position_y ?? 50))}
                          onChange={(v) => setFormData({ ...formData, main_picture_position_y: v } as any)}
                          imageRef={mainImgRef}
                          showHelperText
                        />
                      </>
                    ) : (
                      <label
                        htmlFor="main_picture"
                        className="flex flex-col items-center justify-center w-full aspect-video border-2 border-dashed border-border rounded-lg cursor-pointer bg-muted/20 hover:bg-muted/40 transition-colors"
                      >
                        <Upload className="w-12 h-12 mb-2 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">Click to upload image</span>
                        <span className="text-xs text-muted-foreground mt-1">PNG, JPG up to 10MB</span>
                      </label>
                    )}
                    <Input
                      id="main_picture"
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                  </div>
                </div>
              ) : null}

              {/* Lumière Ending Image (shown between RSVP and footer in template) */}
              {isLumiereTemplate && (
                <div className="space-y-2">
                  <Label htmlFor="lumiere_ending_image">Ending Image</Label>
                  <p className="text-sm text-muted-foreground mb-2">
                    Shown right before the footer, as a final closing image for your guests.
                  </p>
                  <div className="flex flex-col gap-4">
                    {lumiereEndingPreview ? (
                      <div className="relative w-full max-w-sm mx-auto aspect-[3/4] rounded-lg overflow-hidden border-2 border-border bg-muted">
                        <img
                          src={lumiereEndingPreview}
                          alt="Lumière ending preview"
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute top-2 right-2"
                          onClick={removeLumiereEnding}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ) : (
                      <label
                        htmlFor="lumiere_ending_image"
                        className="flex flex-col items-center justify-center w-full aspect-video border-2 border-dashed border-border rounded-lg cursor-pointer bg-muted/20 hover:bg-muted/40 transition-colors"
                      >
                        <Upload className="w-12 h-12 mb-2 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">Click to upload ending image</span>
                        <span className="text-xs text-muted-foreground mt-1">PNG, JPG up to 10MB</span>
                      </label>
                    )}
                    <Input
                      id="lumiere_ending_image"
                      type="file"
                      accept="image/*"
                      onChange={handleLumiereEndingChange}
                      className="hidden"
                    />
                  </div>
                </div>
              )}

              {/* Dorée (Aura) Ending Image (shown below the Gifts section in the template) */}
              {isDoreeTemplate && (
                <div className="space-y-2">
                  <Label htmlFor="aura_ending_image">Ending Image</Label>
                  <p className="text-sm text-muted-foreground mb-2">
                    Shown below the gifts section, as a final closing image for your guests.
                  </p>
                  <div className="flex flex-col gap-4">
                    {auraEndingPreview ? (
                      <div className="relative w-full max-w-sm mx-auto aspect-[3/4] rounded-lg overflow-hidden border-2 border-border bg-muted">
                        <img
                          src={auraEndingPreview}
                          alt="Dorée ending preview"
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute top-2 right-2"
                          onClick={removeAuraEnding}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ) : (
                      <label
                        htmlFor="aura_ending_image"
                        className="flex flex-col items-center justify-center w-full aspect-video border-2 border-dashed border-border rounded-lg cursor-pointer bg-muted/20 hover:bg-muted/40 transition-colors"
                      >
                        <Upload className="w-12 h-12 mb-2 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">Click to upload ending image</span>
                        <span className="text-xs text-muted-foreground mt-1">PNG, JPG up to 10MB</span>
                      </label>
                    )}
                    <Input
                      id="aura_ending_image"
                      type="file"
                      accept="image/*"
                      onChange={handleAuraEndingChange}
                      className="hidden"
                    />
                  </div>
                </div>
              )}

              {/* Vérité Ending Image (shown below the Wedding Events section in the template) */}
              {isVeriteTemplate && (
                <div className="space-y-2">
                  <Label htmlFor="verite_ending_image">Ending Image *</Label>
                  <p className="text-sm text-muted-foreground mb-2">
                    Shown below the Wedding Events section, as a closing image for your guests.
                  </p>
                  <div className="flex flex-col gap-4">
                    {veriteEndingPreview ? (
                      <div className="relative w-full max-w-sm mx-auto aspect-[3/4] rounded-lg overflow-hidden border-2 border-border bg-muted">
                        <img
                          src={veriteEndingPreview}
                          alt="Vérité ending preview"
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute top-2 right-2"
                          onClick={removeVeriteEnding}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ) : (
                      <label
                        htmlFor="verite_ending_image"
                        className="flex flex-col items-center justify-center w-full aspect-video border-2 border-dashed border-border rounded-lg cursor-pointer bg-muted/20 hover:bg-muted/40 transition-colors"
                      >
                        <Upload className="w-12 h-12 mb-2 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">Click to upload ending image</span>
                        <span className="text-xs text-muted-foreground mt-1">PNG, JPG up to 10MB</span>
                      </label>
                    )}
                    <Input
                      id="verite_ending_image"
                      type="file"
                      accept="image/*"
                      onChange={handleVeriteEndingChange}
                      className="hidden"
                    />
                  </div>
                </div>
              )}


              {/* Audio Trim Field */}
              <AudioTrimField
                key={`audio-${id}-${formData.audio_url}`}
                onAudioTrimmed={(blob, startTime, endTime) => {
                  setAudioFile(blob);
                  setAudioTrimSettings({ startTime, endTime });
                }}
                onAudioRemoved={() => {
                  setAudioFile(null);
                  setAudioTrimSettings(null);
                  setFormData({ ...formData, audio_url: "" });
                }}
                initialAudioUrl={formData.audio_url}
                initialStartTime={formData.audio_start_time}
                initialEndTime={formData.audio_end_time}
              />

              {/* Grace Featured Image */}
              {isGraceTemplate && (
                <div className="space-y-2">
                  <Label htmlFor="grace_featured">
                    Featured Image <span className="text-foreground">*</span>
                  </Label>
                  <p className="text-sm text-muted-foreground mb-2">
                    This image will be displayed as a full-width photo in your invitation
                  </p>
                  {graceFeaturedPreview ? (
                    <>
                      <div className="relative w-full max-w-sm mx-auto aspect-[3/4] rounded-lg overflow-hidden border-2 border-border bg-muted">
                        <img
                          ref={graceFeaturedImgRef}
                          src={graceFeaturedPreview}
                          alt="Featured"
                          loading="lazy"
                          className="w-full h-full object-cover"
                          style={{
                            objectPosition: `50% ${Math.min(100, Math.max(0, graceFeaturedPositionY))}%`,
                          }}
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute top-2 right-2"
                          onClick={() => {
                            setGraceFeaturedFile(null);
                            setGraceFeaturedPreview("");
                            setGraceFeaturedPositionY(50);
                            // Also remove existing gallery image if editing
                            if (id && existingGalleryImages.length > 0) {
                              removeExistingGalleryImage(existingGalleryImages[0].id);
                            }
                          }}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                      <MainPhotoPositionSlider
                        imageUrl={graceFeaturedPreview}
                        value={graceFeaturedPositionY}
                        onChange={setGraceFeaturedPositionY}
                        imageRef={graceFeaturedImgRef}
                        showHelperText
                      />
                    </>
                  ) : (
                    <label
                      htmlFor="grace_featured"
                      className="flex flex-col items-center justify-center w-full aspect-video border-2 border-dashed border-border rounded-lg cursor-pointer bg-muted/20 hover:bg-muted/40 transition-colors"
                    >
                      <Upload className="w-12 h-12 mb-2 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">Click to upload featured image</span>
                      <span className="text-xs text-muted-foreground mt-1">PNG, JPG up to 10MB</span>
                    </label>
                  )}
                  <Input
                    id="grace_featured"
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setGraceFeaturedFile(file);
                        const reader = new FileReader();
                        reader.onloadend = () => setGraceFeaturedPreview(reader.result as string);
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="hidden"
                  />
                </div>
              )}

              {/* Location Fields */}
              <div className="space-y-4 sm:space-y-6 border-t pt-5 sm:pt-6">
                <h3 className="text-base sm:text-lg font-semibold">Event Locations</h3>

                {/* Ceremony Section */}
                {showCeremony && (
                <Collapsible open={!!openLocationCards.ceremony} onOpenChange={() => toggleLocationCard("ceremony")}>
                  <Card className="border shadow-sm">
                    <CardHeader className="px-3 sm:px-6 py-3 sm:py-4 flex-row items-center justify-between space-y-0">
                      <CollapsibleTrigger asChild>
                        <button
                          type="button"
                          className="flex flex-1 items-center gap-2 text-left group"
                          aria-label="Toggle Ceremony Details"
                          aria-expanded={!!openLocationCards.ceremony}
                        >
                          <ChevronDown
                            className={`w-5 h-5 text-muted-foreground transition-transform shrink-0 ${
                              openLocationCards.ceremony ? "" : "-rotate-90"
                            }`}
                            aria-hidden="true"
                          />
                          <CardTitle className="text-lg sm:text-xl">Ceremony Details</CardTitle>
                        </button>
                      </CollapsibleTrigger>
                      <TimelineOrderControls orderKey="ceremony" />
                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowCeremony(false);
                            setLocations({
                              ...locations,
                              ceremony_location: "",
                              ceremony_time: "",
                              ceremony_location_link: "",
                              ceremony_icon: "material-symbols:church-rounded",
                            });
                            if (arabicEnabled) {
                              setArabicFields((prev) => ({ ...prev, ceremony_location: "" }));
                            }
                            setOpenLocationCards((prev) => ({ ...prev, ceremony: false }));
                          }}
                          aria-label="Remove ceremony details"
                          title="Remove"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardHeader>
                    <CollapsibleContent>
                      <CardContent className="space-y-3 sm:space-y-4 px-3 sm:px-6 pb-4 sm:pb-6">
                        <div className="space-y-3 sm:space-y-0 sm:grid sm:grid-cols-2 sm:gap-4">
                          <div className="space-y-1.5">
                            <Label htmlFor="ceremony_location">Location Name *</Label>
                            <Input
                              id="ceremony_location"
                              value={locations.ceremony_location}
                              onChange={(e) => {
                                setLocations({ ...locations, ceremony_location: e.target.value });
                                if (arabicEnabled) debouncedTranslate("ceremony_location", e.target.value);
                              }}
                              placeholder="Church or venue name"
                              required
                              className="h-11 sm:h-10"
                            />
                            {arabicEnabled && (
                              <div className="space-y-1 mt-2">
                                <Label className="text-xs text-muted-foreground">اسم موقع الحفل (Arabic)</Label>
                                <Input
                                  value={arabicFields.ceremony_location}
                                  onChange={(e) =>
                                    setArabicFields((prev) => ({ ...prev, ceremony_location: e.target.value }))
                                  }
                                  dir="rtl"
                                  className="h-10 text-right font-arabic"
                                  placeholder={translatingFields.ceremony_location ? "Translating..." : ""}
                                  disabled={translatingFields.ceremony_location}
                                />
                              </div>
                            )}
                          </div>
                          <div className="space-y-1.5">
                            <Label htmlFor="ceremony_time">Time</Label>
                            <div className="relative">
                              <Input
                                id="ceremony_time"
                                type="time"
                                value={locations.ceremony_time}
                                onChange={(e) => setLocations({ ...locations, ceremony_time: e.target.value })}
                                className="h-11 sm:h-10 pr-10"
                              />
                              {locations.ceremony_time && (
                                <button
                                  type="button"
                                  onClick={() => setLocations({ ...locations, ceremony_time: "" })}
                                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                                  aria-label="Remove ceremony time"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground">Optional — clear it to hide the time.</p>
                          </div>

                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="ceremony_location_link">Ceremony Map link</Label>
                          <Input
                            id="ceremony_location_link"
                            value={locations.ceremony_location_link}
                            onChange={(e) => setLocations({ ...locations, ceremony_location_link: e.target.value })}
                            placeholder="https://maps.google.com/..."
                            type="url"
                            className="h-11 sm:h-10 text-sm"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Icon</Label>
                          <Select
                            value={locations.ceremony_icon}
                            onValueChange={(value) => setLocations({ ...locations, ceremony_icon: value })}
                          >
                            <SelectTrigger className="h-11 sm:h-10">
                              <SelectValue>
                                <span className="flex items-center gap-2">
                                  <RenderIcon icon={locations.ceremony_icon} className="w-5 h-5" />
                                  {LOCATION_ICON_OPTIONS.find((o) => o.value === locations.ceremony_icon)?.label}
                                </span>
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              {LOCATION_ICON_OPTIONS.map((opt) => (
                                <SelectItem key={opt.value} value={opt.value}>
                                  <span className="flex items-center gap-2">
                                    <RenderIcon icon={opt.value} className="w-5 h-5" />
                                    {opt.label}
                                  </span>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="ceremony_note">Add Note (optional)</Label>
                          <Textarea
                            id="ceremony_note"
                            value={locations.ceremony_note}
                            onChange={(e) => {
                              setLocations({ ...locations, ceremony_note: e.target.value });
                              if (arabicEnabled) debouncedTranslate("ceremony_note", e.target.value);
                            }}
                            placeholder="e.g. Dress code, parking info, or any special instructions"
                            maxLength={200}
                            rows={2}
                          />
                          {arabicEnabled && (
                            <div className="space-y-1 mt-2">
                              <Label className="text-xs text-muted-foreground">ملاحظة (Arabic)</Label>
                              <Textarea
                                value={arabicFields.ceremony_note || ""}
                                onChange={(e) => setArabicFields((prev) => ({ ...prev, ceremony_note: e.target.value }))}
                                dir="rtl"
                                rows={2}
                                className="min-h-[60px] text-right font-arabic"
                                placeholder={translatingFields.ceremony_note ? "Translating..." : ""}
                                disabled={translatingFields.ceremony_note}
                              />
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </CollapsibleContent>
                  </Card>
                </Collapsible>
                )}

                {/* Venue Section */}
                {showVenue && (
                <Collapsible open={!!openLocationCards.venue} onOpenChange={() => toggleLocationCard("venue")}>
                  <Card className="border shadow-sm">
                    <CardHeader className="px-3 sm:px-6 py-3 sm:py-4 flex-row items-center justify-between space-y-0">
                      <CollapsibleTrigger asChild>
                        <button
                          type="button"
                          className="flex flex-1 items-center gap-2 text-left group"
                          aria-label="Toggle Venue Details"
                          aria-expanded={!!openLocationCards.venue}
                        >
                          <ChevronDown
                            className={`w-5 h-5 text-muted-foreground transition-transform shrink-0 ${
                              openLocationCards.venue ? "" : "-rotate-90"
                            }`}
                            aria-hidden="true"
                          />
                          <CardTitle className="text-lg sm:text-xl">Venue Details</CardTitle>
                        </button>
                      </CollapsibleTrigger>
                      <TimelineOrderControls orderKey="venue" />
                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowVenue(false);
                            setLocations({
                              ...locations,
                              venue_location: "",
                              venue_time: "",
                              venue_location_link: "",
                              venue_icon: "solar:confetti-bold",
                              welcome_drink_time: "",
                            });
                            if (arabicEnabled) {
                              setArabicFields((prev) => ({ ...prev, venue_location: "" }));
                            }
                            setOpenLocationCards((prev) => ({ ...prev, venue: false }));
                          }}
                          aria-label="Remove venue details"
                          title="Remove"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardHeader>
                    <CollapsibleContent>
                      <CardContent className="space-y-3 sm:space-y-4 px-3 sm:px-6 pb-4 sm:pb-6">
                        <div className="space-y-3 sm:space-y-0 sm:grid sm:grid-cols-2 sm:gap-4">
                          <div className="space-y-1.5">
                            <Label htmlFor="venue_location">Location Name *</Label>
                            <Input
                              id="venue_location"
                              value={locations.venue_location}
                              onChange={(e) => {
                                setLocations({ ...locations, venue_location: e.target.value });
                                if (arabicEnabled) debouncedTranslate("venue_location", e.target.value);
                              }}
                              placeholder="Reception venue name"
                              required
                              className="h-11 sm:h-10"
                            />
                            {arabicEnabled && (
                              <div className="space-y-1 mt-2">
                                <Label className="text-xs text-muted-foreground">اسم مكان الحفل (Arabic)</Label>
                                <Input
                                  value={arabicFields.venue_location || ""}
                                  onChange={(e) =>
                                    setArabicFields((prev) => ({ ...prev, venue_location: e.target.value }))
                                  }
                                  dir="rtl"
                                  className="h-10 text-right font-arabic"
                                  placeholder={translatingFields.venue_location ? "Translating..." : ""}
                                  disabled={translatingFields.venue_location}
                                />
                              </div>
                            )}
                          </div>
                          <div className="space-y-1.5">
                            <Label htmlFor="venue_time">{isAuraTemplate ? "Dinner & Party Time" : "Time"}</Label>
                            <div className="relative">
                              <Input
                                id="venue_time"
                                type="time"
                                value={locations.venue_time}
                                onChange={(e) => setLocations({ ...locations, venue_time: e.target.value })}
                                className="h-11 sm:h-10 pr-10"
                              />
                              {locations.venue_time && (
                                <button
                                  type="button"
                                  onClick={() => setLocations({ ...locations, venue_time: "" })}
                                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                                  aria-label="Remove venue time"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground">Optional — clear it to hide the time.</p>
                          </div>
                        </div>
                        {showsWelcomeDrinkField && (
                          <div className="space-y-1.5 rounded-md border border-dashed border-border/60 p-3">
                            <Label htmlFor="welcome_drink_time">Welcome Drink Time</Label>
                            <div className="relative">
                              <Input
                                id="welcome_drink_time"
                                type="time"
                                value={locations.welcome_drink_time}
                                onChange={(e) => setLocations({ ...locations, welcome_drink_time: e.target.value })}
                                className="h-11 sm:h-10 pr-10"
                              />
                              {locations.welcome_drink_time && (
                                <button
                                  type="button"
                                  onClick={() => setLocations({ ...locations, welcome_drink_time: "" })}
                                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                                  aria-label="Clear welcome drink time"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                            <div className="space-y-1.5 pt-2">
                              <Label>Welcome Drink Icon</Label>
                              <Select
                                value={locations.welcome_drink_icon}
                                onValueChange={(value) => setLocations({ ...locations, welcome_drink_icon: value })}
                              >
                                <SelectTrigger className="h-11 sm:h-10">
                                  <SelectValue>
                                    <span className="flex items-center gap-2">
                                      <RenderIcon icon={locations.welcome_drink_icon} className="w-5 h-5" />
                                      {LOCATION_ICON_OPTIONS.find((o) => o.value === locations.welcome_drink_icon)?.label}
                                    </span>
                                  </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                  {LOCATION_ICON_OPTIONS.map((opt) => (
                                    <SelectItem key={opt.value} value={opt.value}>
                                      <span className="flex items-center gap-2">
                                        <RenderIcon icon={opt.value} className="w-5 h-5" />
                                        {opt.label}
                                      </span>
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-1.5 pt-2">
                              <Label htmlFor="welcome_drink_note">Welcome Drink Note (optional)</Label>
                              <Textarea
                                id="welcome_drink_note"
                                value={locations.welcome_drink_note}
                                onChange={(e) => {
                                  setLocations({ ...locations, welcome_drink_note: e.target.value });
                                  if (arabicEnabled) debouncedTranslate("welcome_drink_note", e.target.value);
                                }}
                                placeholder="e.g. Cocktails on the terrace"
                                maxLength={200}
                                rows={2}
                              />
                              {arabicEnabled && (
                                <div className="space-y-1 mt-2">
                                  <Label className="text-xs text-muted-foreground">ملاحظة (Arabic)</Label>
                                  <Textarea
                                    value={arabicFields.welcome_drink_note || ""}
                                    onChange={(e) => setArabicFields((prev) => ({ ...prev, welcome_drink_note: e.target.value }))}
                                    dir="rtl"
                                    rows={2}
                                    className="min-h-[60px] text-right font-arabic"
                                    placeholder={translatingFields.welcome_drink_note ? "Translating..." : ""}
                                    disabled={translatingFields.welcome_drink_note}
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                        <div className="space-y-1.5">
                          <Label htmlFor="venue_location_link">Venue map link</Label>
                          <Input
                            id="venue_location_link"
                            value={locations.venue_location_link}
                            onChange={(e) => setLocations({ ...locations, venue_location_link: e.target.value })}
                            placeholder="https://maps.google.com/..."
                            type="url"
                            className="h-11 sm:h-10 text-sm"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Icon</Label>
                          <Select
                            value={locations.venue_icon}
                            onValueChange={(value) => setLocations({ ...locations, venue_icon: value })}
                          >
                            <SelectTrigger className="h-11 sm:h-10">
                              <SelectValue>
                                <span className="flex items-center gap-2">
                                  <RenderIcon icon={locations.venue_icon} className="w-5 h-5" />
                                  {LOCATION_ICON_OPTIONS.find((o) => o.value === locations.venue_icon)?.label}
                                </span>
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              {LOCATION_ICON_OPTIONS.map((opt) => (
                                <SelectItem key={opt.value} value={opt.value}>
                                  <span className="flex items-center gap-2">
                                    <RenderIcon icon={opt.value} className="w-5 h-5" />
                                    {opt.label}
                                  </span>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="venue_note">Add Note (optional)</Label>
                          <Textarea
                            id="venue_note"
                            value={locations.venue_note}
                            onChange={(e) => {
                              setLocations({ ...locations, venue_note: e.target.value });
                              if (arabicEnabled) debouncedTranslate("venue_note", e.target.value);
                            }}
                            placeholder="e.g. Dress code, parking info, or any special instructions"
                            maxLength={200}
                            rows={2}
                          />
                          {arabicEnabled && (
                            <div className="space-y-1 mt-2">
                              <Label className="text-xs text-muted-foreground">ملاحظة (Arabic)</Label>
                              <Textarea
                                value={arabicFields.venue_note || ""}
                                onChange={(e) => setArabicFields((prev) => ({ ...prev, venue_note: e.target.value }))}
                                dir="rtl"
                                rows={2}
                                className="min-h-[60px] text-right font-arabic"
                                placeholder={translatingFields.venue_note ? "Translating..." : ""}
                                disabled={translatingFields.venue_note}
                              />
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </CollapsibleContent>
                  </Card>
                </Collapsible>
                )}

                {/* Add-back buttons for removed sections */}
                {(!showCeremony || !showVenue) && (
                  <div className="flex flex-wrap gap-3">
                    {!showCeremony && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setShowCeremony(true);
                          setOpenLocationCards((prev) => ({ ...prev, ceremony: true }));
                        }}
                      >
                        + Add Ceremony Details
                      </Button>
                    )}
                    {!showVenue && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setShowVenue(true);
                          setOpenLocationCards((prev) => ({ ...prev, venue: true }));
                        }}
                      >
                        + Add Venue Details
                      </Button>
                    )}
                  </div>
                )}

                {/* Additional Sections (available on all templates) */}
                {(
                  <Card className="border shadow-sm sm:col-span-2">
                    <CardHeader className="px-3 sm:px-6 py-3 sm:py-4 flex-row items-center justify-between space-y-0">
                      <div>
                        <CardTitle className="text-lg sm:text-xl">Additional Sections</CardTitle>
                        <p className="text-xs text-muted-foreground mt-1">
                          Add up to {MAX_CUSTOM_SECTIONS} more events to your timeline (e.g. Cocktail Hour, After
                          Party).
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={customSections.length >= MAX_CUSTOM_SECTIONS}
                        onClick={() => {
                          const uid = newCustomUid();
                          setCustomSections([
                            ...customSections,
                            {
                              uid,
                              title: "",
                              location_name: "",
                              time: "",
                              location_link: "",
                              icon: "solar:confetti-bold",
                              note: "",
                            },
                          ]);
                          setTimelineOrder((prev) => [...prev, uid]);
                        }}
                      >
                        + Add Section
                      </Button>
                    </CardHeader>
                    <CardContent className="space-y-4 px-3 sm:px-6 pb-4 sm:pb-6">
                      {customSections.length === 0 && (
                        <p className="text-sm text-muted-foreground italic">
                          No additional sections yet. Click "+ Add Section" to add one.
                        </p>
                      )}
                      {customSections.map((section, idx) => {
                        const pos = timelinePosition(section.uid);
                        return (
                          <Collapsible
                            key={section.uid}
                            open={!!openLocationCards[section.uid]}
                            onOpenChange={() => toggleLocationCard(section.uid)}
                          >
                            <Card className="border shadow-sm">
                              <CardHeader className="px-3 sm:px-6 py-3 sm:py-4 flex-row items-center justify-between gap-2 space-y-0">
                                <CollapsibleTrigger asChild>
                                  <button
                                    type="button"
                                    className="flex flex-1 items-center gap-2 text-left group min-w-0"
                                    aria-label="Toggle section"
                                    aria-expanded={!!openLocationCards[section.uid]}
                                  >
                                    <ChevronDown
                                      className={`w-5 h-5 text-muted-foreground transition-transform shrink-0 ${
                                        openLocationCards[section.uid] ? "" : "-rotate-90"
                                      }`}
                                      aria-hidden="true"
                                    />
                                    <CardTitle className="text-lg sm:text-xl truncate">
                                      {section.title?.trim() ? section.title : `Section ${idx + 1}`}
                                    </CardTitle>
                                  </button>
                                </CollapsibleTrigger>
                                <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                                  {pos !== null && (
                                    <span
                                      className="inline-flex items-center justify-center min-w-[1.75rem] h-7 px-2 rounded-full text-xs font-semibold tabular-nums whitespace-nowrap shadow-sm border"
                                      style={{
                                        backgroundColor: "#865814",
                                        color: "#ffffff",
                                        borderColor: "#6b4410",
                                      }}
                                      aria-label={`Timeline position ${pos}`}
                                      title={`Timeline position ${pos}`}
                                    >
                                      #{pos}
                                    </span>
                                  )}
                                  <div
                                    className="flex items-center rounded-md border border-border bg-background overflow-hidden"
                                    role="group"
                                    aria-label="Reorder section"
                                  >
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      className="h-8 w-8 p-0 rounded-none"
                                      disabled={!canMoveUp(section.uid)}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        moveTimelineKey(section.uid, -1);
                                      }}
                                      aria-label="Move section up in timeline"
                                      title="Move up"
                                    >
                                      <ArrowUp className="w-4 h-4" />
                                    </Button>
                                    <div className="w-px h-5 bg-border" />
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      className="h-8 w-8 p-0 rounded-none"
                                      disabled={!canMoveDown(section.uid)}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        moveTimelineKey(section.uid, 1);
                                      }}
                                      aria-label="Move section down in timeline"
                                      title="Move down"
                                    >
                                      <ArrowDown className="w-4 h-4" />
                                    </Button>
                                  </div>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setCustomSections(customSections.filter((_, i) => i !== idx));
                                      setTimelineOrder((prev) => prev.filter((k) => k !== section.uid));
                                    }}
                                    aria-label="Remove section"
                                    title="Remove"
                                  >
                                    <X className="w-4 h-4" />
                                  </Button>
                                </div>
                              </CardHeader>
                              <CollapsibleContent>
                                <CardContent className="space-y-3 sm:space-y-4 px-3 sm:px-6 pb-4 sm:pb-6">
                                  <div className="space-y-1.5">
                                    <Label htmlFor={`custom_title_${idx}`}>Title *</Label>
                                    <Input
                                      id={`custom_title_${idx}`}
                                      value={section.title}
                                      onChange={(e) => {
                                        const next = [...customSections];
                                        next[idx] = { ...next[idx], title: e.target.value };
                                        setCustomSections(next);
                                        if (arabicEnabled) debouncedTranslate(`custom_title_${section.uid}`, e.target.value);
                                      }}
                                      placeholder="Cocktail Hour"
                                      className="h-11 sm:h-10"
                                    />
                                    {arabicEnabled && (
                                      <div className="space-y-1 mt-2">
                                        <Label className="text-xs text-muted-foreground">العنوان (Arabic)</Label>
                                        <Input
                                          value={arabicFields[`custom_title_${section.uid}`] || ""}
                                          onChange={(e) =>
                                            setArabicFields((prev) => ({ ...prev, [`custom_title_${section.uid}`]: e.target.value }))
                                          }
                                          dir="rtl"
                                          className="h-10 text-right font-arabic"
                                          placeholder={translatingFields[`custom_title_${section.uid}`] ? "Translating..." : ""}
                                          disabled={translatingFields[`custom_title_${section.uid}`]}
                                        />
                                      </div>
                                    )}
                                  </div>
                                  <div className="space-y-3 sm:space-y-0 sm:grid sm:grid-cols-2 sm:gap-4">
                                    <div className="space-y-1.5">
                                      <Label htmlFor={`custom_location_${idx}`}>Location Name *</Label>
                                      <Input
                                        id={`custom_location_${idx}`}
                                        value={section.location_name}
                                        onChange={(e) => {
                                          const next = [...customSections];
                                          next[idx] = { ...next[idx], location_name: e.target.value };
                                          setCustomSections(next);
                                          if (arabicEnabled) debouncedTranslate(`custom_location_${section.uid}`, e.target.value);
                                        }}
                                        placeholder="Venue or place"
                                        required
                                        className="h-11 sm:h-10"
                                      />
                                      {arabicEnabled && (
                                        <div className="space-y-1 mt-2">
                                          <Label className="text-xs text-muted-foreground">اسم الموقع (Arabic)</Label>
                                          <Input
                                            value={arabicFields[`custom_location_${section.uid}`] || ""}
                                            onChange={(e) =>
                                              setArabicFields((prev) => ({ ...prev, [`custom_location_${section.uid}`]: e.target.value }))
                                            }
                                            dir="rtl"
                                            className="h-10 text-right font-arabic"
                                            placeholder={translatingFields[`custom_location_${section.uid}`] ? "Translating..." : ""}
                                            disabled={translatingFields[`custom_location_${section.uid}`]}
                                          />
                                        </div>
                                      )}
                                    </div>
                                    <div className="space-y-1.5">
                                      <Label htmlFor={`custom_time_${idx}`}>Time</Label>
                                      <div className="relative">
                                        <Input
                                          id={`custom_time_${idx}`}
                                          type="time"
                                          value={section.time}
                                          onChange={(e) => {
                                            const next = [...customSections];
                                            next[idx] = { ...next[idx], time: e.target.value };
                                            setCustomSections(next);
                                          }}
                                          className="h-11 sm:h-10 pr-10"
                                        />
                                        {section.time && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const next = [...customSections];
                                              next[idx] = { ...next[idx], time: "" };
                                              setCustomSections(next);
                                            }}
                                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                                            aria-label="Remove section time"
                                          >
                                            <X className="w-4 h-4" />
                                          </button>
                                        )}
                                      </div>
                                      <p className="text-xs text-muted-foreground">Optional — clear it to hide the time.</p>
                                    </div>
                                  </div>
                                  <div className="space-y-1.5">
                                    <Label htmlFor={`custom_link_${idx}`}>Map link</Label>
                                    <Input
                                      id={`custom_link_${idx}`}
                                      value={section.location_link}
                                      onChange={(e) => {
                                        const next = [...customSections];
                                        next[idx] = { ...next[idx], location_link: e.target.value };
                                        setCustomSections(next);
                                      }}
                                      placeholder="https://maps.google.com/..."
                                      type="url"
                                      className="h-11 sm:h-10 text-sm"
                                    />
                                  </div>
                                  <div className="space-y-1.5">
                                    <Label>Icon</Label>
                                    <Select
                                      value={section.icon}
                                      onValueChange={(value) => {
                                        const next = [...customSections];
                                        next[idx] = { ...next[idx], icon: value };
                                        setCustomSections(next);
                                      }}
                                    >
                                      <SelectTrigger className="h-11 sm:h-10">
                                        <SelectValue>
                                          <span className="flex items-center gap-2">
                                            <RenderIcon icon={section.icon} className="w-5 h-5" />
                                            {LOCATION_ICON_OPTIONS.find((o) => o.value === section.icon)?.label}
                                          </span>
                                        </SelectValue>
                                      </SelectTrigger>
                                      <SelectContent>
                                        {LOCATION_ICON_OPTIONS.map((opt) => (
                                          <SelectItem key={opt.value} value={opt.value}>
                                            <span className="flex items-center gap-2">
                                              <RenderIcon icon={opt.value} className="w-5 h-5" />
                                              {opt.label}
                                            </span>
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  <div className="space-y-1.5">
                                    <Label htmlFor={`custom_note_${idx}`}>Add Note (optional)</Label>
                                    <Textarea
                                      id={`custom_note_${idx}`}
                                      value={section.note}
                                      onChange={(e) => {
                                        const next = [...customSections];
                                        next[idx] = { ...next[idx], note: e.target.value };
                                        setCustomSections(next);
                                        if (arabicEnabled) debouncedTranslate(`custom_note_${section.uid}`, e.target.value);
                                      }}
                                      placeholder="e.g. Dress code or special instructions"
                                      maxLength={200}
                                      rows={2}
                                    />
                                    {arabicEnabled && (
                                      <div className="space-y-1 mt-2">
                                        <Label className="text-xs text-muted-foreground">ملاحظة (Arabic)</Label>
                                        <Textarea
                                          value={arabicFields[`custom_note_${section.uid}`] || ""}
                                          onChange={(e) => setArabicFields((prev) => ({ ...prev, [`custom_note_${section.uid}`]: e.target.value }))}
                                          dir="rtl"
                                          rows={2}
                                          className="min-h-[60px] text-right font-arabic"
                                          placeholder={translatingFields[`custom_note_${section.uid}`] ? "Translating..." : ""}
                                          disabled={translatingFields[`custom_note_${section.uid}`]}
                                        />
                                      </div>
                                    )}
                                  </div>
                                </CardContent>
                              </CollapsibleContent>
                            </Card>
                          </Collapsible>
                        );
                      })}
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Card List Section */}
              <div className="space-y-3 sm:space-y-4 border-t pt-5 sm:pt-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-base sm:text-lg font-semibold">Gift Cards</h3>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setGiftCards([...giftCards, { card_name: "", card_number: "" }])}
                  >
                    Add Card
                  </Button>
                </div>

                {/* Gift message — the sentence shown above the gift cards */}
                <div className="space-y-1.5 p-3 rounded-lg border bg-muted/20">
                  <Label htmlFor="gift_message" className="text-sm font-medium">
                    Gift Message (optional)
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    The sentence shown above your gift cards on the invitation. Leave empty to use the default text.
                  </p>
                  <Textarea
                    id="gift_message"
                    value={giftMessage}
                    onChange={(e) => {
                      setGiftMessage(e.target.value);
                      if (arabicEnabled) debouncedTranslate("gift_message", e.target.value);
                    }}
                    rows={3}
                    maxLength={300}
                    placeholder="Your presence is our biggest gift. For those who desire, a wedding list was set up:"
                    className="min-h-[72px] text-base sm:text-sm"
                  />
                  {arabicEnabled && (
                    <div className="space-y-1 mt-2">
                      <Label className="text-xs text-muted-foreground">رسالة الهدية (Arabic)</Label>
                      <Textarea
                        value={arabicFields.gift_message || ""}
                        onChange={(e) => setArabicFields((prev) => ({ ...prev, gift_message: e.target.value }))}
                        dir="rtl"
                        rows={3}
                        className="min-h-[72px] text-right font-arabic"
                        placeholder={translatingFields.gift_message ? "Translating..." : ""}
                        disabled={translatingFields.gift_message}
                      />
                    </div>
                  )}
                </div>

                {giftCards.map((card, index) => (
                  <div key={index} className="space-y-3 p-3 sm:p-4 border rounded-lg relative">
                    <div className="space-y-3 sm:space-y-0 sm:grid sm:grid-cols-2 sm:gap-4">
                      <div className="space-y-1.5">
                        <Label htmlFor={`card_name_${index}`}>Card Name</Label>
                        <Input
                          id={`card_name_${index}`}
                          value={card.card_name}
                          onChange={(e) => {
                            const newCards = [...giftCards];
                            newCards[index].card_name = e.target.value;
                            setGiftCards(newCards);
                          }}
                          placeholder="e.g., OMT, Whish, Bank..."
                          className="h-11 sm:h-10"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor={`card_number_${index}`}>Card Number</Label>
                        <Textarea
                          id={`card_number_${index}`}
                          value={card.card_number}
                          onChange={(e) => {
                            const newCards = [...giftCards];
                            newCards[index].card_number = e.target.value;
                            setGiftCards(newCards);
                          }}
                          placeholder={"XXXX-XXXX-XXXX-XXXX\nPress Enter for a new line"}
                          rows={2}
                          className="min-h-[44px] resize-y"
                        />
                      </div>
                    </div>

                    {giftCards.length > 1 && (
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2 h-7 w-7 sm:h-8 sm:w-8"
                        onClick={() => {
                          const newCards = giftCards.filter((_, i) => i !== index);
                          setGiftCards(newCards);
                        }}
                      >
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>

              {/* Gallery Images Section - for templates with gallery support */}
              {shouldShowGalleryUpload && (
                <div className="space-y-2">
                  {template === "etoile-carousel" && (
                    <div className="flex items-center justify-between gap-4 py-3">
                      <Label htmlFor="hide-our-moments" className="cursor-pointer">Hide Our Moments section</Label>
                      <Switch
                        id="hide-our-moments"
                        checked={hideOurMoments}
                        onCheckedChange={setHideOurMoments}
                      />
                    </div>
                  )}
                  <Label>
                    Gallery Images (up to {maxGalleryImages}){" "}
                    {galleryRequired ? <span className="text-foreground">*</span> : <span className="text-muted-foreground font-normal">(optional)</span>}
                  </Label>
                  <p className="text-xs text-muted-foreground mb-2">
                    {galleryRequired
                      ? "Upload images to showcase in your wedding gallery"
                      : "Add photos for the \u201cOur Moments\u201d gallery. Leave it empty to hide the section."}
                    <br />
                    Use the slider to align the image and highlight what matters most. ✨
                  </p>

                  {/* Existing Gallery Images */}
                  {existingGalleryImages.length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
                      {existingGalleryImages.map((image, index) => (
                        <GalleryImageEditor
                          key={image.id}
                          imageUrl={image.image_url}
                          altText={image.alt_text}
                          positionY={image.position_y ?? 50}
                          onPositionChange={(v) => updateExistingGalleryPosition(image.id, v)}
                          onRemove={() => removeExistingGalleryImage(image.id)}
                          onMoveUp={() => moveExistingGalleryImage(index, -1)}
                          onMoveDown={() => moveExistingGalleryImage(index, 1)}
                          canMoveUp={index > 0}
                          canMoveDown={index < existingGalleryImages.length - 1}
                        />
                      ))}
                    </div>
                  )}

                  {/* New Gallery Images */}
                  {galleryPreviews.length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
                      {galleryPreviews.map((preview, index) => (
                        <GalleryImageEditor
                          key={index}
                          imageUrl={preview}
                          altText={`Gallery ${index + 1}`}
                          positionY={galleryFilePositions[index] ?? 50}
                          onPositionChange={(v) => updatePendingGalleryPosition(index, v)}
                          onRemove={() => removeGalleryImage(index)}
                          onMoveUp={() => movePendingGalleryImage(index, -1)}
                          onMoveDown={() => movePendingGalleryImage(index, 1)}
                          canMoveUp={index > 0}
                          canMoveDown={index < galleryPreviews.length - 1}
                        />
                      ))}
                    </div>
                  )}

                  {/* Upload Button */}
                  {existingGalleryImages.length + galleryFiles.length < maxGalleryImages && (
                    <>
                      <label
                        htmlFor="gallery_images"
                        className="flex flex-col items-center justify-center w-full aspect-video border-2 border-dashed border-border rounded-lg cursor-pointer bg-muted/20 hover:bg-muted/40 transition-colors"
                      >
                        <Upload className="w-12 h-12 mb-2 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">Click to upload gallery images</span>
                        <span className="text-xs text-muted-foreground mt-1">
                          {maxGalleryImages - existingGalleryImages.length - galleryFiles.length} slots remaining
                        </span>
                      </label>
                      <Input
                        id="gallery_images"
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleGalleryChange}
                        className="hidden"
                      />
                    </>
                  )}
                </div>
              )}

              {/* Optional gallery subtitle - shown below the "Our Moments" title in Lumière, Étoile, Dorée and Vérité templates */}
              {(isLumiereTemplate ||
                template === "etoile-carousel" ||
                isDoreeTemplate ||
                isVeriteTemplate) && (
                <div className="space-y-2">
                  <Label htmlFor="gallery_subtitle">Gallery Subtitle (optional)</Label>
                  <p className="text-xs text-muted-foreground">
                    A short line shown below the "Our Moments" title in your gallery section. Leave empty to hide.
                  </p>
                  <Input
                    id="gallery_subtitle"
                    value={(formData as any).gallery_subtitle || ""}
                    onChange={(e) => {
                      setFormData({ ...formData, gallery_subtitle: e.target.value } as any);
                      if (arabicEnabled) debouncedTranslate("gallery_subtitle", e.target.value);
                    }}
                    placeholder="e.g. A glimpse of our journey together"
                    maxLength={120}
                  />
                  {arabicEnabled && (
                    <div className="space-y-1 mt-2">
                      <Label className="text-xs text-muted-foreground">العنوان الفرعي للمعرض (Arabic)</Label>
                      <Input
                        value={arabicFields.gallery_subtitle || ""}
                        onChange={(e) => setArabicFields((prev) => ({ ...prev, gallery_subtitle: e.target.value }))}
                        dir="rtl"
                        className="text-right font-arabic"
                        placeholder={translatingFields.gallery_subtitle ? "Translating..." : ""}
                        disabled={translatingFields.gallery_subtitle}
                      />
                    </div>
                  )}
                </div>
              )}


              {/* Social Preview Image (for WhatsApp / Facebook / Instagram link previews) */}
              <div className="space-y-2">
                <Label htmlFor="social_preview">Social Preview Image</Label>
                <p className="text-sm text-muted-foreground">
                  This image appears when your invitation link is shared on WhatsApp, Facebook, Instagram, etc. If you
                  don't upload one, the main wedding photo will be used.
                </p>
                <div className="flex flex-col gap-4">
                  {socialPreviewFile || socialPreviewUrl ? (
                    <div className="relative w-full max-w-sm mx-auto rounded-lg overflow-hidden border-2 border-border bg-muted">
                      <img
                        src={socialPreviewFile ? URL.createObjectURL(socialPreviewFile) : socialPreviewUrl}
                        alt="Social preview"
                        loading="lazy"
                        className="w-full h-auto object-contain"
                        onError={(e) => {
                          // Hide if the existing image doesn't exist yet
                          (e.currentTarget.parentElement as HTMLElement).style.display = "none";
                          setSocialPreviewUrl("");
                        }}
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2"
                        onClick={async () => {
                          // If a saved image exists in the bucket, delete it
                          if (socialPreviewUrl && formData.slug) {
                            const { error } = await supabase.storage
                              .from("invitation-images")
                              .remove([`invites/${formData.slug}/main.jpg`]);
                            if (error) {
                              toast({
                                title: "Couldn't delete image",
                                description: error.message,
                                variant: "destructive",
                              });
                              return;
                            }
                          }
                          setSocialPreviewFile(null);
                          setSocialPreviewUrl("");
                        }}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <label
                      htmlFor="social_preview"
                      className="flex flex-col items-center justify-center w-full aspect-[1200/630] max-w-sm mx-auto border-2 border-dashed border-border rounded-lg cursor-pointer bg-muted/20 hover:bg-muted/40 transition-colors"
                    >
                      <Upload className="w-12 h-12 mb-2 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">Click to upload preview image</span>
                      <span className="text-xs text-muted-foreground mt-1">PNG, JPG</span>
                    </label>
                  )}
                  <Input
                    id="social_preview"
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setSocialPreviewFile(file);
                        setSocialPreviewUrl("");
                      }
                    }}
                    className="hidden"
                  />
                </div>
              </div>

              {/* Custom URL Slug field - hidden for now */}

              <div className="flex flex-col-reverse sm:flex-row gap-3 sm:gap-4 pt-2">
                {/* <Button
                  type="button"
                  variant="outline"
                  className="h-11 sm:h-10 sm:w-auto"
                  onClick={() => {
                    if (id && formData.slug) {
                      setPreviewUrl(`/invite/${formData.slug}?preview=true&readOnly=true`);
                    } else {
                      const previewData = {
                        ...formData,
                        locations,
                        giftCards,
                        imagePreview,
                        videoPreview,
                        galleryPreviews,
                      };
                      sessionStorage.setItem("weddingPreviewData", JSON.stringify(previewData));
                      setPreviewUrl(`/invite/preview?draft=true&readOnly=true`);
                    }
                    setPreviewModalOpen(true);
                  }}
                  disabled={!formData.groom_name || !formData.bride_name || !formData.wedding_date}
                >
                  <Eye className="w-4 h-4 mr-2" />
                  Preview
                </Button> */}
                <Button type="submit" variant="brand" disabled={loading || uploading} className="h-11 sm:h-10 flex-1">
                  {loading || uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : id ? "Update" : "Create"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <Dialog open={previewModalOpen} onOpenChange={setPreviewModalOpen}>
        <DialogContent className="max-w-[95vw] w-full h-[95vh] p-0 flex flex-col">
          <DialogHeader className="px-6 pt-6 pb-4 shrink-0 flex flex-row items-center justify-between">
            <DialogTitle>Preview Invitation</DialogTitle>
            <Button variant="ghost" size="icon" onClick={() => setPreviewModalOpen(false)} className="h-8 w-8">
              <X className="h-4 w-4" />
            </Button>
          </DialogHeader>
          <div className="flex-1 w-full overflow-hidden px-6 pb-6">
            <iframe src={previewUrl} className="w-full h-full border-0 rounded-lg" title="Wedding Invitation Preview" />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WeddingForm;
