import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { prefersReducedMotion, useInView } from "@/components/templates/reverie/ReverieEffects";
import { Heart } from "./EnvelopeArt";
import { ON_WINE, PAPER, WINE, paperGrain } from "./envelopeTheme";

/**
 * Envelope Ivory gallery: the couple's photos as ivory instant prints, scattered at
 * small angles in two columns. Each print drops in as it scrolls into view; tapping one
 * opens it full screen on wine, with swipe, arrow keys and Escape.
 */

export interface EnvelopeGalleryImage {
  id?: string;
  image_url: string;
  alt_text?: string | null;
  position_y?: number | null;
}

const TILTS = [-3.2, 2.4, 2.1, -2.6, -1.6, 3];
const objectPosition = (img: EnvelopeGalleryImage) => `50% ${Math.min(100, Math.max(0, img.position_y ?? 50))}%`;

const Print = ({ image, index, label, onOpen }: { image: EnvelopeGalleryImage; index: number; label: string; onOpen: () => void }) => {
  const { ref, inView } = useInView<HTMLButtonElement>({ rootMargin: "0px 0px -10% 0px", threshold: 0 });
  const shown = inView || prefersReducedMotion();
  const tilt = TILTS[index % TILTS.length];
  return (
    <button
      ref={ref}
      type="button"
      onClick={onOpen}
      aria-label={label}
      className="block w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b8976a]"
      style={{
        padding: "9px 9px 34px",
        background: `${paperGrain(0.16)}, ${PAPER}`,
        borderRadius: 2,
        boxShadow: "0 18px 30px -18px rgba(74,19,32,.45), 0 2px 5px rgba(74,19,32,.1)",
        transform: shown ? `rotate(${tilt}deg)` : `translateY(26px) rotate(${tilt * 2.2}deg)`,
        opacity: shown ? 1 : 0,
        transition: `opacity .8s ease ${(index % 2) * 140}ms, transform 1.1s cubic-bezier(.2,.75,.2,1) ${(index % 2) * 140}ms`,
        marginTop: index % 2 === 1 && index < 2 ? 38 : 0,
        cursor: "zoom-in",
        position: "relative",
      }}
    >
      <span className="block overflow-hidden" style={{ aspectRatio: "4 / 5", background: "#efe5d8" }}>
        <img
          src={image.image_url}
          alt={image.alt_text || ""}
          loading="lazy"
          draggable={false}
          style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: objectPosition(image), display: "block" }}
        />
      </span>
      <Heart size={11} color={WINE} style={{ position: "absolute", left: "50%", bottom: 12, transform: "translateX(-50%)", opacity: 0.75 }} />
    </button>
  );
};

export const EnvelopeGallery = ({
  images,
  labels,
}: {
  images: EnvelopeGalleryImage[];
  labels: { open: (n: number) => string; close: string; previous: string; next: string };
}) => {
  const [active, setActive] = useState<number | null>(null);
  const touchX = useRef<number | null>(null);
  const count = images.length;

  const go = useCallback((delta: number) => setActive((i) => (i === null ? i : (i + delta + count) % count)), [count]);

  useEffect(() => {
    if (active === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActive(null);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [active, go]);

  return (
    <>
      <div className="grid grid-cols-2 mx-auto" style={{ gap: "26px 18px", maxWidth: 520, padding: "0 6px" }}>
        {images.map((img, i) => (
          <Print key={img.id || img.image_url} image={img} index={i} label={labels.open(i + 1)} onOpen={() => setActive(i)} />
        ))}
      </div>

      {active !== null && images[active] && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 flex items-center justify-center"
          style={{ zIndex: 80, background: "rgba(42,10,18,.95)", animation: "ev-in .35s ease both" }}
          onClick={() => setActive(null)}
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            touchX.current = null;
            if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          }}
        >
          <img
            key={images[active].image_url}
            src={images[active].image_url}
            alt={images[active].alt_text || ""}
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: "92vw",
              maxHeight: "82svh",
              objectFit: "contain",
              border: `8px solid ${PAPER}`,
              borderBottomWidth: 30,
              boxShadow: "0 30px 60px rgba(0,0,0,.45)",
              animation: "ev-in .45s ease both",
            }}
          />
          <button
            type="button"
            aria-label={labels.close}
            onClick={() => setActive(null)}
            className="absolute flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e6d2ab]"
            style={{ top: 16, right: 16, width: 42, height: 42, color: ON_WINE, border: "1px solid rgba(246,235,227,.4)" }}
          >
            <X className="h-5 w-5" />
          </button>
          {count > 1 && (
            <>
              <button
                type="button"
                aria-label={labels.previous}
                onClick={(e) => {
                  e.stopPropagation();
                  go(-1);
                }}
                className="absolute flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e6d2ab]"
                style={{ left: 12, top: "50%", width: 42, height: 42, marginTop: -21, color: ON_WINE, border: "1px solid rgba(246,235,227,.4)" }}
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label={labels.next}
                onClick={(e) => {
                  e.stopPropagation();
                  go(1);
                }}
                className="absolute flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e6d2ab]"
                style={{ right: 12, top: "50%", width: 42, height: 42, marginTop: -21, color: ON_WINE, border: "1px solid rgba(246,235,227,.4)" }}
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <p dir="ltr" className="absolute" style={{ bottom: 18, left: 0, right: 0, textAlign: "center", color: ON_WINE, fontSize: 12, letterSpacing: "0.3em" }}>
                {active + 1} / {count}
              </p>
            </>
          )}
        </div>
      )}
    </>
  );
};
