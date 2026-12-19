import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { prefersReducedMotion, useInView } from "@/components/templates/reverie/ReverieEffects";
import { GOLD, GOLD_LIGHT, ON_DARK, PAPER, WALL_DEEP } from "./rideauxTheme";

/**
 * Rideaux gallery: the couple's photos hung on the plaster wall like a salon gallery, in
 * thin gilt frames with ivory mats, arched and square frames mixed, two staggered columns.
 * Each frame settles in as it scrolls into view; tapping one opens it full screen on deep
 * cocoa, with swipe, arrow keys and Escape.
 */

export interface RideauxGalleryImage {
  id?: string;
  image_url: string;
  alt_text?: string | null;
  position_y?: number | null;
}

const objectPosition = (img: RideauxGalleryImage) => `50% ${Math.min(100, Math.max(0, img.position_y ?? 50))}%`;

// frame shapes in turn: a tall arch, a portrait, a square, a portrait
const SHAPES = [
  { radius: "999px 999px 2px 2px", ratio: "3 / 4.3" },
  { radius: "2px", ratio: "4 / 5" },
  { radius: "2px", ratio: "1 / 1" },
  { radius: "999px 999px 2px 2px", ratio: "3 / 4" },
];

const Frame = ({ image, index, label, onOpen }: { image: RideauxGalleryImage; index: number; label: string; onOpen: () => void }) => {
  const { ref, inView } = useInView<HTMLButtonElement>({ rootMargin: "0px 0px -8% 0px", threshold: 0 });
  const shown = inView || prefersReducedMotion();
  const shape = SHAPES[index % SHAPES.length];
  // each frame hangs a hair off true, as real frames do
  const tilt = [0.5, -0.4, 0.3, -0.6][index % 4];
  return (
    <button
      ref={ref}
      type="button"
      onClick={onOpen}
      aria-label={label}
      className="block w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b2925f]"
      style={{
        padding: 7,
        background: `linear-gradient(135deg, #fffdf8, ${PAPER} 60%, #f1eadd)`,
        borderRadius: shape.radius,
        boxShadow: `0 0 0 1px ${GOLD}, 0 0 0 3px #fbf6ec, 0 0 0 3.6px rgba(178,146,95,.55), 0 22px 30px -20px rgba(60,44,28,.5), 0 2px 5px rgba(60,44,28,.12)`,
        transform: shown ? `rotate(${tilt}deg)` : `translateY(26px) rotate(${tilt}deg)`,
        opacity: shown ? 1 : 0,
        transition: `opacity .8s ease ${(index % 2) * 140}ms, transform 1.1s cubic-bezier(.2,.75,.2,1) ${(index % 2) * 140}ms`,
        cursor: "zoom-in",
      }}
    >
      <span className="relative block overflow-hidden" style={{ aspectRatio: shape.ratio, background: WALL_DEEP, borderRadius: shape.radius }}>
        <img
          src={image.image_url}
          alt={image.alt_text || ""}
          loading="lazy"
          draggable={false}
          style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: objectPosition(image), display: "block" }}
        />
        {/* glass and the mat's bevel */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ borderRadius: shape.radius, boxShadow: "inset 0 0 0 1px rgba(255,253,248,.5), inset 0 3px 8px rgba(40,30,20,.22)", background: "linear-gradient(125deg, rgba(255,255,255,.14) 0%, rgba(255,255,255,0) 38%)" }}
        />
      </span>
    </button>
  );
};

export const RideauxGallery = ({
  images,
  labels,
}: {
  images: RideauxGalleryImage[];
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

  const columns = [images.map((img, i) => ({ img, i })).filter(({ i }) => i % 2 === 0), images.map((img, i) => ({ img, i })).filter(({ i }) => i % 2 === 1)];
  const roundButton: React.CSSProperties = { width: 42, height: 42, color: ON_DARK, border: "1px solid rgba(226,209,172,.5)" };

  return (
    <>
      <div className="mx-auto flex items-start" style={{ gap: 18, maxWidth: 540, padding: "0 8px" }}>
        {columns.map((col, c) =>
          col.length ? (
            <div key={c} className="flex flex-1 flex-col" style={{ gap: 26, marginTop: c === 1 ? 48 : 0, minWidth: 0 }}>
              {col.map(({ img, i }) => (
                <Frame key={img.id || img.image_url} image={img} index={i} label={labels.open(i + 1)} onOpen={() => setActive(i)} />
              ))}
            </div>
          ) : null,
        )}
      </div>

      {active !== null && images[active] && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 flex items-center justify-center"
          style={{ zIndex: 80, background: "rgba(36,28,22,.96)", animation: "ri-fade .35s ease both" }}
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
              border: `7px solid ${PAPER}`,
              outline: `1px solid ${GOLD_LIGHT}`,
              outlineOffset: -11,
              boxShadow: "0 30px 60px rgba(0,0,0,.45)",
              animation: "ri-fade .45s ease both",
            }}
          />
          <button
            type="button"
            aria-label={labels.close}
            onClick={() => setActive(null)}
            className="absolute flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2d1ac]"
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
                className="absolute flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2d1ac]"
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
                className="absolute flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2d1ac]"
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
