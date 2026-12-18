import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { prefersReducedMotion, useInView } from "@/components/templates/reverie/ReverieEffects";
import { GOLD_LIGHT, ON_DARK, PAPER, SAGE_MIST } from "./porcelaineTheme";

/**
 * Porcelaine gallery: the couple's photos in arched porcelain frames with a fine cobalt
 * rule, the first one wide across the top. Frames rise in as they scroll into view;
 * tapping one opens it full screen on deep cobalt, with swipe, arrow keys and Escape.
 */

export interface PorcelaineGalleryImage {
  id?: string;
  image_url: string;
  alt_text?: string | null;
  position_y?: number | null;
}

const objectPosition = (img: PorcelaineGalleryImage) => `50% ${Math.min(100, Math.max(0, img.position_y ?? 50))}%`;

const ARCH = "999px 999px 4px 4px";

/** One photo in a true arch: an ivory mat edged in gold, with a fine light hairline over the photo. */
const Frame = ({ image, index, wide, label, onOpen }: { image: PorcelaineGalleryImage; index: number; wide: boolean; label: string; onOpen: () => void }) => {
  const { ref, inView } = useInView<HTMLButtonElement>({ rootMargin: "0px 0px -10% 0px", threshold: 0 });
  const shown = inView || prefersReducedMotion();
  return (
    <button
      ref={ref}
      type="button"
      onClick={onOpen}
      aria-label={label}
      className="block w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b39460]"
      style={{
        gridColumn: wide ? "1 / -1" : undefined,
        width: wide ? "min(100%, 400px)" : undefined,
        justifySelf: "center",
        padding: 6,
        background: PAPER,
        borderRadius: ARCH,
        boxShadow: `0 0 0 1px rgba(179,148,96,.7), 0 26px 38px -26px rgba(60,52,36,.45)`,
        transform: shown ? "none" : "translateY(28px)",
        opacity: shown ? 1 : 0,
        transition: `opacity .8s ease ${(index % 2) * 130}ms, transform 1s cubic-bezier(.2,.75,.2,1) ${(index % 2) * 130}ms`,
        cursor: "zoom-in",
      }}
    >
      <span className="relative block overflow-hidden" style={{ aspectRatio: wide ? "4 / 5" : "3 / 4.2", background: SAGE_MIST, borderRadius: ARCH }}>
        <img
          src={image.image_url}
          alt={image.alt_text || ""}
          loading="lazy"
          draggable={false}
          style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: objectPosition(image), display: "block" }}
        />
        <span aria-hidden className="pointer-events-none absolute" style={{ inset: wide ? 10 : 7, borderRadius: ARCH, border: "1px solid rgba(255,253,249,.75)" }} />
      </span>
    </button>
  );
};

export const PorcelaineGallery = ({
  images,
  labels,
}: {
  images: PorcelaineGalleryImage[];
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

  const roundButton: React.CSSProperties = { width: 42, height: 42, color: ON_DARK, border: "1px solid rgba(227,210,168,.5)" };

  return (
    <>
      <div className="grid grid-cols-2 mx-auto" style={{ gap: "22px 16px", maxWidth: 520, padding: "0 4px" }}>
        {images.map((img, i) => (
          <Frame
            key={img.id || img.image_url}
            image={img}
            index={i}
            wide={i === 0 && images.length % 2 === 1}
            label={labels.open(i + 1)}
            onOpen={() => setActive(i)}
          />
        ))}
      </div>

      {active !== null && images[active] && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 flex items-center justify-center"
          style={{ zIndex: 80, background: "rgba(28,36,30,.96)", animation: "po-fade .35s ease both" }}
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
              border: `6px solid ${PAPER}`,
              outline: `1px solid ${GOLD_LIGHT}`,
              outlineOffset: -10,
              boxShadow: "0 30px 60px rgba(0,0,0,.45)",
              animation: "po-fade .45s ease both",
            }}
          />
          <button
            type="button"
            aria-label={labels.close}
            onClick={() => setActive(null)}
            className="absolute flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e3d2a8]"
            style={{ top: 16, right: 16, ...roundButton }}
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
                className="absolute flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e3d2a8]"
                style={{ left: 12, top: "50%", marginTop: -21, ...roundButton }}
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
                className="absolute flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e3d2a8]"
                style={{ right: 12, top: "50%", marginTop: -21, ...roundButton }}
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <p dir="ltr" className="absolute" style={{ bottom: 18, left: 0, right: 0, textAlign: "center", color: ON_DARK, fontSize: 12, letterSpacing: "0.3em" }}>
                {active + 1} / {count}
              </p>
            </>
          )}
        </div>
      )}
    </>
  );
};
