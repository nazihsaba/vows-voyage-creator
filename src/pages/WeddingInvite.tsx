import { useEffect, useState } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { EditableWeddingInvite } from "@/components/EditableWeddingInvite";
import { TemplateRenderer } from "@/components/templates/TemplateRenderer";
import { useTemplate } from "@/hooks/useTemplate";
import { format } from "date-fns";
import { Loader2, Download, ArrowLeft } from "lucide-react";
import aureaLogoIcon from "@/assets/aureaLogoIcon.png";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { hexToHSL } from "@/lib/colorUtils";
import { downloadCardAsImage } from "@/utils/downloadCard";
import { EnvelopeAnimation } from "@/components/EnvelopeAnimation";
import { parseLocalDate } from "@/lib/weddingDate";
import { invitationLinkSlugMatches } from "@/lib/slugifyLinkName";
import EngagementInvite from "@/components/engagement/EngagementInvite";
import EngagementImageView from "@/components/engagement/EngagementImageView";
import { getEngagementDesign, isEngagementTemplate } from "@/lib/engagementDesign";

const WeddingInvite = () => {
  const { slug, linkSlug, numberOfPersons } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isPreview = searchParams.get("preview") === "true";
  const isDraftPreview = searchParams.get("draft") === "true";
  const isReadOnly = searchParams.get("readOnly") === "true";
  const canEdit = isPreview && !isReadOnly && !isDraftPreview;
  const [wedding, setWedding] = useState<any>(null);
  const [locations, setLocations] = useState<any[]>([]);
  const [gallery, setGallery] = useState<any[]>([]);
  const [giftCards, setGiftCards] = useState<any[]>([]);
  const [invitees, setInvitees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [fieldCustomizations, setFieldCustomizations] = useState<any>({});
  const [rsvpResponses, setRsvpResponses] = useState<Record<string, boolean | null>>({});
  const [submittingRsvp, setSubmittingRsvp] = useState(false);
  const [envelopeAssetsReady, setEnvelopeAssetsReady] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [downloadingCard, setDownloadingCard] = useState(false);
  const { toast } = useToast();

  // Get template configuration - defaults to Verite if no template_type
  const template = useTemplate(wedding?.template_type);

  const updateFieldCustomization = async (fieldId: string, text: string, style: any) => {
    if (!wedding?.id || !canEdit) return;

    try {
      const updatedCustomizations = {
        ...fieldCustomizations,
        [fieldId]: { text, ...style },
      };

      const { error } = await supabase
        .from("weddings")
        .update({ field_customizations: updatedCustomizations })
        .eq("id", wedding.id);

      if (error) throw error;

      setFieldCustomizations(updatedCustomizations);
      toast({
        title: "Updated",
        description: "Changes saved successfully.",
      });
    } catch (error) {
      console.error("Error updating field:", error);
      toast({
        title: "Error",
        description: "Failed to save changes.",
        variant: "destructive",
      });
    }
  };

  // Apply custom colors from wedding data
  useEffect(() => {
    if (wedding) {
      const root = document.documentElement;

      if (wedding.custom_primary_color) {
        root.style.setProperty("--primary", hexToHSL(wedding.custom_primary_color));
      }
      if (wedding.custom_accent_color) {
        root.style.setProperty("--accent", hexToHSL(wedding.custom_accent_color));
      }
      if (wedding.custom_text_color) {
        root.style.setProperty("--foreground", hexToHSL(wedding.custom_text_color));
      }
    }
  }, [wedding]);

  // Preload envelope fonts so the spinner stays visible until the
  // editorial typefaces are ready to render.
  useEffect(() => {
    if (!wedding) return;
    if (!wedding.envelope_animation_enabled) {
      setEnvelopeAssetsReady(true);
      return;
    }

    let cancelled = false;

    // Inject font link if not already present, then wait for it to load.
    const fontId = "env-google-fonts";
    if (!document.getElementById(fontId)) {
      const link = document.createElement("link");
      link.id = fontId;
      link.rel = "stylesheet";
      link.href =
        "https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,wght@0,400;0,500;1,400&family=Jost:wght@300;400;500&display=swap";
      document.head.appendChild(link);
    }

    const loadFonts = async () => {
      const fontApi: any = (document as any).fonts;
      if (!fontApi?.load) return;
      try {
        await Promise.all([
          fontApi.load("400 38px 'Bodoni Moda'"),
          fontApi.load("italic 400 22px 'Bodoni Moda'"),
          fontApi.load("500 12px 'Jost'"),
        ]);
      } catch {
        // ignore — fall back to system serif
      }
    };

    loadFonts().then(() => {
      if (!cancelled) setEnvelopeAssetsReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, [wedding]);

  useEffect(() => {
    const fetchWedding = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        // Check for draft preview data in sessionStorage
        if (isDraftPreview) {
          const previewDataStr = sessionStorage.getItem("weddingPreviewData");
          if (previewDataStr) {
            const previewData = JSON.parse(previewDataStr);

            setWedding({
              ...previewData,
              id: "preview-draft",
              status: "draft",
              main_picture_url: previewData.imagePreview || previewData.main_picture_url,
              video_url: previewData.videoPreview || previewData.video_url,
            });

            const locationData = [];
            if (previewData.locations?.ceremony_location) {
              locationData.push({
                type: "ceremony",
                location_name: previewData.locations.ceremony_location,
                time: previewData.locations.ceremony_time,
                location_link: previewData.locations.ceremony_location_link,
              });
            }
            if (previewData.locations?.venue_location) {
              locationData.push({
                type: "venue",
                location_name: previewData.locations.venue_location,
                time: previewData.locations.venue_time,
                location_link: previewData.locations.venue_location_link,
              });
            }
            setLocations(locationData);

            if (previewData.galleryPreviews && previewData.galleryPreviews.length > 0) {
              const galleryData = previewData.galleryPreviews.map((url: string, index: number) => ({
                id: `preview-${index}`,
                image_url: url,
                image_order: index + 1,
              }));
              setGallery(galleryData);
            }

            if (previewData.giftCards) {
              setGiftCards(previewData.giftCards.filter((card: any) => card.card_name && card.card_number));
            }

            setLoading(false);
            return;
          }
        }

        if (!slug) return;

        let query = supabase.from("weddings").select("*").eq("slug", slug);

        if (!isPreview) {
          query = query.eq("status", "published");
        }

        const { data: weddingData, error: weddingError } = await query.maybeSingle();

        if (weddingError) throw weddingError;
        setWedding(weddingData);
        setFieldCustomizations(weddingData?.field_customizations || {});

        if (user && weddingData) {
          setIsOwner(user.id === weddingData.user_id);
        }

        const { data: locationsData } = await supabase
          .from("wedding_locations")
          .select("*")
          .eq("wedding_id", weddingData.id);

        setLocations(locationsData || []);

        const { data: galleryData } = await supabase
          .from("gallery_images")
          .select("*")
          .eq("wedding_id", weddingData.id)
          .order("image_order");

        setGallery(galleryData || []);

        const { data: giftCardsData } = await supabase
          .from("public_gift_cards")
          .select("*")
          .eq("wedding_id", weddingData.id)
          .order("card_order");

        setGiftCards(giftCardsData || []);

        if (linkSlug && weddingData?.id) {
          const { data: allLinks } = await (supabase as any)
            .from("invitation_links")
            .select("*")
            .eq("wedding_id", weddingData.id);

          const linkData = allLinks?.find((link: any) => invitationLinkSlugMatches(link, linkSlug));

          if (linkData) {
            // Attach the active link to wedding so templates/RsvpSection can
            // read per-link flags (e.g. hide_invitees).
            setWedding((prev: any) => (prev ? { ...prev, _activeLink: linkData } : prev));

            const { data: inviteesData } = await (supabase as any)
              .from("invitees")
              .select("*")
              .eq("invitation_link_id", linkData.id)
              .order("display_order", { ascending: true })
              .order("name");

            setInvitees(inviteesData || []);

            const responses: Record<string, boolean | null> = {};
            inviteesData?.forEach((invitee: any) => {
              if (invitee.is_attending !== null && invitee.is_attending !== undefined) {
                responses[invitee.id] = invitee.is_attending;
              }
            });
            setRsvpResponses(responses);
          }
        }
      } catch (error) {
        console.error("Error fetching wedding:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchWedding();
  }, [slug, linkSlug, isPreview, isDraftPreview]);

  const handleRsvpToggle = (inviteeId: string, isAttending: boolean | null) => {
    setRsvpResponses((prev) => {
      const next = { ...prev };
      if (isAttending === null) {
        delete next[inviteeId];
      } else {
        next[inviteeId] = isAttending;
      }
      return next;
    });
  };

  const handleRsvpSubmit = async (wishesMessage?: string) => {
    const trimmedMessage = (wishesMessage || "").trim();

    // Standalone wishes-only submit (no invitee link opened)
    if (invitees.length === 0) {
      if (!trimmedMessage) return;
      setSubmittingRsvp(true);
      try {
        await supabase.functions.invoke("rsvp-notification", {
          body: {
            wedding_id: wedding?.id,
            invitation_link_id: null,
            wishes_message: trimmedMessage,
            responses: [],
            number_of_persons: 0,
          },
        });
        toast({
          title: "Message Sent",
          description: "Thank you for your heartfelt wishes!",
        });
      } catch (error) {
        console.error("Error sending wishes:", error);
        toast({
          title: "Error",
          description: "Failed to send your wishes. Please try again.",
          variant: "destructive",
        });
      } finally {
        setSubmittingRsvp(false);
      }
      return;
    }


    setSubmittingRsvp(true);
    try {

      const respondedAt = new Date().toISOString();
      const updates = invitees.map((invitee) => {
        const resp = rsvpResponses[invitee.id];
        const isAttendingValue: boolean | null = resp === true ? true : resp === false ? false : null;
        return supabase
          .from("invitees")
          .update({
            is_attending: isAttendingValue,
            responded_at: isAttendingValue !== null ? respondedAt : null,
            ...(trimmedMessage ? { wishes_message: trimmedMessage } : {}),
          } as any)
          .eq("id", invitee.id);
      });

      const results = await Promise.all(updates);

      const hasError = results.some((result) => result.error);
      if (hasError) {
        throw new Error("Failed to update some invitees");
      }

      const updatedInvitees = invitees.map((invitee) => {
        const resp = rsvpResponses[invitee.id];
        const isAttendingValue: boolean | null = resp === true ? true : resp === false ? false : null;
        return {
          ...invitee,
          is_attending: isAttendingValue,
          wishes_message: trimmedMessage || invitee.wishes_message,
        };
      });
      setInvitees(updatedInvitees);

      // Fire-and-forget notification email to event owner
      try {
        const responses = invitees.map((inv) => {
          const r = rsvpResponses[inv.id];
          return {
            name: inv.name,
            is_attending: r === true ? true : r === false ? false : null,
          };
        });
        const numberOfPersons = responses.filter((r) => r.is_attending === true).length;
        supabase.functions
          .invoke("rsvp-notification", {
            body: {
              wedding_id: wedding?.id,
              invitation_link_id: invitees[0]?.invitation_link_id,
              wishes_message: trimmedMessage,
              responses,
              number_of_persons: numberOfPersons,
            },
          })
          .catch((err) => console.error("rsvp-notification error:", err));
      } catch (e) {
        console.error("Failed to dispatch RSVP notification:", e);
      }

      toast({
        title: "RSVP Submitted",
        description: "Thank you for your response!",
      });
    } catch (error) {
      console.error("Error submitting RSVP:", error);
      toast({
        title: "Error",
        description: "Failed to submit RSVP. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmittingRsvp(false);
    }
  };


  const handleDownloadCard = async () => {
    setDownloadingCard(true);
    try {
      await downloadCardAsImage("bachelor-card-preview", `bachelor-party-${wedding?.groom_name?.toLowerCase()}.png`);
      toast({
        title: "Success",
        description: "Card downloaded successfully!",
      });
    } catch (error) {
      console.error("Download error:", error);
      toast({
        title: "Error",
        description: "Failed to download card. Please try again.",
        variant: "destructive",
      });
    } finally {
      setDownloadingCard(false);
    }
  };

  const isRsvpDeadlinePassed = wedding?.rsvp_deadline ? parseLocalDate(wedding.rsvp_deadline) < new Date() : false;

  if (loading || (wedding && !envelopeAssetsReady)) {
    const hasNames = !!(wedding?.groom_name && wedding?.bride_name);
    const g = (wedding?.groom_name || "").charAt(0).toUpperCase();
    const b = (wedding?.bride_name || "").charAt(0).toUpperCase();
    return (
      <div className="fixed inset-0 w-screen overflow-hidden flex flex-col bg-gradient-soft" style={{ height: "100dvh", touchAction: "none" }}>
        <div className="flex-1 flex items-center justify-center">
          <div
            style={{
              position: "relative",
              width: 120,
              height: 120,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg
              width="120"
              height="120"
              viewBox="0 0 120 120"
              style={{
                position: "absolute",
                inset: 0,
                animation: "aurea-spin 1.6s linear infinite",
              }}
            >
              <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth="1.5" />
              <circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke="#865814"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeDasharray="40 300"
              />
            </svg>
            {hasNames && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  color: "#1a1a1a",
                  fontFamily: "'Cormorant Garamond', 'Playfair Display', serif",
                  letterSpacing: "0.05em",
                }}
              >
                <span style={{ fontSize: 34, fontWeight: 300 }}>{g}</span>
                <span
                  style={{
                    fontSize: 22,
                    fontStyle: "italic",
                    opacity: 0.7,
                    fontFamily: "'Cormorant Garamond', serif",
                  }}
                >
                  &amp;
                </span>
                <span style={{ fontSize: 34, fontWeight: 300 }}>{b}</span>
              </div>
            )}
            <style>{`@keyframes aurea-spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        </div>
        <div className="flex flex-col items-center gap-2 shrink-0" style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 24px)" }}>
          <span className="text-muted-foreground text-xs tracking-wide">Made for love, by</span>
          <img src={aureaLogoIcon} alt="Auréa Invites" className="w-8 h-8 opacity-80" />
        </div>
      </div>
    );
  }

  if (!wedding) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-soft px-4">
        <div className="text-center">
          <h1 className="text-4xl font-serif font-bold text-primary mb-4">Invitation Not Found</h1>
          <p className="text-lg text-muted-foreground">The wedding invitation you're looking for doesn't exist.</p>
        </div>
      </div>
    );
  }

  // Engagements have their own design-driven invite (no wedding template needed).
  if (isEngagementTemplate(wedding.template_type)) {
    const engagementDesign = getEngagementDesign(wedding);
    if (engagementDesign.format === "image") {
      return <EngagementImageView wedding={wedding} design={engagementDesign} gallery={gallery} watermark={wedding.status !== "published"} />;
    }
    return (
      <EngagementInvite
        wedding={wedding}
        design={engagementDesign}
        gallery={gallery}
        isPreview={isPreview}
        invitees={invitees}
        rsvpResponses={rsvpResponses}
        handleRsvpToggle={handleRsvpToggle}
        handleRsvpSubmit={handleRsvpSubmit}
        numberOfPersons={numberOfPersons ? parseInt(numberOfPersons) : 0}
        isRsvpDeadlinePassed={isRsvpDeadlinePassed}
        submittingRsvp={submittingRsvp}
      />
    );
  }

  if (!template) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-soft px-4">
        <div className="text-center">
          <h1 className="text-4xl font-serif font-bold text-primary mb-4">Template Not Found</h1>
          <p className="text-lg text-muted-foreground">Could not load the invitation template.</p>
        </div>
      </div>
    );
  }

  const getFieldValue = (fieldId: string, defaultValue: string) => {
    return fieldCustomizations[fieldId]?.text || defaultValue;
  };

  const getFieldStyle = (fieldId: string) => {
    const customization = fieldCustomizations[fieldId];
    if (!customization) return {};
    const { text, ...style } = customization;
    return style;
  };

  const content = (
    <>
      {wedding?.template_type?.includes("bachelor") && (
        <div className="fixed top-4 right-4 z-50">
          <Button
            onClick={handleDownloadCard}
            disabled={downloadingCard}
            className="bg-primary/90 hover:bg-primary shadow-lg"
          >
            {downloadingCard ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Downloading...
              </>
            ) : (
              <>
                <Download className="w-4 h-4 mr-2" />
                Download Card
              </>
            )}
          </Button>
        </div>
      )}
      <div id="bachelor-card-preview">
        <TemplateRenderer
          template={template}
          wedding={wedding}
          locations={locations}
          gallery={gallery}
          giftCards={(wedding as any)?._activeLink?.hide_gift_cards ? [] : giftCards}
          isOwner={isOwner}
          isPreview={canEdit}
          onFieldUpdate={updateFieldCustomization}
          getFieldValue={getFieldValue}
          getFieldStyle={getFieldStyle}
          invitees={invitees}
          rsvpResponses={rsvpResponses}
          handleRsvpToggle={handleRsvpToggle}
          handleRsvpSubmit={handleRsvpSubmit}
          numberOfPersons={numberOfPersons ? parseInt(numberOfPersons) : 0}
          isRsvpDeadlinePassed={isRsvpDeadlinePassed}
          submittingRsvp={submittingRsvp}
        >
          <div className="text-center text-white space-y-6">
            <h1 className="text-5xl md:text-7xl font-script">
              {wedding.groom_name} & {wedding.bride_name}
            </h1>
            <p className="text-xl md:text-2xl tracking-wide">
              {format(parseLocalDate(wedding.wedding_date), "MMMM dd, yyyy")}
            </p>
          </div>
        </TemplateRenderer>
      </div>
    </>
  );

  if (canEdit) {
    return (
      <EditableWeddingInvite wedding={wedding} onUpdate={setWedding}>
        {content}
      </EditableWeddingInvite>
    );
  }

  // Wrap with envelope animation if enabled.
  // Skip only when the owner is in edit mode (canEdit handled above).
  // Show in read-only previews and draft previews so users can verify it before publishing.
  if (wedding.envelope_animation_enabled) {
    const isPatrickLea = wedding.id === "9c455d24-7730-4442-accc-05346c83d20b";
    return (
      <EnvelopeAnimation
        groomName={wedding.groom_name}
        brideName={wedding.bride_name}
        weddingDate={wedding.wedding_date}
        primaryColor={wedding.custom_primary_color}
        accentColor={wedding.custom_accent_color}
        labelText={isPatrickLea ? "Wedding of" : undefined}
        conjunctionText={isPatrickLea ? "and" : undefined}
      >
        {content}
      </EnvelopeAnimation>
    );
  }

  return content;
};

export default WeddingInvite;
