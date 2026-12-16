import { useEffect, useRef, useState } from "react";
import bouquet from "@/assets/envelope/bouquet.webp";
import lace from "@/assets/envelope/lace.webp";
import waxSeal from "@/assets/envelope/wax-seal.webp";
import { prefersReducedMotion } from "@/components/templates/reverie/ReverieEffects";
import { OvalPhoto } from "./EnvelopeArt";
import { GOLD, INK, PAPER, WINE, WINE_DEEP, linerPattern, paperGrain, useBoxSize } from "./envelopeTheme";

/**
 * Opening screen for Envelope Ivory: an ivory envelope sealed in wine wax on ivory lace.
 * Tapping cracks the seal, swings the flap back onto its wine liner, and lifts the contents
 * out one after another: the bouquet, the couple's oval photo, the "you are invited" card
 * and a heart-shaped date card. Then the screen fades onto the invitation.
 */

// Timeline after the tap (ms)
const SEAL_AT = 0;
const FLAP_AT = 300;
const FLAP_HALF_MS = 420; // each half of the flap's swing
const FLAP_BEHIND_AT = FLAP_AT + FLAP_HALF_MS; // upright: from here the flap is drawn above the envelope, behind the contents
const RISE_AT = 1050;
const OPENING_REVEAL_AT = 3650; // the invitation starts to rise in as this screen fades
export const OPENING_DONE_MS = 4500;

const LABEL = '"Cinzel", "Cormorant Garamond", serif';
const SCRIPT = "var(--font-template-heading)";
const TITLE = "var(--font-template-title)";
const MONOGRAM = "var(--font-template-monogram)";

const ENVELOPE_PAPER = `${paperGrain(0.2)}, linear-gradient(162deg, #fffaf3 0%, #f6ecdf 55%, #efe2d1 100%)`;
const FLAP_PAPER = `${paperGrain(0.2)}, linear-gradient(180deg, #fbf4ea 0%, #f1e5d5 100%)`;
const LINER = `${linerPattern()}, linear-gradient(180deg, #7d2534 0%, #5a1624 100%)`;

const LEFT_HALF = "polygon(0 0, 53% 0, 47% 22%, 55% 41%, 46% 60%, 54% 79%, 49% 100%, 0 100%)";
const RIGHT_HALF = "polygon(53% 0, 100% 0, 100% 100%, 49% 100%, 54% 79%, 46% 60%, 55% 41%, 47% 22%)";

interface EnvelopeOpeningProps {
  opening: boolean;
  onOpen: () => void;
  onReveal: () => void;
  kicker: string;
  names: string;
  dateText: string;
  tapLabel: string;
  openLabel: string;
  invitedLabel: string;
  saveDateLabel: string;
  heartDate: string;
  initials: [string, string];
  photo?: { src: string; position: string } | null;
}

const KEYFRAMES = `
@keyframes ev-breathe { 0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: .55; } 50% { transform: translate(-50%, -50%) scale(1.16); opacity: 0; } }
@keyframes ev-float { from { transform: translateY(0) rotate(0deg); } to { transform: translateY(-7px) rotate(.6deg); } }
@keyframes ev-cue { 0%, 100% { transform: scaleX(.35); opacity: .4; } 50% { transform: scaleX(1); opacity: 1; } }
@keyframes ev-in { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
`;

export const EnvelopeOpening = ({
  opening,
  onOpen,
  onReveal,
  kicker,
  names,
  dateText,
  tapLabel,
  openLabel,
  invitedLabel,
  saveDateLabel,
  heartDate,
  initials,
  photo,
}: EnvelopeOpeningProps) => {
  const reduced = prefersReducedMotion();
  const [boxRef, box] = useBoxSize<HTMLDivElement>();
  const [step, setStep] = useState(0);
  const revealed = useRef(false);

  useEffect(() => {
    if (!opening) return;
    const reveal = () => {
      if (revealed.current) return;
      revealed.current = true;
      onReveal();
    };
    if (reduced) {
      setStep(5);
      reveal();
      return;
    }
    const timers = [
      window.setTimeout(() => setStep(1), SEAL_AT),
      window.setTimeout(() => setStep(2), FLAP_AT),
      window.setTimeout(() => setStep(3), FLAP_BEHIND_AT),
      window.setTimeout(() => setStep(4), RISE_AT),
      window.setTimeout(() => {
        setStep(5);
        reveal();
      }, OPENING_REVEAL_AT),
    ];
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [opening, reduced, onReveal]);

  const W = box.w || 320;
  const H = W * 0.66;
  const risen = step >= 4;
  const ease = "cubic-bezier(.16,.84,.24,1)";

  // Each piece of the contents is anchored to the envelope's bottom edge and slides up out of it.
  const piece = (opts: {
    width: number;
    height: number;
    bottom: number;
    hiddenShift: number;
    dx?: number;
    rotate?: number;
    delay: number;
    z: number;
    floatDelay?: number;
    children: React.ReactNode;
  }) => (
    <div
      style={{
        position: "absolute",
        left: "50%",
        bottom: opts.bottom,
        width: opts.width,
        height: opts.height,
        zIndex: opts.z,
        transform: `translateX(calc(-50% + ${(opts.dx || 0) * (risen ? 1 : 0.4)}px)) translateY(${risen ? 0 : opts.hiddenShift}px) rotate(${risen ? opts.rotate || 0 : 0}deg)`,
        transition: reduced ? "none" : `transform 1.55s ${ease} ${opts.delay}ms`,
      }}
    >
      <div
        style={{
          width: "100%",
          height: "100%",
          animation: risen && !reduced ? `ev-float 3.6s ease-in-out ${1600 + (opts.floatDelay || 0)}ms infinite alternate` : undefined,
        }}
      >
        {opts.children}
      </div>
    </div>
  );

  // Sizes, in pixels from the envelope's width
  const bw = W * 0.86;
  const bh = bw * 1.486;
  const bBottom = H * 0.3;
  const ow = W * 0.48;
  const oh = W * 0.62;
  const cw = W * 0.45;
  const ch = W * 0.31;
  const hw = W * 0.31;

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onOpen();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={openLabel}
      onClick={onOpen}
      onKeyDown={handleKey}
      className="focus-visible:outline-none"
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 40,
        minHeight: "100svh",
        overflow: "hidden",
        cursor: opening ? "default" : "pointer",
        backgroundColor: "#f3eadf",
        backgroundImage: `linear-gradient(180deg, rgba(251,247,241,.92) 0%, rgba(251,247,241,.35) 34%, rgba(251,247,241,0) 52%, rgba(244,236,226,.5) 100%), radial-gradient(120% 70% at 50% 62%, rgba(251,247,241,0) 40%, rgba(236,224,210,.75) 100%), url(${lace})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        opacity: step >= 5 ? 0 : 1,
        transform: step >= 5 ? "scale(1.05)" : "none",
        transition: reduced ? "opacity .4s ease" : "opacity .85s ease, transform 1s ease",
        pointerEvents: step >= 5 ? "none" : "auto",
        WebkitTapHighlightColor: "transparent",
      }}
    >
      <style>{KEYFRAMES}</style>

      {/* Heading over the lace */}
      <div
        className="text-center"
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: "max(7svh, 36px)",
          padding: "0 20px",
        }}
      >
        <div style={{ animation: reduced ? undefined : "ev-in 1.2s ease .2s both" }}>
          <p style={{ fontFamily: LABEL, fontSize: 10.5, letterSpacing: "0.36em", textTransform: "uppercase", color: WINE }}>{kicker}</p>
          <p style={{ fontFamily: TITLE, fontSize: "clamp(50px, 14vw, 66px)", lineHeight: 1.05, color: WINE, marginTop: 10 }}>{names}</p>
          <p dir="ltr" style={{ fontFamily: LABEL, fontSize: 11, letterSpacing: "0.3em", color: GOLD, marginTop: 6 }}>{dateText}</p>
        </div>
      </div>

      {/* The envelope */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "53%",
          width: "min(82vw, 360px)",
          transform: "translateX(-50%)",
        }}
      >
      <div
        ref={boxRef}
        style={{
          position: "relative",
          width: "100%",
          height: H,
          perspective: 1100,
          animation: reduced ? undefined : "ev-in 1.2s ease .35s both",
        }}
      >
        {/* inside of the envelope: the wine liner */}
        <div
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 1,
            borderRadius: 3,
            background: LINER,
            boxShadow: "0 34px 46px -22px rgba(74,19,32,.45), 0 4px 10px rgba(74,19,32,.12)",
          }}
        />

        {/* top flap, closed: ivory, hinged on the top edge. It lifts toward the viewer... */}
        <div
          aria-hidden
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: "100%",
            height: "58%",
            zIndex: 5,
            transformOrigin: "50% 0",
            transform: step >= 2 ? "rotateX(90deg)" : "rotateX(0deg)",
            transition: reduced ? "none" : `transform ${FLAP_HALF_MS}ms cubic-bezier(.55,.05,.85,.5)`,
            visibility: step >= 3 ? "hidden" : "visible",
            background: FLAP_PAPER,
            clipPath: "polygon(0 0, 100% 0, 50% 100%)",
          }}
        />
        {/* ...and settles back above the envelope, showing its wine liner */}
        <div
          aria-hidden
          style={{
            position: "absolute",
            left: 0,
            bottom: "100%",
            width: "100%",
            height: "58%",
            zIndex: 2,
            transformOrigin: "50% 100%",
            transform: step >= 3 ? "rotateX(0deg)" : "rotateX(-90deg)",
            transition: reduced ? "none" : `transform ${FLAP_HALF_MS + 120}ms cubic-bezier(.2,.6,.35,1)`,
            visibility: step >= 3 ? "visible" : "hidden",
            background: FLAP_PAPER,
            clipPath: "polygon(50% 0, 100% 100%, 0 100%)",
          }}
        >
          <div style={{ position: "absolute", inset: 0, background: LINER, clipPath: "polygon(50% 11%, 93.5% 100%, 6.5% 100%)" }} />
        </div>

        {/* soft shadow the closed flap casts on the pocket */}
        <svg
          aria-hidden
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: "100%",
            height: "60%",
            zIndex: 4,
            pointerEvents: "none",
            opacity: step >= 2 ? 0 : 1,
            transition: "opacity .3s ease",
          }}
        >
          <defs>
            <filter id="ev-flap-shadow" x="-10%" y="-10%" width="120%" height="130%">
              <feGaussianBlur stdDeviation="1.4" />
            </filter>
          </defs>
          <path d="M0 1.5 L50 99 L100 1.5" fill="none" stroke="rgba(74,19,32,.22)" strokeWidth="2.4" filter="url(#ev-flap-shadow)" />
        </svg>

        {/* what is inside, rising out of the envelope */}
        <div
          style={{
            position: "absolute",
            left: "-30%",
            right: "-30%",
            bottom: 0,
            height: H * 3.4,
            zIndex: 3,
            overflow: "hidden",
            pointerEvents: "none",
          }}
        >
          {piece({
            width: bw,
            height: bh,
            bottom: bBottom,
            hiddenShift: bh - H * 0.06,
            delay: 0,
            z: 1,
            floatDelay: 0,
            children: <img src={bouquet} alt="" draggable={false} style={{ width: "100%", height: "100%", display: "block" }} />,
          })}
          {photo &&
            piece({
              width: ow,
              height: oh,
              bottom: H * 0.88,
              hiddenShift: H * 0.88 + oh - H * 0.4,
              delay: 220,
              z: 2,
              floatDelay: 400,
              children: <OvalPhoto src={photo.src} position={photo.position} width="100%" height="100%" />,
            })}
          {piece({
            width: cw,
            height: ch,
            bottom: H * 0.9,
            hiddenShift: H * 0.9 + ch - H * 0.36,
            dx: -W * 0.3,
            rotate: -8,
            delay: 430,
            z: 3,
            floatDelay: 800,
            children: (
              <div
                className="flex flex-col items-center justify-center text-center"
                style={{
                  width: "100%",
                  height: "100%",
                  background: `${paperGrain(0.18)}, ${PAPER}`,
                  borderRadius: 2,
                  boxShadow: "0 16px 26px -14px rgba(74,19,32,.5), 0 1px 3px rgba(74,19,32,.12)",
                  outline: `1px solid ${WINE}`,
                  outlineOffset: -7,
                }}
              >
                <span style={{ fontFamily: SCRIPT, fontSize: W * 0.082, lineHeight: 1, color: WINE }}>{invitedLabel}</span>
                <span style={{ fontFamily: LABEL, fontSize: Math.max(7, W * 0.022), letterSpacing: "0.26em", color: INK, marginTop: W * 0.018, textTransform: "uppercase" }}>
                  {names}
                </span>
              </div>
            ),
          })}
          {piece({
            width: hw,
            height: hw * 0.92,
            bottom: H * 0.86,
            hiddenShift: H * 0.86 + hw - H * 0.36,
            dx: W * 0.31,
            rotate: 9,
            delay: 600,
            z: 3,
            floatDelay: 1200,
            children: (
              <svg viewBox="0 0 100 92" width="100%" height="100%" style={{ display: "block", overflow: "visible", filter: "drop-shadow(0 12px 12px rgba(74,19,32,.3))" }}>
                <defs>
                  <linearGradient id="ev-heart" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#fbefea" />
                    <stop offset="1" stopColor="#e9cdc3" />
                  </linearGradient>
                </defs>
                <path
                  d="M50 88 C 22 70, 4 52, 4 30 C 4 14, 16 4, 29 4 C 39 4, 46 10, 50 18 C 54 10, 61 4, 71 4 C 84 4, 96 14, 96 30 C 96 52, 78 70, 50 88 Z"
                  fill="url(#ev-heart)"
                  stroke={WINE}
                  strokeWidth="0.9"
                />
                <path
                  d="M50 81 C 26 65, 10 50, 10 31 C 10 18, 19 10, 29.5 10 C 38 10, 44 15, 50 24 C 56 15, 62 10, 70.5 10 C 81 10, 90 18, 90 31 C 90 50, 74 65, 50 81 Z"
                  fill="none"
                  stroke={WINE}
                  strokeWidth="0.4"
                  opacity="0.6"
                />
                <text x="50" y="38" textAnchor="middle" style={{ fontFamily: LABEL, fontSize: 6.4, letterSpacing: "0.18em", fill: WINE }}>
                  {saveDateLabel.toUpperCase()}
                </text>
                <text x="50" y="54" textAnchor="middle" style={{ fontFamily: LABEL, fontSize: 11.5, letterSpacing: "0.06em", fill: WINE_DEEP }}>
                  {heartDate}
                </text>
              </svg>
            ),
          })}
        </div>

        {/* the front pocket */}
        <div
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 4,
            borderRadius: 3,
            background: ENVELOPE_PAPER,
            clipPath: "polygon(0 0, 50% 53%, 100% 0, 100% 100%, 0 100%)",
          }}
        />
        <svg
          aria-hidden
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: 4, pointerEvents: "none" }}
        >
          <path d="M0 0.4 L50 53 L100 0.4" fill="none" stroke="rgba(74,19,32,.16)" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
          <path d="M0 100 L41 58.5 M100 100 L59 58.5" fill="none" stroke="rgba(110,78,60,.14)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        </svg>

        {/* wax seal with the couple's initials, cracking in two */}
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "57%",
            width: W * 0.27,
            height: W * 0.27,
            transform: "translate(-50%, -50%)",
            zIndex: 6,
            pointerEvents: "none",
          }}
        >
          {!opening && !reduced && (
            <span
              aria-hidden
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: "100%",
                height: "100%",
                borderRadius: "50%",
                boxShadow: `0 0 0 2px rgba(107,30,43,.35)`,
                animation: "ev-breathe 2.6s ease-out infinite",
              }}
            />
          )}
          {[LEFT_HALF, RIGHT_HALF].map((clip, i) => (
            <div
              key={clip}
              aria-hidden
              style={{
                position: "absolute",
                inset: 0,
                clipPath: clip,
                filter: "drop-shadow(0 6px 7px rgba(74,19,32,.35))",
                opacity: step >= 1 ? 0 : 1,
                transform: step >= 1 ? `translate(${i ? 22 : -22}px, 44px) rotate(${i ? 28 : -28}deg)` : "none",
                transition: reduced ? "none" : "transform .7s cubic-bezier(.5,0,.75,.35), opacity .38s ease .12s",
              }}
            >
              <img src={waxSeal} alt="" draggable={false} style={{ width: "100%", height: "100%", display: "block" }} />
              <span
                className="flex items-center justify-center"
                dir="ltr"
                style={{
                  position: "absolute",
                  inset: 0,
                  fontFamily: MONOGRAM,
                  fontSize: W * 0.068,
                  color: "#4c0e1a",
                  letterSpacing: "0.04em",
                  textShadow: "0 1px 0 rgba(255,214,214,.28), 0 -1px 1px rgba(0,0,0,.5)",
                }}
              >
                {initials[0]}
                <span style={{ fontSize: "0.55em", margin: "0 0.12em", opacity: 0.9 }}>&amp;</span>
                {initials[1]}
              </span>
            </div>
          ))}
        </div>

        {/* tap cue */}
        <div
          className="flex flex-col items-center"
          style={{
            position: "absolute",
            left: "50%",
            top: "100%",
            transform: "translateX(-50%)",
            marginTop: 30,
            whiteSpace: "nowrap",
            opacity: opening ? 0 : 1,
            transition: "opacity .4s ease",
          }}
        >
          <span style={{ fontFamily: LABEL, fontSize: 10, letterSpacing: "0.38em", textTransform: "uppercase", color: WINE }}>{tapLabel}</span>
          <span aria-hidden style={{ width: 46, height: 1, background: GOLD, marginTop: 10, animation: reduced ? undefined : "ev-cue 2.4s ease-in-out infinite" }} />
        </div>
      </div>
      </div>
    </div>
  );
};
