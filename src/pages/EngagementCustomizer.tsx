import ThemeToggle from "@/components/ThemeToggle";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowDown, ArrowLeft, ArrowUp, Check, ExternalLink, Image as ImageIcon, ImagePlus, Link2, Loader2, Lock, Music, RotateCcw, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { compressImage } from "@/lib/compressImage";
import { compressSocialPreview } from "@/lib/compressSocialPreview";
import EngagementInvite from "@/components/engagement/EngagementInvite";
import EngagementImageCard from "@/components/engagement/EngagementImageCard";
import EngagementImageDownload from "@/components/engagement/EngagementImageDownload";
import {
  ENGAGEMENT_BLOCK_LABELS,
  ENGAGEMENT_FEES,
  ENGAGEMENT_FONTS,
  ENGAGEMENT_IMAGE_SIZE,
  ENGAGEMENT_PALETTES,
  EngagementBlockId,
  EngagementDesign,
  EngagementFormat,
  engagementSlugBase,
  getEngagementDesign,
  getStarterDesign,
  resolvePalette,
  withEngagementDesign,
} from "@/lib/engagementDesign";

type Tab = "style" | "sections" | "content";

interface EngagementFields {
  bride_name: string;
  groom_name: string;
  wedding_date: string;
  rsvp_deadline: string;
  main_description: string;
  main_picture_url: string | null;
  audio_url: string | null;
  wishes_enabled: boolean;
}

interface GalleryImage {
  id: string;
  image_url: string;
  position_y?: number | null;
}

const DEFAULT_MESSAGE = "Join us for an evening of love, laughter and celebration as we begin our forever.";

const emptyFields: EngagementFields = {
  bride_name: "",
  groom_name: "",
  wedding_date: "",
  rsvp_deadline: "",
  main_description: DEFAULT_MESSAGE,
  main_picture_url: null,
  audio_url: null,
  wishes_enabled: false,
};

const titleCase = (s: string) => s.trim().replace(/\s+/g, " ").replace(/(^|\s)(\S)/g, (_m, sp, c) => sp + c.toUpperCase());

const EngagementCustomizer = () => {
  const { id: routeId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [eventId, setEventId] = useState<string | null>(routeId || null);
  const [slug, setSlug] = useState<string>("");
  const [status, setStatus] = useState<string>("draft");
  const [templateType, setTemplateType] = useState<string>(getStarterDesign(searchParams.get("design")).id);
  const [fields, setFields] = useState<EngagementFields>(emptyFields);
  const [design, setDesign] = useState<EngagementDesign>(getStarterDesign(searchParams.get("design")).design);
  const [gallery, setGallery] = useState<GalleryImage[]>([]);
  const [tab, setTab] = useState<Tab>("style");
  const [mobileView, setMobileView] = useState<"edit" | "preview">("edit");
  const [saveState, setSaveState] = useState<"idle" | "dirty" | "saving" | "saved" | "error">("idle");
  const [creating, setCreating] = useState(false);
  const [uploading, setUploading] = useState<null | "cover" | "gallery" | "music">(null);

  // ── Load ──
  useEffect(() => {
    const load = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        navigate("/auth");
        return;
      }
      setUserId(session.user.id);

      if (!routeId) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase.from("weddings").select("*").eq("id", routeId).maybeSingle();
      if (error || !data) {
        toast({ title: "Invitation not found", description: "It may have been deleted.", variant: "destructive" });
        navigate("/dashboard/my-events");
        return;
      }
      setEventId(data.id);
      setSlug(data.slug);
      setStatus(data.status || "draft");
      setTemplateType(data.template_type || getStarterDesign(null).id);
      setDesign(getEngagementDesign(data));
      setFields({
        bride_name: data.bride_name || "",
        groom_name: data.groom_name || "",
        wedding_date: data.wedding_date || "",
        rsvp_deadline: data.rsvp_deadline || "",
        main_description: data.main_description ?? "",
        main_picture_url: data.main_picture_url,
        audio_url: data.audio_url,
        wishes_enabled: !!data.wishes_enabled,
      });

      const { data: galleryData } = await supabase
        .from("gallery_images")
        .select("id, image_url, position_y")
        .eq("wedding_id", data.id)
        .order("image_order");
      setGallery(galleryData || []);
      setLoading(false);
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeId]);

  // ── Autosave (only once the invitation exists) ──
  const saveTimer = useRef<number | null>(null);
  const latest = useRef({ fields, design });
  latest.current = { fields, design };

  const saveNow = useCallback(async () => {
    if (!eventId) return;
    setSaveState("saving");
    const { fields: f, design: d } = latest.current;
    // Merge into the freshly read customizations so other keys are never lost.
    const { data: fresh } = await supabase.from("weddings").select("field_customizations").eq("id", eventId).maybeSingle();
    const { error } = await supabase
      .from("weddings")
      .update({
        bride_name: f.bride_name.trim() || "—",
        groom_name: f.groom_name.trim() || "—",
        ...(f.wedding_date ? { wedding_date: f.wedding_date } : {}),
        rsvp_deadline: f.rsvp_deadline || null,
        main_description: f.main_description,
        main_picture_url: f.main_picture_url,
        audio_url: f.audio_url,
        audio_start_time: f.audio_url ? 0 : null,
        audio_end_time: null,
        wishes_enabled: f.wishes_enabled,
        envelope_animation_enabled: false,
        field_customizations: withEngagementDesign(fresh?.field_customizations, d) as unknown as Json,
      })
      .eq("id", eventId);
    setSaveState(error ? "error" : "saved");
    if (error) {
      console.error("Engagement autosave failed:", error);
      toast({ title: "Couldn't save", description: "Check your connection and try again.", variant: "destructive" });
    }
  }, [eventId, toast]);

  const firstRender = useRef(true);
  useEffect(() => {
    if (loading) return;
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (!eventId) {
      setSaveState("idle");
      return;
    }
    setSaveState("dirty");
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(saveNow, 900);
    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
    };
  }, [fields, design, eventId, loading, saveNow]);

  // ── Create (first save) ──
  const ensureUniqueSlug = async (base: string) => {
    let candidate = base || "engagement";
    for (let i = 2; i < 30; i++) {
      const { data, error } = await supabase.from("weddings").select("id").eq("slug", candidate).maybeSingle();
      if (error || !data) return candidate;
      candidate = `${base}-${i}`;
    }
    return `${base}-${Date.now().toString(36)}`;
  };

  const handleCreate = async () => {
    if (!userId) return;
    if (!fields.bride_name.trim() || !fields.groom_name.trim() || !fields.wedding_date) {
      setTab("content");
      setMobileView("edit");
      toast({ title: "Almost there", description: "Add both names and the date to save your invitation." });
      return;
    }
    setCreating(true);
    try {
      const bride = titleCase(fields.bride_name);
      const groom = titleCase(fields.groom_name);
      let newSlug = await ensureUniqueSlug(engagementSlugBase(bride, groom));
      const row = {
        user_id: userId,
        bride_name: bride,
        groom_name: groom,
        wedding_date: fields.wedding_date,
        rsvp_deadline: fields.rsvp_deadline || null,
        main_description: fields.main_description,
        main_picture_url: fields.main_picture_url,
        wishes_enabled: fields.wishes_enabled,
        template_type: templateType,
        status: "draft",
        envelope_animation_enabled: false,
        field_customizations: withEngagementDesign({}, design) as unknown as Json,
      };
      let { data, error } = await supabase.from("weddings").insert([{ ...row, slug: newSlug }]).select().single();
      if (error && /duplicate|unique/i.test(error.message)) {
        newSlug = `${newSlug}-${Date.now().toString(36)}`;
        ({ data, error } = await supabase.from("weddings").insert([{ ...row, slug: newSlug }]).select().single());
      }
      if (error || !data) throw error;
      setFields((f) => ({ ...f, bride_name: bride, groom_name: groom }));
      setEventId(data.id);
      setSlug(data.slug);
      setSaveState("saved");
      navigate(`/dashboard/engagement/${data.id}`, { replace: true });
      toast({ title: "Invitation saved", description: "From now on every change saves by itself." });
    } catch (err) {
      console.error("Create engagement failed:", err);
      toast({ title: "Couldn't save", description: err instanceof Error ? err.message : "Please try again.", variant: "destructive" });
    } finally {
      setCreating(false);
    }
  };

  // Cover photos can be uploaded while composing a new invitation.
  // Gallery rows still need a saved invitation to attach to.
  const uploadToStorage = async (file: File) => {
    if (!userId) throw new Error("Please sign in again to upload a file.");
    const ext = (file.name.split(".").pop() || "bin").toLowerCase();
    const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${ext}`;
    const { error } = await supabase.storage.from("wedding-images").upload(path, file);
    if (error) throw error;
    return supabase.storage.from("wedding-images").getPublicUrl(path).data.publicUrl;
  };

  const requireSaved = () => {
    if (eventId) return true;
    toast({ title: "Save first", description: "Save your invitation, then add photos and music." });
    return false;
  };

  const handleCoverUpload = async (file?: File) => {
    if (!file || uploading || creating) return;
    setUploading("cover");
    try {
      const compressed = await compressImage(file).catch(() => file);
      const url = await uploadToStorage(compressed);
      setFields((f) => ({ ...f, main_picture_url: url }));
      // Link preview image for WhatsApp & co.
      if (slug) {
        compressSocialPreview(file)
          .then((social) =>
            supabase.storage.from("invitation-images").upload(`invites/${slug}/main.jpg`, social, {
              contentType: "image/jpeg",
              upsert: true,
              cacheControl: "0",
            }),
          )
          .catch((err) => console.warn("Social preview upload failed (non-blocking):", err));
      }
    } catch (err) {
      toast({ title: "Upload failed", description: err instanceof Error ? err.message : undefined, variant: "destructive" });
    } finally {
      setUploading(null);
    }
  };

  const handleGalleryUpload = async (files: FileList | null) => {
    if (!files?.length || !requireSaved()) return;
    setUploading("gallery");
    try {
      const start = gallery.length + 1;
      const urls = await Promise.all(
        Array.from(files).map(async (file) => uploadToStorage(await compressImage(file, { maxDimension: 1600 }).catch(() => file))),
      );
      const { data, error } = await supabase
        .from("gallery_images")
        .insert(urls.map((url, i) => ({ wedding_id: eventId!, image_url: url, image_order: start + i, position_y: 50 })))
        .select("id, image_url, position_y");
      if (error) throw error;
      setGallery((g) => [...g, ...(data || [])]);
      setDesign((d) => ({ ...d, hidden: d.hidden.filter((b) => b !== "gallery") }));
    } catch (err) {
      toast({ title: "Upload failed", description: err instanceof Error ? err.message : undefined, variant: "destructive" });
    } finally {
      setUploading(null);
    }
  };

  const removeGalleryImage = async (imageId: string) => {
    const { error } = await supabase.from("gallery_images").delete().eq("id", imageId);
    if (error) {
      toast({ title: "Couldn't remove photo", variant: "destructive" });
      return;
    }
    setGallery((g) => g.filter((img) => img.id !== imageId));
  };

  const handleMusicUpload = async (file?: File) => {
    if (!file || !requireSaved()) return;
    setUploading("music");
    try {
      const url = await uploadToStorage(file);
      setFields((f) => ({ ...f, audio_url: url }));
    } catch (err) {
      toast({ title: "Upload failed", description: err instanceof Error ? err.message : undefined, variant: "destructive" });
    } finally {
      setUploading(null);
    }
  };

  // ── Design helpers ──
  const updateDesign = (patch: Partial<EngagementDesign>) => setDesign((d) => ({ ...d, ...patch }));
  const updateField = <K extends keyof EngagementFields>(key: K, value: EngagementFields[K]) =>
    setFields((f) => ({ ...f, [key]: value }));

  const moveBlock = (id: EngagementBlockId, dir: -1 | 1) =>
    setDesign((d) => {
      const order = [...d.order];
      const i = order.indexOf(id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= order.length) return d;
      [order[i], order[j]] = [order[j], order[i]];
      return { ...d, order };
    });

  const toggleBlock = (id: EngagementBlockId, on: boolean) =>
    setDesign((d) => ({ ...d, hidden: on ? d.hidden.filter((b) => b !== id) : [...d.hidden, id] }));

  const resetDesign = () => {
    const starter = getStarterDesign(templateType).design;
    setDesign((d) => ({
      ...starter,
      // Keep what the couple typed (and the invitation type); reset only the look and layout.
      format: d.format,
      hosts: d.hosts,
      announcement: d.announcement,
      venueName: d.venueName,
      venueTime: d.venueTime,
      venueLink: d.venueLink,
    }));
    toast({ title: "Look reset", description: "Colors, fonts and sections are back to the original design." });
  };

  const isImage = design.format === "image";
  const isPublished = status === "published";
  const setFormat = (format: EngagementFormat) => {
    if (isPublished || format === design.format) return;
    updateDesign({ format });
  };

  const palette = resolvePalette(design);
  const previewWedding = useMemo(
    () => ({ ...fields, id: eventId || "draft", slug, template_type: templateType }),
    [fields, eventId, slug, templateType],
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const saveLabel = !eventId
    ? "Not saved yet"
    : saveState === "saving" || saveState === "dirty"
      ? "Saving…"
      : saveState === "error"
        ? "Not saved — retrying on next change"
        : "All changes saved";

  const choiceClass = (selected: boolean) =>
    `flex items-center gap-2.5 rounded-xl bg-card px-3 py-2.5 text-left text-sm transition-colors ${
      selected ? "ring-2 ring-foreground" : "border border-border hover:border-foreground/40"
    }`;

  // Link and Image are created exactly the same way: same tabs, same fields.
  const visibleTabs: Tab[] = ["style", "sections", "content"];

  const editor = (
    <div className="flex flex-col gap-6">
      <div>
        <p className="mb-2.5 text-sm font-semibold">Invitation type</p>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Invitation type">
          {([
            { id: "link" as const, icon: Link2, title: "Link", text: "Web invite with RSVP, countdown & music" },
            { id: "image" as const, icon: ImageIcon, title: "Image", text: "One picture to send on WhatsApp" },
          ]).map((opt) => {
            const OptIcon = opt.icon;
            const selected = design.format === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={isPublished && !selected}
                onClick={() => setFormat(opt.id)}
                className={`${choiceClass(selected)} flex-col !items-start gap-1 disabled:cursor-not-allowed disabled:opacity-50`}
              >
                <span className="flex w-full items-center justify-between">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <OptIcon className="h-4 w-4" aria-hidden /> {opt.title}
                  </span>
                  <span className="font-serif font-bold text-primary">${ENGAGEMENT_FEES[opt.id]}</span>
                </span>
                <span className="text-xs text-muted-foreground">{opt.text}</span>
              </button>
            );
          })}
        </div>
        {isPublished && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="h-3 w-3" /> The type can't change after publishing.
          </p>
        )}
      </div>

      <div role="tablist" aria-label="Customize" className="grid grid-cols-3 gap-1 rounded-full bg-muted/70 p-1">
        {visibleTabs.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`rounded-full py-2 text-sm capitalize transition-colors ${
              tab === t ? "bg-card font-semibold shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "style" && (
        <div className="flex flex-col gap-6">
          <div>
            <p className="mb-2.5 text-sm font-semibold">Color palette</p>
            <div className="grid grid-cols-2 gap-2">
              {ENGAGEMENT_PALETTES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => updateDesign({ palette: p.id, accent: null })}
                  className={choiceClass(design.palette === p.id)}
                  aria-pressed={design.palette === p.id}
                >
                  <span className="flex gap-1" aria-hidden>
                    {[p.background, p.accent, p.soft].map((c) => (
                      <span key={c} className="h-3.5 w-3.5 rounded-full border border-black/10" style={{ background: c }} />
                    ))}
                  </span>
                  {p.name}
                </button>
              ))}
            </div>
            <label className="mt-3 flex items-center gap-3 text-sm text-muted-foreground">
              Custom accent color
              <input
                type="color"
                value={palette.accent}
                onChange={(e) => updateDesign({ accent: e.target.value })}
                className="h-8 w-11 cursor-pointer rounded-md border border-border bg-card p-0.5"
              />
              {design.accent && (
                <button type="button" className="text-xs underline" onClick={() => updateDesign({ accent: null })}>
                  Use palette color
                </button>
              )}
            </label>
          </div>

          <div>
            <p className="mb-2.5 text-sm font-semibold">Names font</p>
            <div className="grid grid-cols-2 gap-2">
              {ENGAGEMENT_FONTS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => updateDesign({ font: f.id })}
                  aria-pressed={design.font === f.id}
                  aria-label={f.name}
                  className={`${choiceClass(design.font === f.id)} min-h-[56px] justify-center truncate`}
                  style={{
                    fontFamily: f.family,
                    fontStyle: f.italic ? "italic" : "normal",
                    fontWeight: f.weight,
                    fontSize: f.id === "script" ? 22 : f.id === "classic" ? 13 : 17,
                    letterSpacing: f.tracking,
                  }}
                >
                  {(fields.bride_name || "Maya").split(" ")[0]} &amp; {(fields.groom_name || "Karim").split(" ")[0]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2.5 text-sm font-semibold">Cover style</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => updateDesign({ framed: false })} className={`${choiceClass(!design.framed)} justify-center`}>
                Plain
              </button>
              <button type="button" onClick={() => updateDesign({ framed: true })} className={`${choiceClass(design.framed)} justify-center`}>
                Framed
              </button>
            </div>
          </div>

          <div>
            <p className="mb-2.5 text-sm font-semibold">Cover photo</p>
            {fields.main_picture_url ? (
              <div className="flex items-center gap-3">
                <img src={fields.main_picture_url} alt="" className="h-16 w-14 rounded-lg object-cover" />
                <Button variant="outline" size="sm" className="rounded-full" onClick={() => updateField("main_picture_url", null)}>
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Remove
                </Button>
              </div>
            ) : (
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border p-4 text-sm text-muted-foreground hover:border-foreground/40">
                {uploading === "cover" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                Add a cover photo (optional)
                <input type="file" accept="image/*" className="sr-only" disabled={uploading !== null || creating} onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  void handleCoverUpload(file);
                }} />
              </label>
            )}
          </div>
        </div>
      )}

      {tab === "sections" && (
        <div className="flex flex-col gap-2">
          <p className="mb-1 text-sm text-muted-foreground">
            Turn blocks on or off and change their order.
            {isImage && " In the image, the countdown shows as “Save the date” and RSVP as “Kindly reply by”."}
          </p>
          {design.order.map((id, index) => {
            const on = id === "cover" || !design.hidden.includes(id);
            return (
              <div key={id} className="flex items-center gap-2 rounded-xl border border-border bg-card py-2 pl-4 pr-2">
                <span className={`flex-1 text-sm ${on ? "" : "text-muted-foreground line-through"}`}>{ENGAGEMENT_BLOCK_LABELS[id]}</span>
                <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Move ${ENGAGEMENT_BLOCK_LABELS[id]} up`} disabled={index === 0} onClick={() => moveBlock(id, -1)}>
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Move ${ENGAGEMENT_BLOCK_LABELS[id]} down`} disabled={index === design.order.length - 1} onClick={() => moveBlock(id, 1)}>
                  <ArrowDown className="h-4 w-4" />
                </Button>
                {id === "cover" ? (
                  <span className="w-11 text-center text-[11px] text-muted-foreground">Always</span>
                ) : (
                  <Switch checked={on} onCheckedChange={(v) => toggleBlock(id, v)} aria-label={`Show ${ENGAGEMENT_BLOCK_LABELS[id]}`} />
                )}
              </div>
            );
          })}

          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
            <div>
              <p className="text-sm font-medium">Guest wishes</p>
              <p className="text-xs text-muted-foreground">
                {isImage ? "Link version only" : "Let guests leave a message with their RSVP"}
              </p>
            </div>
            <Switch checked={fields.wishes_enabled} onCheckedChange={(v) => updateField("wishes_enabled", v)} aria-label="Guest wishes" />
          </div>
        </div>
      )}

      {tab === "content" && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="eng-bride">Her name</Label>
              <Input id="eng-bride" value={fields.bride_name} onChange={(e) => updateField("bride_name", e.target.value)} placeholder="Maya" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="eng-groom">His name</Label>
              <Input id="eng-groom" value={fields.groom_name} onChange={(e) => updateField("groom_name", e.target.value)} placeholder="Karim" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="eng-date">Date</Label>
              <Input id="eng-date" type="date" value={fields.wedding_date} onChange={(e) => updateField("wedding_date", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="eng-time">Time</Label>
              <Input id="eng-time" type="time" value={design.venueTime} onChange={(e) => updateDesign({ venueTime: e.target.value })} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="eng-hosts">Hosted by (optional)</Label>
            <Input id="eng-hosts" value={design.hosts} onChange={(e) => updateDesign({ hosts: e.target.value })} placeholder="The Haddad & Khoury families" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="eng-announce">Line above the names</Label>
            <Input id="eng-announce" value={design.announcement} onChange={(e) => updateDesign({ announcement: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="eng-message">Invitation message</Label>
            <Textarea id="eng-message" rows={3} value={fields.main_description} onChange={(e) => updateField("main_description", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="eng-venue">Venue</Label>
            <Input id="eng-venue" value={design.venueName} onChange={(e) => updateDesign({ venueName: e.target.value })} placeholder="Le Jardin, Beirut" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="eng-map">Google Maps link (optional)</Label>
            <Input id="eng-map" type="url" value={design.venueLink} onChange={(e) => updateDesign({ venueLink: e.target.value })} placeholder="https://maps.app.goo.gl/…" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="eng-rsvp">RSVP deadline (optional)</Label>
            <Input id="eng-rsvp" type="date" value={fields.rsvp_deadline} onChange={(e) => updateField("rsvp_deadline", e.target.value)} />
          </div>

          <div>
            <p className="mb-2 text-sm font-medium">
              Photo gallery{isImage && <span className="font-normal text-muted-foreground"> · the image shows the first 3</span>}
            </p>
            <div className="grid grid-cols-4 gap-2">
              {gallery.map((img) => (
                <div key={img.id} className="group relative">
                  <img src={img.image_url} alt="" className="aspect-square w-full rounded-lg object-cover" />
                  <button
                    type="button"
                    aria-label="Remove photo"
                    onClick={() => removeGalleryImage(img.id)}
                    className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
              <label className="flex aspect-square cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-border text-muted-foreground hover:border-foreground/40">
                {uploading === "gallery" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                <span className="sr-only">Add photos</span>
                <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => handleGalleryUpload(e.target.files)} />
              </label>
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium">Background music</p>
            {fields.audio_url ? (
              <div className="flex items-center gap-3">
                <audio controls src={fields.audio_url} className="h-9 flex-1" />
                <Button variant="outline" size="sm" className="rounded-full" onClick={() => updateField("audio_url", null)}>
                  Remove
                </Button>
              </div>
            ) : (
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border p-4 text-sm text-muted-foreground hover:border-foreground/40">
                {uploading === "music" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Music className="h-4 w-4" />}
                Add a song (MP3)
                <input type="file" accept="audio/*" className="sr-only" onChange={(e) => handleMusicUpload(e.target.files?.[0])} />
              </label>
            )}
            {isImage && <p className="mt-1.5 text-xs text-muted-foreground">Music plays only on the Link version.</p>}
          </div>
        </div>
      )}
    </div>
  );

  const imagePreviewWidth = 360;
  const imageScale = imagePreviewWidth / ENGAGEMENT_IMAGE_SIZE.width;

  const preview = isImage ? (
    <div className="flex flex-col items-center gap-3">
      <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">WhatsApp image preview</p>
      <div
        className="overflow-hidden rounded-xl shadow-2xl ring-1 ring-black/5"
        style={{ width: imagePreviewWidth, height: ENGAGEMENT_IMAGE_SIZE.height * imageScale }}
      >
        <div style={{ transform: `scale(${imageScale})`, transformOrigin: "top left" }}>
          <EngagementImageCard wedding={fields} design={design} gallery={gallery} watermark={!isPublished} />
        </div>
      </div>
      <p className="max-w-[360px] text-center text-xs text-muted-foreground">
        {isPublished
          ? "Download it and send it to your guests on WhatsApp."
          : `Publish for $${ENGAGEMENT_FEES.image} to download it without the "Preview" mark.`}
      </p>
      {isPublished && (
        <EngagementImageDownload wedding={fields} design={design} gallery={gallery} className="rounded-full" />
      )}
    </div>
  ) : (
    <div className="flex flex-col items-center gap-3">
      <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Live preview</p>
      <div className="h-[720px] max-h-[calc(100dvh-170px)] w-[360px] max-w-full overflow-hidden rounded-[44px] border-[10px] border-neutral-900 shadow-2xl">
        <div className="theme-light h-full overflow-y-auto bg-background">
          <EngagementInvite wedding={previewWedding} design={design} gallery={gallery} embedded />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-card/90 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Button variant="outline" size="sm" className="rounded-full" onClick={() => navigate("/dashboard/my-events")}>
              <ArrowLeft className="mr-1.5 h-4 w-4" /> My Events
            </Button>
            <div className="min-w-0">
              <h1 className="truncate font-serif text-base font-semibold sm:text-lg">
                {fields.bride_name || fields.groom_name ? `${fields.bride_name || "…"} & ${fields.groom_name || "…"}` : "New engagement"} · Engagement
              </h1>
              <p className={`flex items-center gap-1 text-xs ${saveState === "error" ? "text-destructive" : "text-muted-foreground"}`}>
                {eventId && saveState === "saved" && <Check className="h-3 w-3 text-green-600" />}
                {saveLabel}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ThemeToggle />
            <Button variant="outline" size="sm" className="rounded-full" onClick={resetDesign}>
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Reset look
            </Button>
            {eventId && slug && !isImage && (
              <Button variant="outline" size="sm" className="rounded-full" onClick={() => window.open(`/invite/${slug}?preview=true&readOnly=true`, "_blank", "noopener,noreferrer")}>
                <ExternalLink className="mr-1.5 h-3.5 w-3.5" /> Full preview
              </Button>
            )}
            {!eventId ? (
              <Button size="sm" className="rounded-full" onClick={handleCreate} disabled={creating || uploading !== null}>
                {creating && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                Save invitation
              </Button>
            ) : status !== "published" ? (
              <Button
                size="sm"
                className="rounded-full"
                onClick={async () => {
                  // Save the latest choices (incl. Link/Image) first: the price depends on them.
                  if (saveTimer.current) window.clearTimeout(saveTimer.current);
                  await saveNow();
                  navigate(`/dashboard/my-events?publish=${eventId}`);
                }}
              >
                Publish (${ENGAGEMENT_FEES[design.format]})
              </Button>
            ) : isImage ? (
              <EngagementImageDownload wedding={fields} design={design} gallery={gallery} size="sm" className="rounded-full" label="Download image" />
            ) : (
              <Button size="sm" className="rounded-full" onClick={() => navigate(`/dashboard/manage-links/${eventId}`)}>
                Guest links
              </Button>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1 border-t border-border/60 p-2 lg:hidden" role="tablist" aria-label="View">
          {(["edit", "preview"] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={mobileView === v}
              onClick={() => setMobileView(v)}
              className={`rounded-full py-2 text-sm capitalize ${mobileView === v ? "bg-foreground text-background" : "text-muted-foreground"}`}
            >
              {v}
            </button>
          ))}
        </div>
      </header>

      <main className="flex flex-col lg:flex-row">
        <aside
          className={`${mobileView === "edit" ? "block" : "hidden"} lg:block w-full lg:w-[440px] lg:shrink-0 border-r border-border/60 bg-card/60 px-5 py-6 lg:h-[calc(100dvh-65px)] lg:overflow-y-auto`}
        >
          {editor}
        </aside>
        <section className={`${mobileView === "preview" ? "flex" : "hidden"} lg:flex flex-1 justify-center px-4 py-6`}>
          {preview}
        </section>
      </main>
    </div>
  );
};

export default EngagementCustomizer;
