import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import bouquet from "@/assets/envelope/bouquet.webp";
import silk from "@/assets/envelope/silk.webp";
import waxSeal from "@/assets/envelope/wax-seal.webp";
import { prefersReducedMotion } from "@/components/templates/reverie/ReverieEffects";
import { Filigree, OvalPhoto } from "./EnvelopeArt";
import { BLUSH, GOLD, GOLD_LIGHT, INK, ON_WINE, PAPER, WINE, WINE_DEEP, linerPattern, paperGrain, seeded, useBoxSize } from "./envelopeTheme";

/**
 * Opening screen for Envelope Ivory, on wine silk under a warm spotlight with gold
 * sparkles and drifting rose petals. The ivory envelope has a lace-scalloped flap with
 * gold foil lines and is tied with a wine satin ribbon under its wax seal; the guest's
 * name sits beneath it. Tapping slips the ribbon off, cracks the seal, swings the flap
 * back onto its wine liner and lifts the contents out (the bouquet, the couple's oval
 * photo, the "you are invited" card and a heart date card) in a little burst of gold.
 * Then a soft ivory glow carries the guest into the invitation. A second tap skips ahead.
 */

// Timeline after the tap (ms)
const RIBBON_AT = 0;
const SEAL_AT = 380;
const FLAP_AT = 680;
const FLAP_HALF_MS = 420; // each half of the flap's swing
const FLAP_BEHIND_AT = FLAP_AT + FLAP_HALF_MS; // upright: from here the flap is drawn above the envelope, behind the contents
const RISE_AT = 1380;
const GLOW_AT = 3750;
const FADE_AT = 4150;
const FADE_MS = 850;

const LABEL = '"Cinzel", "Cormorant Garamond", serif';
const SCRIPT = "var(--font-template-heading)";
const TITLE = "var(--font-template-title)";
const MONOGRAM = "var(--font-template-monogram)";

const ENVELOPE_PAPER = `${paperGrain(0.2)}, linear-gradient(162deg, #fffaf3 0%, #f6ecdf 55%, #efe2d1 100%)`;
const LINER = `${linerPattern()}, linear-gradient(180deg, #7d2534 0%, #5a1624 100%)`;
const SATIN = "linear-gradient(180deg, #3f0f1a 0%, #7d2534 22%, #a24b58 42%, #7d2534 60%, #551522 100%)";
const IVORY_GLOW = "radial-gradient(circle at 50% 50%, rgba(251,247,241,.97) 0%, rgba(251,247,241,.78) 42%, rgba(251,247,241,.2) 80%, rgba(251,247,241,0) 100%)";

const LEFT_HALF = "polygon(0 0, 53% 0, 47% 22%, 55% 41%, 46% 60%, 54% 79%, 49% 100%, 0 100%)";
const RIGHT_HALF = "polygon(53% 0, 100% 0, 100% 100%, 49% 100%, 54% 79%, 46% 60%, 55% 41%, 47% 22%)";

const SEAL_Y = 0.57; // the seal (and the ribbon) sit at the flap's tip
const FLAP_H = 0.58;

interface EnvelopeOpeningProps {
  opening: boolean;
  onOpen: () => void;
  onReveal: () => void;
  onDone: () => void;
  kicker: string;
  names: string;
  dateText: string;
  tapLabel: string;
  skipLabel: string;
  openLabel: string;
  guestLabel: string;
  guestName: string;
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
@keyframes ev-arrive { from { opacity: 0; transform: translateY(-46px) rotate(4deg) scale(.95); } 70% { opacity: 1; } to { opacity: 1; transform: none; } }
@keyframes ev-hover { from { transform: translateY(0) rotate(0deg); } to { transform: translateY(-7px) rotate(-.5deg); } }
@keyframes ev-ground { from { transform: scaleX(1); opacity: .8; } to { transform: scaleX(.88); opacity: .5; } }
@keyframes ev-sheen { 0% { background-position: 160% 0; } 55%, 100% { background-position: -60% 0; } }
@keyframes ev-twinkle { 0%, 100% { opacity: 0; transform: scale(.3); } 50% { opacity: 1; transform: scale(1); } }
@keyframes ev-fall { from { transform: translate3d(0, -14vh, 0); } to { transform: translate3d(0, 118vh, 0); } }
@keyframes ev-flutter { from { transform: rotate3d(1, .35, .2, 0deg); } to { transform: rotate3d(1, .35, .2, 360deg); } }
@keyframes ev-sway { from { transform: translateX(-22px) rotate(-25deg); } to { transform: translateX(22px) rotate(25deg); } }
@keyframes ev-glow { 0%, 100% { opacity: .7; transform: translate(-50%, -50%) scale(1); } 50% { opacity: 1; transform: translate(-50%, -50%) scale(1.06); } }
@keyframes ev-burst { 0% { opacity: 0; transform: translate(0, 0) scale(.5); } 18% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(1); } }
`;

/** Points along the flap's two lace edges (corners left out, tip once). */
const flapPoints = (w: number, fh: number, up: boolean) => {
  const len = Math.hypot(w / 2, fh);
  const n = Math.max(6, Math.round(len / 10.5));
  const pts: Array<[number, number]> = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    pts.push([(t * w) / 2, up ? fh - t * fh : t * fh]);
  }
  for (let i = n - 1; i >= 1; i--) {
    const t = i / n;
    pts.push([w - (t * w) / 2, up ? fh - t * fh : t * fh]);
  }
  return pts;
};

/** The flap in ivory paper with a scalloped lace edge and two gold foil lines. */
const LaceFlap = ({ w, fh, up = false }: { w: number; fh: number; up?: boolean }) => {
  const id = `ev-flap-${useId().replace(/:/g, "")}`;
  const pts = useMemo(() => flapPoints(w, fh, up), [w, fh, up]);
  const tri = up ? `M0 ${fh} L${w / 2} 0 L${w} ${fh} Z` : `M0 0 L${w / 2} ${fh} L${w} 0 Z`;
  const foil = (s: number) =>
    up
      ? `M${w / 2 - (s * w) / 2} ${fh} L${w / 2} ${fh - s * fh} L${w / 2 + (s * w) / 2} ${fh}`
      : `M${w / 2 - (s * w) / 2} 0 L${w / 2} ${s * fh} L${w / 2 + (s * w) / 2} 0`;
  return (
    <svg
      aria-hidden
      width={w}
      height={fh}
      style={{ position: "absolute", left: 0, top: 0, overflow: "visible", filter: "drop-shadow(0 2px 2px rgba(74,19,32,.22))" }}
    >
      <defs>
        <linearGradient id={id} x1="0" y1={up ? "1" : "0"} x2="0" y2={up ? "0" : "1"}>
          <stop offset="0" stopColor="#fdf7ee" />
          <stop offset="1" stopColor="#efe2d0" />
        </linearGradient>
      </defs>
      {pts.map(([x, y], i) => (
        <circle key={`o${i}`} cx={x} cy={y} r={5.5} fill="none" stroke={GOLD} strokeOpacity={0.8} strokeWidth={0.7} />
      ))}
      {pts.map(([x, y], i) => (
        <circle key={`f${i}`} cx={x} cy={y} r={5.1} fill="#f2e6d6" />
      ))}
      <path d={tri} fill={`url(#${id})`} />
      {pts.map(([x, y], i) => (
        <circle key={`e${i}`} cx={x} cy={y} r={1.25} fill="#e6d7c4" stroke={GOLD} strokeWidth={0.45} strokeOpacity={0.85} />
      ))}
      <path d={foil(up ? 0.93 : 0.87)} fill="none" stroke={GOLD} strokeWidth={1} strokeOpacity={0.9} />
      <path d={foil(up ? 0.9 : 0.82)} fill="none" stroke={GOLD} strokeWidth={0.5} strokeOpacity={0.7} />
    </svg>
  );
};

/** Gold sparkles twinkling over the silk. */
const Sparkles = () => {
  const dots = useMemo(() => {
    const rand = seeded(23);
    return Array.from({ length: 22 }, () => ({
      left: rand() * 100,
      top: rand() * 100,
      size: 1.5 + rand() * 2.8,
      dur: 2.4 + rand() * 2.6,
      delay: -rand() * 5,
    }));
  }, []);
  return (
    <div aria-hidden className="pointer-events-none" style={{ position: "absolute", inset: 0 }}>
      {dots.map((d, i) => (
        <span
          key={i}
          style={{
            position: "absolute",
            left: `${d.left}%`,
            top: `${d.top}%`,
            width: d.size,
            height: d.size,
            borderRadius: "50%",
            background: GOLD_LIGHT,
            boxShadow: `0 0 ${d.size * 3}px ${GOLD_LIGHT}`,
            animation: `ev-twinkle ${d.dur}s ease-in-out ${d.delay}s infinite`,
          }}
        />
      ))}
    </div>
  );
};

/** Blush rose petals drifting down, fluttering as they fall. */
const Petals = () => {
  const petals = useMemo(() => {
    const rand = seeded(41);
    const tones = [BLUSH, "#f4e4dd", "#dcaaa1", "#e9c7bd"];
    return Array.from({ length: 10 }, (_, i) => ({
      left: 3 + ((i * 10.3 + rand() * 8) % 94),
      size: 13 + rand() * 11,
      dur: 12 + rand() * 9,
      delay: -rand() * 21,
      sway: 3.2 + rand() * 2.6,
      flutter: 2.6 + rand() * 2.4,
      opacity: 0.55 + rand() * 0.35,
      tone: tones[i % tones.length],
    }));
  }, []);
  return (
    <div aria-hidden className="pointer-events-none" style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      {petals.map((p, i) => (
        <span key={i} style={{ position: "absolute", top: 0, left: `${p.left}%`, animation: `ev-fall ${p.dur}s linear ${p.delay}s infinite` }}>
          <span style={{ display: "block", animation: `ev-sway ${p.sway}s ease-in-out ${p.delay}s infinite alternate` }}>
            <svg
              width={p.size}
              height={p.size * 1.1}
              viewBox="0 0 20 22"
              style={{ display: "block", opacity: p.opacity, animation: `ev-flutter ${p.flutter}s linear infinite`, filter: "drop-shadow(0 2px 3px rgba(14,2,5,.35))" }}
            >
              <path d="M10 1 C 17 5, 20 13, 10 21 C 0 13, 3 5, 10 1 Z" fill={p.tone} />
              <path d="M10 3 C 12 9, 12 14, 10 19" fill="none" stroke="#c98d84" strokeOpacity="0.45" strokeWidth="0.6" />
            </svg>
          </span>
        </span>
      ))}
    </div>
  );
};

export const EnvelopeOpening = ({
  opening,
  onOpen,
  onReveal,
  onDone,
  kicker,
  names,
  dateText,
  tapLabel,
  skipLabel,
  openLabel,
  guestLabel,
  guestName,
  invitedLabel,
  saveDateLabel,
  heartDate,
  initials,
  photo,
}: EnvelopeOpeningProps) => {
  const reduced = prefersReducedMotion();
  const [boxRef, box] = useBoxSize<HTMLDivElement>();
  const [step, setStep] = useState(0);
  const timers = useRef<number[]>([]);
  const started = useRef(false);
  const finished = useRef(false);
  // Latest callbacks, so a parent re-render never restarts the timeline.
  const callbacks = useRef({ onReveal, onDone });
  callbacks.current = { onReveal, onDone };

  const clearTimers = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);
  useEffect(() => clearTimers, [clearTimers]);

  // Fade this screen away, show the invitation, and tell the template once the fade is over.
  const finish = useCallback(
    (fadeMs: number) => {
      if (finished.current) return;
      finished.current = true;
      clearTimers();
      setStep(8);
      callbacks.current.onReveal();
      timers.current.push(window.setTimeout(() => callbacks.current.onDone(), fadeMs));
    },
    [clearTimers],
  );

  useEffect(() => {
    if (!opening || started.current) return;
    started.current = true;
    if (reduced) {
      finish(450);
      return;
    }
    const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
    at(RIBBON_AT, () => setStep(1));
    at(SEAL_AT, () => setStep(2));
    at(FLAP_AT, () => setStep(3));
    at(FLAP_BEHIND_AT, () => setStep(4));
    at(RISE_AT, () => setStep(5));
    at(GLOW_AT, () => setStep(6));
    at(FADE_AT, () => finish(FADE_MS));
  }, [opening, reduced, finish]);

  const handleTap = () => {
    if (!opening) onOpen();
    else finish(reduced ? 300 : FADE_MS);
  };
  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleTap();
    }
  };

  const W = box.w || 320;
  const H = W * 0.66;
  const FH = H * FLAP_H;
  const ribbonOff = step >= 1;
  const sealOff = step >= 2;
  const flapUp = step >= 3;
  const flapBehind = step >= 4;
  const risen = step >= 5;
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
  const ribbonH = Math.max(12, H * 0.078);

  // Gold dust and petals bursting out as the envelope opens
  const burst = useMemo(() => {
    const rand = seeded(9);
    return Array.from({ length: 18 }, (_, i) => ({
      x: 12 + rand() * 76,
      dx: (rand() - 0.5) * 140,
      dy: -(100 + rand() * 140),
      delay: rand() * 700,
      size: i % 4 === 0 ? 9 + rand() * 5 : 2 + rand() * 3,
      petal: i % 4 === 0,
    }));
  }, []);

  // the inset gold foil line around the pocket, following its V
  const inset = 8;
  const vY = H * 0.53;
  const slope = vY / (W / 2);
  const pocketFoil = `M${inset} ${inset * slope + inset * 1.2} L${W / 2} ${vY + inset * 0.2} L${W - inset} ${inset * slope + inset * 1.2} V${H - inset} H${inset} Z`;

  // The envelope sits a little below the middle of the screen and settles lower as its contents rise.
  const envelopeTop = risen ? "calc(53svh + 10px)" : "calc(44svh + 10px)";

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={opening ? skipLabel : openLabel}
      onClick={handleTap}
      onKeyDown={handleKey}
      className="focus-visible:outline-none"
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 40,
        minHeight: "100svh",
        overflow: "hidden",
        cursor: "pointer",
        backgroundColor: "#3a0c16",
        backgroundImage: `radial-gradient(130% 95% at 50% 50%, rgba(22,4,9,0) 40%, rgba(22,4,9,.62) 100%), linear-gradient(180deg, rgba(107,30,43,.3) 0%, rgba(74,19,32,.12) 100%), url(${silk})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        opacity: step >= 8 ? 0 : 1,
        transform: step >= 8 ? "scale(1.05)" : "none",
        transition: reduced ? "opacity .4s ease" : `opacity ${FADE_MS}ms ease, transform 1s ease`,
        pointerEvents: step >= 8 ? "none" : "auto",
        WebkitTapHighlightColor: "transparent",
      }}
    >
      <style>{KEYFRAMES}</style>

      {/* warm spotlight on the envelope */}
      <span
        aria-hidden
        className="pointer-events-none"
        style={{
          position: "absolute",
          left: "50%",
          top: "54svh",
          width: "min(150vw, 860px)",
          height: "min(120vw, 660px)",
          borderRadius: "50%",
          background: "radial-gradient(closest-side, rgba(255,222,204,.28), rgba(255,222,204,.09) 55%, rgba(255,222,204,0) 100%)",
          transform: "translate(-50%, -50%)",
          animation: reduced ? undefined : "ev-glow 6s ease-in-out infinite",
        }}
      />
      {!reduced && <Sparkles />}
      {!reduced && <Petals />}

      {/* Heading on the silk */}
      <div className="text-center" style={{ position: "absolute", left: 0, right: 0, top: "max(6svh, 30px)", padding: "0 20px" }}>
        <div style={{ animation: reduced ? undefined : "ev-in 1.2s ease .2s both" }}>
          <p style={{ fontFamily: LABEL, fontSize: 10.5, letterSpacing: "0.36em", textTransform: "uppercase", color: GOLD_LIGHT }}>{kicker}</p>
          <p style={{ fontFamily: TITLE, fontSize: "clamp(50px, 14vw, 66px)", lineHeight: 1.05, color: ON_WINE, marginTop: 8, textShadow: "0 2px 14px rgba(20,4,8,.45)" }}>{names}</p>
          <div className="flex justify-center" style={{ marginTop: 2 }}>
            <Filigree color={GOLD_LIGHT} width={150} />
          </div>
          <p dir="ltr" style={{ fontFamily: LABEL, fontSize: 11, letterSpacing: "0.3em", color: GOLD_LIGHT, marginTop: 2 }}>
            {dateText}
          </p>
        </div>
      </div>

      {/* The envelope */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: envelopeTop,
          width: "min(84vw, 370px, calc((100svh - 290px) / 1.5))",
          minWidth: 240,
          transform: "translateX(-50%)",
          transition: reduced ? "none" : "top 1.4s cubic-bezier(.3,.7,.3,1)",
        }}
      >
        <div style={{ position: "relative", animation: reduced ? undefined : "ev-arrive 1.4s cubic-bezier(.2,.8,.2,1) .35s both" }}>
          {/* contact shadow on the silk */}
          <span
            aria-hidden
            style={{
              position: "absolute",
              left: "6%",
              right: "6%",
              bottom: -22,
              height: 30,
              borderRadius: "50%",
              background: "radial-gradient(closest-side, rgba(14,2,5,.75), rgba(14,2,5,0))",
              filter: "blur(3px)",
              animation: !reduced && step === 0 ? "ev-ground 3.6s ease-in-out 1.8s infinite alternate" : undefined,
            }}
          />
          <div style={{ animation: !reduced && step === 0 ? "ev-hover 3.6s ease-in-out 1.8s infinite alternate" : undefined }}>
            <div
              ref={boxRef}
              style={{
                position: "relative",
                width: "100%",
                height: H,
                perspective: 1100,
                transform: opening && step < 5 ? "translateY(-6px) scale(1.02)" : "none",
                transition: reduced ? "none" : "transform .6s cubic-bezier(.3,.7,.3,1)",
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
                  boxShadow: "0 40px 50px -24px rgba(14,2,5,.75), 0 6px 14px rgba(14,2,5,.3)",
                }}
              />

              {/* top flap, closed: lace-edged ivory, hinged on the top edge. It lifts toward the viewer... */}
              <div
                aria-hidden
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  width: "100%",
                  height: FH,
                  zIndex: 5,
                  transformOrigin: "50% 0",
                  transform: flapUp ? "rotateX(90deg)" : "rotateX(0deg)",
                  transition: reduced ? "none" : `transform ${FLAP_HALF_MS}ms cubic-bezier(.55,.05,.85,.5)`,
                  visibility: flapBehind ? "hidden" : "visible",
                }}
              >
                <LaceFlap w={W} fh={FH} />
                <div style={{ position: "absolute", inset: 0, background: paperGrain(0.16), clipPath: "polygon(0 0, 100% 0, 50% 100%)" }} />
              </div>
              {/* ...and settles back above the envelope, showing its wine liner */}
              <div
                aria-hidden
                style={{
                  position: "absolute",
                  left: 0,
                  bottom: "100%",
                  width: "100%",
                  height: FH,
                  zIndex: 2,
                  transformOrigin: "50% 100%",
                  transform: flapBehind ? "rotateX(0deg)" : "rotateX(-90deg)",
                  transition: reduced ? "none" : `transform ${FLAP_HALF_MS + 120}ms cubic-bezier(.2,.6,.35,1)`,
                  visibility: flapBehind ? "visible" : "hidden",
                }}
              >
                <LaceFlap w={W} fh={FH} up />
                <div style={{ position: "absolute", inset: 0, background: LINER, clipPath: "polygon(50% 13%, 93.5% 100%, 6.5% 100%)" }} />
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
                  height: "62%",
                  zIndex: 4,
                  pointerEvents: "none",
                  opacity: flapUp ? 0 : 1,
                  transition: "opacity .3s ease",
                }}
              >
                <defs>
                  <filter id="ev-flap-shadow" x="-10%" y="-10%" width="120%" height="130%">
                    <feGaussianBlur stdDeviation="1.6" />
                  </filter>
                </defs>
                <path d="M0 2 L50 99 L100 2" fill="none" stroke="rgba(74,19,32,.26)" strokeWidth="2.6" filter="url(#ev-flap-shadow)" />
              </svg>

              {/* gold dust and petals bursting out as it opens */}
              {risen && !reduced && (
                <div aria-hidden className="pointer-events-none" style={{ position: "absolute", left: 0, right: 0, top: "30%", height: 0, zIndex: 8 }}>
                  {burst.map((p, i) => (
                    <span
                      key={i}
                      style={
                        {
                          position: "absolute",
                          left: `${p.x}%`,
                          top: 0,
                          width: p.size,
                          height: p.petal ? p.size * 1.1 : p.size,
                          borderRadius: p.petal ? "60% 40% 60% 40%" : "50%",
                          background: p.petal ? BLUSH : GOLD_LIGHT,
                          boxShadow: p.petal ? undefined : `0 0 7px ${GOLD_LIGHT}`,
                          opacity: 0,
                          "--dx": `${p.dx}px`,
                          "--dy": `${p.dy}px`,
                          animation: `ev-burst 2s cubic-bezier(.2,.7,.3,1) ${p.delay}ms both`,
                        } as React.CSSProperties
                      }
                    />
                  ))}
                </div>
              )}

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
                        boxShadow: "0 16px 26px -14px rgba(14,2,5,.6), 0 1px 3px rgba(14,2,5,.2)",
                        outline: `1px solid ${GOLD}`,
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
                    <svg viewBox="0 0 100 92" width="100%" height="100%" style={{ display: "block", overflow: "visible", filter: "drop-shadow(0 12px 12px rgba(14,2,5,.4))" }}>
                      <defs>
                        <linearGradient id="ev-heart" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0" stopColor="#fbefea" />
                          <stop offset="1" stopColor="#e9cdc3" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M50 88 C 22 70, 4 52, 4 30 C 4 14, 16 4, 29 4 C 39 4, 46 10, 50 18 C 54 10, 61 4, 71 4 C 84 4, 96 14, 96 30 C 96 52, 78 70, 50 88 Z"
                        fill="url(#ev-heart)"
                        stroke={GOLD}
                        strokeWidth="1.1"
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

              {/* the front pocket, with an inset gold foil line */}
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
              <svg aria-hidden width={W} height={H} style={{ position: "absolute", left: 0, top: 0, zIndex: 4, pointerEvents: "none" }}>
                <path d={`M0 0.5 L${W / 2} ${vY} L${W} 0.5`} fill="none" stroke="rgba(74,19,32,.16)" strokeWidth="1.2" />
                <path d={`M0 ${H} L${W * 0.41} ${H * 0.585} M${W} ${H} L${W * 0.59} ${H * 0.585}`} fill="none" stroke="rgba(110,78,60,.14)" strokeWidth="1" />
                <path d={pocketFoil} fill="none" stroke={GOLD} strokeWidth="0.9" strokeOpacity="0.75" strokeLinejoin="round" />
              </svg>

              {/* wine satin ribbon, slipping off to both sides when tapped */}
              {[0, 1].map((i) => (
                <div
                  key={`ribbon${i}`}
                  aria-hidden
                  style={{
                    position: "absolute",
                    top: H * SEAL_Y - ribbonH / 2,
                    height: ribbonH,
                    [i ? "right" : "left"]: -7,
                    width: "calc(50% + 7px)",
                    zIndex: 6,
                    background: SATIN,
                    borderRadius: i ? "0 2px 2px 0" : "2px 0 0 2px",
                    boxShadow: "0 3px 5px -2px rgba(14,2,5,.45)",
                    overflow: "hidden",
                    transform: ribbonOff ? `translateX(${i ? 70 : -70}%)` : "none",
                    opacity: ribbonOff ? 0 : 1,
                    transition: reduced ? "none" : "transform .6s cubic-bezier(.5,0,.75,.4), opacity .35s ease .22s",
                  }}
                >
                  <span style={{ position: "absolute", left: 0, right: 0, top: 2, borderTop: `1px dashed ${GOLD_LIGHT}`, opacity: 0.55 }} />
                  <span style={{ position: "absolute", left: 0, right: 0, bottom: 2, borderTop: `1px dashed ${GOLD_LIGHT}`, opacity: 0.55 }} />
                  <span
                    style={{
                      position: "absolute",
                      inset: 0,
                      background: "linear-gradient(100deg, rgba(255,255,255,0) 40%, rgba(255,236,226,.3) 50%, rgba(255,255,255,0) 60%)",
                      backgroundSize: "260% 100%",
                      animation: reduced ? undefined : `ev-sheen 4.2s ease-in-out ${i ? 0.25 : 0}s infinite`,
                    }}
                  />
                  {/* the end that wraps round the envelope's edge */}
                  <span style={{ position: "absolute", top: 0, bottom: 0, [i ? "right" : "left"]: 0, width: 7, background: "rgba(30,6,12,.45)" }} />
                </div>
              ))}
              {/* two ribbon tails under the seal */}
              {[-1, 1].map((side) => (
                <div
                  key={`tail${side}`}
                  aria-hidden
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: H * SEAL_Y,
                    width: ribbonH * 0.95,
                    height: H * 0.44,
                    marginLeft: -(ribbonH * 0.95) / 2,
                    zIndex: 6,
                    transformOrigin: "50% 0",
                    transform: `rotate(${side * 26}deg) ${ribbonOff ? "translateY(34px)" : ""}`,
                    opacity: ribbonOff ? 0 : 1,
                    transition: reduced ? "none" : "transform .55s cubic-bezier(.5,0,.75,.4), opacity .35s ease .1s",
                    background: "linear-gradient(90deg, #4a1320 0%, #8c3a47 45%, #6b1e2b 70%, #4a1320 100%)",
                    clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 86%, 0 100%)",
                  }}
                />
              ))}

              {/* wax seal with the couple's initials, cracking in two */}
              <div
                style={{
                  position: "absolute",
                  left: "50%",
                  top: `${SEAL_Y * 100}%`,
                  width: W * 0.27,
                  height: W * 0.27,
                  transform: "translate(-50%, -50%)",
                  zIndex: 7,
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
                      boxShadow: "0 0 0 2px rgba(230,210,171,.55)",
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
                      filter: "drop-shadow(0 6px 7px rgba(14,2,5,.45))",
                      opacity: sealOff ? 0 : 1,
                      transform: sealOff ? `translate(${i ? 22 : -22}px, 44px) rotate(${i ? 28 : -28}deg)` : "none",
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
                {/* a gleam of light passing over the wax */}
                {!reduced && (
                  <span
                    aria-hidden
                    style={{
                      position: "absolute",
                      inset: "13%",
                      borderRadius: "50%",
                      background: "linear-gradient(115deg, rgba(255,255,255,0) 38%, rgba(255,226,220,.22) 50%, rgba(255,255,255,0) 62%)",
                      backgroundSize: "260% 100%",
                      opacity: sealOff ? 0 : 1,
                      transition: "opacity .2s ease",
                      animation: "ev-sheen 5s ease-in-out 1.2s infinite",
                    }}
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* the guest's name and the tap cue */}
        <div
          className="flex flex-col items-center text-center"
          style={{
            position: "absolute",
            left: "50%",
            top: "100%",
            transform: "translateX(-50%)",
            width: "min(92vw, 420px)",
            marginTop: 30,
          }}
        >
          <div style={{ opacity: opening ? 0 : 1, transition: "opacity .5s ease" }}>
            <div style={{ animation: reduced ? undefined : "ev-in 1.2s ease 1.2s both" }}>
              <p style={{ fontFamily: LABEL, fontSize: 9.5, letterSpacing: "0.34em", textTransform: "uppercase", color: GOLD_LIGHT }}>{guestLabel}</p>
              <p
                style={{
                  fontFamily: TITLE,
                  fontSize: guestName.length > 26 ? "clamp(24px, 6.6vw, 30px)" : "clamp(28px, 8vw, 36px)",
                  lineHeight: 1.15,
                  color: ON_WINE,
                  marginTop: 2,
                  textShadow: "0 2px 10px rgba(20,4,8,.4)",
                }}
              >
                {guestName}
              </p>
            </div>
          </div>
          <div className="flex flex-col items-center" style={{ marginTop: 16, opacity: opening ? 0.6 : 1, transition: "opacity .4s ease" }}>
            <span style={{ fontFamily: LABEL, fontSize: 10, letterSpacing: "0.38em", textTransform: "uppercase", color: GOLD_LIGHT }}>{opening ? skipLabel : tapLabel}</span>
            <span aria-hidden style={{ width: 46, height: 1, background: GOLD_LIGHT, marginTop: 10, animation: reduced ? undefined : "ev-cue 2.4s ease-in-out infinite" }} />
          </div>
        </div>
      </div>

      {/* a soft ivory glow that carries the guest into the invitation */}
      <div
        aria-hidden
        className="pointer-events-none"
        style={{ position: "absolute", inset: 0, background: IVORY_GLOW, opacity: step >= 6 ? 1 : 0, transition: "opacity .45s ease" }}
      />
    </div>
  );
};
