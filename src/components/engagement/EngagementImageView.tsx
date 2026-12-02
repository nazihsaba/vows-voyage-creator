import { useEffect, useRef, useState } from "react";
import { ENGAGEMENT_IMAGE_SIZE, EngagementDesign, resolvePalette } from "@/lib/engagementDesign";
import EngagementImageCard, { EngagementImageCardWedding } from "./EngagementImageCard";

/**
 * Full-page view of an image-type engagement (what /invite/... shows for it):
 * just the picture, scaled to fit the screen. Image engagements don't get the
 * interactive web invite — that is the Link option.
 */
const EngagementImageView = ({
  wedding,
  design,
  gallery,
  watermark,
}: {
  wedding: EngagementImageCardWedding;
  design: EngagementDesign;
  gallery?: { id: string; image_url: string; position_y?: number | null }[];
  watermark?: boolean;
}) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.4);
  const palette = resolvePalette(design);

  useEffect(() => {
    const update = () => {
      const w = boxRef.current?.clientWidth || window.innerWidth;
      const byWidth = w / ENGAGEMENT_IMAGE_SIZE.width;
      const byHeight = (window.innerHeight - 48) / ENGAGEMENT_IMAGE_SIZE.height;
      setScale(Math.min(byWidth, byHeight, 0.6));
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return (
    <div className="flex min-h-[100dvh] items-center justify-center p-6" style={{ background: palette.soft }}>
      <div ref={boxRef} className="flex w-full max-w-[648px] justify-center">
        <div
          className="overflow-hidden rounded-xl shadow-2xl"
          style={{ width: ENGAGEMENT_IMAGE_SIZE.width * scale, height: ENGAGEMENT_IMAGE_SIZE.height * scale }}
        >
          <div style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}>
            <EngagementImageCard wedding={wedding} design={design} gallery={gallery} watermark={watermark} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default EngagementImageView;
