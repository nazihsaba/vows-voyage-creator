import { useLayoutEffect, useRef, useState } from "react";
import { ENGAGEMENT_IMAGE_SIZE, EngagementDesign, resolvePalette, withAlpha } from "@/lib/engagementDesign";
import { getPreviewDates } from "@/lib/previewDates";
import EngagementImageCard from "./EngagementImageCard";

const previewDates = getPreviewDates();

const SAMPLE = {
  bride_name: "Maya",
  groom_name: "Karim",
  wedding_date: previewDates.weddingDateString,
  rsvp_deadline: previewDates.rsvpDeadlineString,
};

/**
 * A design's card in the dashboard: the real invitation (its WhatsApp image),
 * scaled down and set like a printed card on a table in the palette's soft tone.
 */
const EngagementDesignThumb = ({ design }: { design: EngagementDesign }) => {
  const palette = resolvePalette(design);
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.14);

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const update = () => {
      const h = box.clientHeight * 0.84;
      const w = box.clientWidth * 0.8;
      setScale(Math.max(0.05, Math.min(h / ENGAGEMENT_IMAGE_SIZE.height, w / ENGAGEMENT_IMAGE_SIZE.width)));
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  // Like a printed card: the cover, plus the venue and reply line where the layout has room for them.
  const modern = design.layout === "modern";
  const thumbDesign: EngagementDesign = {
    ...design,
    hosts: "The Haddad & Khoury families",
    venueName: modern ? "Le Jardin, Beirut" : "",
    venueTime: modern ? "19:30" : "",
    hidden: modern ? ["message", "countdown", "gallery"] : ["message", "countdown", "location", "rsvp", "gallery"],
  };

  return (
    <div
      ref={boxRef}
      aria-hidden
      className="relative flex h-full w-full items-center justify-center overflow-hidden"
      style={{
        background: palette.dark
          ? `radial-gradient(90% 80% at 50% 18%, ${withAlpha(palette.accent, 0.16)} 0%, rgba(0,0,0,0) 65%), ${palette.soft}`
          : `radial-gradient(120% 90% at 50% 20%, #ffffff 0%, ${palette.soft} 70%)`,
      }}
    >
      <div
        className="transition-transform duration-500 group-hover:scale-[1.04]"
        style={{
          width: ENGAGEMENT_IMAGE_SIZE.width * scale,
          height: ENGAGEMENT_IMAGE_SIZE.height * scale,
          boxShadow: "0 18px 34px -16px rgba(40,28,20,.45), 0 2px 6px rgba(40,28,20,.12)",
          borderRadius: 3,
          overflow: "hidden",
        }}
      >
        <div style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}>
          <EngagementImageCard wedding={SAMPLE} design={thumbDesign} />
        </div>
      </div>
    </div>
  );
};

export default EngagementDesignThumb;
