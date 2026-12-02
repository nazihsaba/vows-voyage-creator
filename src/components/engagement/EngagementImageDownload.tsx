import { useEffect, useRef, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { EngagementDesign } from "@/lib/engagementDesign";
import { renderEngagementImage, shareOrDownload } from "@/lib/engagementImage";
import EngagementImageCard, { EngagementImageCardWedding } from "./EngagementImageCard";

const fileNameFor = (wedding: EngagementImageCardWedding) =>
  `${[wedding.bride_name, wedding.groom_name, "engagement"]
    .filter(Boolean)
    .join("-")
    .toLowerCase()
    .replace(/[^a-z0-9؀-ۿ]+/g, "-")}.png`;

type GalleryImage = { id: string; image_url: string; position_y?: number | null };

interface Props extends Omit<ButtonProps, "onClick"> {
  wedding: EngagementImageCardWedding & { id?: string };
  /** Gallery photos; loaded from the database when not given. */
  gallery?: GalleryImage[];
  design: EngagementDesign;
  label?: string;
}

/**
 * A button that renders the engagement's WhatsApp image off-screen and
 * shares/downloads it. Only show it for paid (published) image engagements.
 */
const EngagementImageDownload = ({ wedding, design, gallery, label = "Download WhatsApp image", ...buttonProps }: Props) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [loadedGallery, setLoadedGallery] = useState<GalleryImage[]>([]);
  const needsGallery = !gallery && !!wedding.id && !design.hidden.includes("gallery");

  useEffect(() => {
    if (!needsGallery) return;
    let cancelled = false;
    supabase
      .from("gallery_images")
      .select("id, image_url, position_y")
      .eq("wedding_id", wedding.id!)
      .order("image_order")
      .then(({ data }) => {
        if (!cancelled) setLoadedGallery(data || []);
      });
    return () => {
      cancelled = true;
    };
  }, [needsGallery, wedding.id]);
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();

  const handleClick = async () => {
    if (!cardRef.current) return;
    setBusy(true);
    try {
      const file = await renderEngagementImage(cardRef.current, fileNameFor(wedding));
      await shareOrDownload(file);
    } catch (err) {
      console.error("Engagement image download failed:", err);
      toast({ title: "Couldn't create the image", description: "Please try again.", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button {...buttonProps} onClick={handleClick} disabled={busy || buttonProps.disabled}>
        {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
        {label}
      </Button>
      {/* Full-size card kept off-screen so the capture is exactly 1080 × 1350. */}
      <div aria-hidden style={{ position: "fixed", left: -20000, top: 0, pointerEvents: "none" }}>
        <EngagementImageCard ref={cardRef} wedding={wedding} design={design} gallery={gallery ?? loadedGallery} />
      </div>
    </>
  );
};

export default EngagementImageDownload;
