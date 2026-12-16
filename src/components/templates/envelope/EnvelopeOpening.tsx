import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import bouquet from "@/assets/envelope/bouquet-olive.webp";
import linen from "@/assets/envelope/linen-olive.webp";
import sprig from "@/assets/envelope/olive-sprig.webp";
import waxSeal from "@/assets/envelope/wax-seal.webp";
import { prefersReducedMotion } from "@/components/templates/reverie/ReverieEffects";
import { Leaf, PhotoStamp, Postmark, StampFrame } from "./EnvelopeArt";
import { GOLD, GOLD_LIGHT, INK, OLIVE, OLIVE_DEEP, ON_OLIVE, ON_OLIVE_MUTED, SAGE, linerPattern, paperGrain, seeded, useBoxSize } from "./envelopeTheme";

/**
 * Opening screen for Envelope Ivory, on olive linen with a few leaves drifting down.
 * An ivory envelope arrives addressed to the guest, with an Auréa stamp and postmark.
 * Tapping turns it over onto its olive wax seal; the seal cracks, the flap opens onto an
 * olive liner and the contents rise out: the bouquet, the couple's photo stamp, a vellum
 * save-the-date card and an olive sprig. A second tap skips straight to the invitation.
 */

// Timeline after the tap (ms)
const LIFT_AT = 0;
const FLIP_AT = 90;
const FLIP_HALF_MS = 420;
const BACK_AT = FLIP_AT + FLIP_HALF_MS;
const SEAL_AT = 1150;
const FLAP_AT = 1420;
const FLAP_HALF_MS = 420;
const FLAP_BEHIND_AT = FLAP_AT + FLAP_HALF_MS;
const RISE_AT = 2080;
const FADE_AT = 4650;
const FADE_MS = 850;

const LABEL = '"Cinzel", "Cormorant Garamond", serif';
const SCRIPT = "var(--font-template-heading)";
const TITLE = "var(--font-template-title)";
const SUBTITLE = "var(--font-template-subtitle)";
const MONOGRAM = "var(--font-template-monogram)";

const ENVELOPE_PAPER = `${paperGrain(0.2)}, linear-gradient(162deg, #fffcf4 0%, #f5f0e1 55%, #ece6d3 100%)`;
const FLAP_PAPER = `${paperGrain(0.2)}, linear-gradient(180deg, #faf6ea 0%, #efe9d8 100%)`;
const LINER = `${linerPattern()}, linear-gradient(180deg, #616c3b 0%, #414926 100%)`;
const AIRMAIL = `repeating-linear-gradient(135deg, ${OLIVE} 0 7px, transparent 7px 11px, ${GOLD} 11px 18px, transparent 18px 22px)`;

const LEFT_HALF = "polygon(0 0, 53% 0, 47% 22%, 55% 41%, 46% 60%, 54% 79%, 49% 100%, 0 100%)";
const RIGHT_HALF = "polygon(53% 0, 100% 0, 100% 100%, 49% 100%, 54% 79%, 46% 60%, 55% 41%, 47% 22%)";

const KEYFRAMES = `
@keyframes ev-arrive { from { opacity: 0; transform: translateY(70px) rotate(-5deg) scale(.94); } to { opacity: 1; transform: none; } }
@keyframes ev-hover { from { transform: translateY(0) rotate(0deg); } to { transform: translateY(-6px) rotate(-.6deg); } }
@keyframes ev-float { from { transform: translateY(0) rotate(0deg); } to { transform: translateY(-7px) rotate(.6deg); } }
@keyframes ev-cue { 0%, 100% { transform: scaleX(.35); opacity: .4; } 50% { transform: scaleX(1); opacity: 1; } }
@keyframes ev-in { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes ev-stamp { 0% { opacity: 0; transform: scale(1.5) rotate(-4deg); } 60% { opacity: .9; transform: scale(.97) rotate(0deg); } 100% { opacity: .82; transform: scale(1) rotate(0deg); } }
@keyframes ev-fall { from { transform: translate3d(0, -12vh, 0) rotate(0deg); } to { transform: translate3d(0, 118vh, 0) rotate(300deg); } }
@keyframes ev-drift { from { transform: translateX(-18px); } to { transform: translateX(18px); } }
@keyframes ev-dust { 0% { opacity: 0; transform: translate(0, 0) scale(.6); } 25% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--dx), -150px) scale(1); } }
`;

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
  forLabel: string;
  fromLabel: string;
  guestName: string;
  saveDateLabel: string;
  stampDate: string;
  postmarkTop: string;
  postmarkBottom: string;
  initials: [string, string];
  photo?: { src: string; position: string } | null;
}

/** Olive leaves drifting down the linen. */
const FallingLeaves = () => {
  const leaves = useMemo(() => {
    const rand = seeded(17);
    return Array.from({ length: 9 }, (_, i) => ({
      left: 4 + ((i * 11 + rand() * 9) % 92),
      size: 24 + rand() * 18,
      dur: 13 + rand() * 9,
      delay: -rand() * 20,
      drift: 3.5 + rand() * 3,
      opacity: 0.4 + rand() * 0.32,
      color: i % 3 === 0 ? GOLD_LIGHT : SAGE,
    }));
  }, []);
  return (
    <div aria-hidden className="pointer-events-none" style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      {leaves.map((l, i) => (
        <span key={i} style={{ position: "absolute", top: 0, left: `${l.left}%`, animation: `ev-fall ${l.dur}s linear ${l.delay}s infinite` }}>
          <span style={{ display: "block", animation: `ev-drift ${l.drift}s ease-in-out ${l.delay}s infinite alternate` }}>
            <Leaf size={l.size} color={l.color} style={{ opacity: l.opacity, display: "block" }} />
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
  forLabel,
  fromLabel,
  guestName,
  saveDateLabel,
  stampDate,
  postmarkTop,
  postmarkBottom,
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
    at(LIFT_AT, () => setStep(1));
    at(FLIP_AT, () => setStep(2));
    at(BACK_AT, () => setStep(3));
    at(SEAL_AT, () => setStep(4));
    at(FLAP_AT, () => setStep(5));
    at(FLAP_BEHIND_AT, () => setStep(6));
    at(RISE_AT, () => setStep(7));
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
  const flipped = step >= 3;
  const risen = step >= 7;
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
        transition: reduced ? "none" : `transform 1.5s ${ease} ${opts.delay}ms`,
      }}
    >
      <div
        style={{
          width: "100%",
          height: "100%",
          animation: risen && !reduced ? `ev-float 3.6s ease-in-out ${1500 + (opts.floatDelay || 0)}ms infinite alternate` : undefined,
        }}
      >
        {opts.children}
      </div>
    </div>
  );

  // Sizes, in pixels from the envelope's width
  const bw = W * 0.84;
  const bh = bw * 1.3986;
  const pw = W * 0.42;
  const ph = pw * 1.26;
  const cw = W * 0.43;
  const ch = W * 0.3;
  const sw = W * 0.5;
  const sh = sw * (701 / 900);

  const guestSize = guestName.length > 28 ? W * 0.062 : guestName.length > 17 ? W * 0.076 : W * 0.095;

  const dust = useMemo(() => {
    const rand = seeded(5);
    return Array.from({ length: 12 }, () => ({ x: 8 + rand() * 84, dx: (rand() - 0.5) * 70, delay: rand() * 900, size: 2 + rand() * 3 }));
  }, []);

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
        backgroundColor: OLIVE_DEEP,
        backgroundImage: `radial-gradient(70% 46% at 50% 44%, rgba(255,246,214,.16), rgba(255,246,214,0) 70%), radial-gradient(140% 100% at 50% 50%, rgba(18,22,8,0) 42%, rgba(18,22,8,.62) 100%), url(${linen})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        opacity: step >= 8 ? 0 : 1,
        transform: step >= 8 ? "scale(1.04)" : "none",
        transition: reduced ? "opacity .4s ease" : `opacity ${FADE_MS}ms ease, transform 1s ease`,
        pointerEvents: step >= 8 ? "none" : "auto",
        WebkitTapHighlightColor: "transparent",
      }}
    >
      <style>{KEYFRAMES}</style>
      {!reduced && <FallingLeaves />}

      {/* Heading on the linen */}
      <div className="text-center" style={{ position: "absolute", left: 0, right: 0, top: "max(6svh, 30px)", padding: "0 20px" }}>
        <div style={{ animation: reduced ? undefined : "ev-in 1.2s ease .2s both" }}>
          <p style={{ fontFamily: LABEL, fontSize: 10.5, letterSpacing: "0.36em", textTransform: "uppercase", color: GOLD_LIGHT }}>{kicker}</p>
          <p style={{ fontFamily: TITLE, fontSize: "clamp(50px, 14vw, 66px)", lineHeight: 1.05, color: ON_OLIVE, marginTop: 8 }}>{names}</p>
          <p dir="ltr" style={{ fontFamily: LABEL, fontSize: 11, letterSpacing: "0.3em", color: GOLD_LIGHT, marginTop: 6 }}>
            {dateText}
          </p>
        </div>
      </div>

      {/* The envelope */}
      <div style={{ position: "absolute", left: "50%", top: "50%", width: "min(82vw, 360px)", transform: "translateX(-50%)" }}>
        {/* centred while sealed; settles lower as it opens, to leave room for what rises out */}
        <div style={{ transform: step === 0 ? "translateY(-9svh)" : "none", transition: reduced ? "none" : "transform 1s cubic-bezier(.45,0,.2,1)" }}>
          <div style={{ animation: reduced ? undefined : "ev-arrive 1.3s cubic-bezier(.2,.8,.2,1) .3s both" }}>
            <div style={{ animation: !reduced && step === 0 ? "ev-hover 3.8s ease-in-out 1.7s infinite alternate" : undefined }}>
              <div
                style={{
                  transform: step >= 1 && step < 7 ? "translateY(-10px) scale(1.03)" : "none",
                  transition: reduced ? "none" : "transform .6s cubic-bezier(.3,.7,.3,1)",
                }}
              >
                <div ref={boxRef} style={{ position: "relative", width: "100%", height: H, perspective: 1300 }}>
                  {/* ---------- FRONT: addressed to the guest ---------- */}
                  <div
                    aria-hidden
                    style={{
                      position: "absolute",
                      inset: 0,
                      zIndex: 10,
                      borderRadius: 3,
                      background: ENVELOPE_PAPER,
                      boxShadow: "0 34px 46px -22px rgba(10,12,4,.6), 0 4px 10px rgba(10,12,4,.18)",
                      transformOrigin: "50% 50%",
                      transform: step >= 2 ? "rotateY(-90deg)" : "rotateY(0deg)",
                      transition: reduced ? "none" : `transform ${FLIP_HALF_MS}ms cubic-bezier(.55,.05,.85,.5)`,
                      visibility: flipped ? "hidden" : "visible",
                    }}
                  >
                    {/* airmail edge in olive and gold */}
                    <div style={{ position: "absolute", inset: 0, border: "4px solid transparent", borderImage: `${AIRMAIL} 4`, opacity: 0.8, borderRadius: 3 }} />

                    {/* return address */}
                    <div style={{ position: "absolute", left: "8%", top: "11%", textAlign: "start" }}>
                      <p style={{ fontFamily: LABEL, fontSize: Math.max(6.5, W * 0.021), letterSpacing: "0.28em", textTransform: "uppercase", color: OLIVE }}>{fromLabel}</p>
                      <p style={{ fontFamily: SUBTITLE, fontStyle: "italic", fontSize: W * 0.04, lineHeight: 1.2, color: INK, marginTop: 2 }}>{names}</p>
                    </div>

                    {/* postage stamp */}
                    <div style={{ position: "absolute", right: "7%", top: "9%", transform: "rotate(3deg)" }}>
                      <StampFrame
                        width={W * 0.19}
                        ratio={1.22}
                        holes={8}
                        inset={10}
                        bottomInset={24}
                        shadow={false}
                        style={{ filter: "drop-shadow(0 2px 2px rgba(30,34,14,.25))" }}
                        caption={<span style={{ fontFamily: LABEL, fontSize: Math.max(5.5, W * 0.019), letterSpacing: "0.16em", color: OLIVE_DEEP }}>AURÉA</span>}
                      >
                        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(160deg, #e9ead9 0%, #cfd2b4 100%)" }} />
                        <img
                          src={sprig}
                          alt=""
                          draggable={false}
                          style={{ position: "absolute", width: "150%", left: "-22%", top: "18%", transform: "rotate(-24deg)", maxWidth: "none" }}
                        />
                        <span dir="ltr" style={{ position: "absolute", left: "8%", top: "5%", fontFamily: MONOGRAM, fontSize: W * 0.03, color: OLIVE_DEEP, letterSpacing: "0.04em" }}>
                          {initials[0]}&amp;{initials[1]}
                        </span>
                      </StampFrame>
                    </div>

                    {/* postmark, stamped once the envelope has landed */}
                    <div
                      style={{
                        position: "absolute",
                        right: "16%",
                        top: "21%",
                        transform: "rotate(-10deg)",
                        transformOrigin: "80% 50%",
                      }}
                    >
                      <div style={{ opacity: reduced ? 0.82 : 0, animation: reduced ? undefined : "ev-stamp .55s cubic-bezier(.3,1.4,.5,1) 1.55s both", mixBlendMode: "multiply" }}>
                        <Postmark size={W * 0.2} top={postmarkTop} bottom={postmarkBottom} color={OLIVE_DEEP} />
                      </div>
                    </div>

                    {/* addressed to the guest */}
                    <div style={{ position: "absolute", left: "11%", right: "22%", top: "50%", textAlign: "start" }}>
                      <p style={{ fontFamily: LABEL, fontSize: Math.max(7, W * 0.024), letterSpacing: "0.3em", textTransform: "uppercase", color: OLIVE }}>{forLabel}</p>
                      <p style={{ fontFamily: TITLE, fontSize: guestSize, lineHeight: 1.08, color: INK, marginTop: W * 0.004, overflowWrap: "anywhere" }}>{guestName}</p>
                      <span aria-hidden style={{ display: "block", height: 1, background: "rgba(86,96,51,.35)", marginTop: W * 0.012 }} />
                      <span aria-hidden style={{ display: "block", height: 1, width: "62%", background: "rgba(86,96,51,.22)", marginTop: W * 0.04 }} />
                    </div>
                  </div>

                  {/* ---------- BACK: sealed in olive wax ---------- */}
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      perspective: 1100,
                      transformOrigin: "50% 50%",
                      transform: flipped ? "rotateY(0deg)" : "rotateY(90deg)",
                      transition: reduced ? "none" : `transform ${FLIP_HALF_MS + 60}ms cubic-bezier(.2,.6,.35,1)`,
                      visibility: flipped ? "visible" : "hidden",
                    }}
                  >
                    {/* inside of the envelope: the olive liner */}
                    <div
                      aria-hidden
                      style={{
                        position: "absolute",
                        inset: 0,
                        zIndex: 1,
                        borderRadius: 3,
                        background: LINER,
                        boxShadow: "0 34px 46px -22px rgba(10,12,4,.6), 0 4px 10px rgba(10,12,4,.18)",
                      }}
                    />

                    {/* top flap, closed: hinged on the top edge. It lifts toward the viewer... */}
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
                        transform: step >= 5 ? "rotateX(90deg)" : "rotateX(0deg)",
                        transition: reduced ? "none" : `transform ${FLAP_HALF_MS}ms cubic-bezier(.55,.05,.85,.5)`,
                        visibility: step >= 6 ? "hidden" : "visible",
                        background: FLAP_PAPER,
                        clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                      }}
                    />
                    {/* ...and settles back above the envelope, showing its olive liner */}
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
                        transform: step >= 6 ? "rotateX(0deg)" : "rotateX(-90deg)",
                        transition: reduced ? "none" : `transform ${FLAP_HALF_MS + 120}ms cubic-bezier(.2,.6,.35,1)`,
                        visibility: step >= 6 ? "visible" : "hidden",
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
                        opacity: step >= 5 ? 0 : 1,
                        transition: "opacity .3s ease",
                      }}
                    >
                      <defs>
                        <filter id="ev-flap-shadow" x="-10%" y="-10%" width="120%" height="130%">
                          <feGaussianBlur stdDeviation="1.4" />
                        </filter>
                      </defs>
                      <path d="M0 1.5 L50 99 L100 1.5" fill="none" stroke="rgba(40,46,20,.24)" strokeWidth="2.4" filter="url(#ev-flap-shadow)" />
                    </svg>

                    {/* gold dust as the envelope opens */}
                    {risen && !reduced && (
                      <div aria-hidden className="pointer-events-none" style={{ position: "absolute", left: 0, right: 0, bottom: "40%", height: 0, zIndex: 6 }}>
                        {dust.map((p, i) => (
                          <span
                            key={i}
                            style={
                              {
                                position: "absolute",
                                left: `${p.x}%`,
                                bottom: 0,
                                width: p.size,
                                height: p.size,
                                borderRadius: "50%",
                                background: GOLD_LIGHT,
                                boxShadow: `0 0 6px ${GOLD_LIGHT}`,
                                opacity: 0,
                                ["--dx" as string]: `${p.dx}px`,
                                animation: `ev-dust 1.9s ease-out ${p.delay}ms both`,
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
                        bottom: H * 0.3,
                        hiddenShift: bh - H * 0.06,
                        delay: 0,
                        z: 1,
                        children: <img src={bouquet} alt="" draggable={false} style={{ width: "100%", height: "100%", display: "block" }} />,
                      })}
                      {photo &&
                        piece({
                          width: pw,
                          height: ph,
                          bottom: H * 0.92,
                          hiddenShift: H * 0.92 + ph - H * 0.4,
                          rotate: -3,
                          delay: 220,
                          z: 2,
                          floatDelay: 400,
                          children: (
                            <div style={{ fontSize: W * 0.03 }}>
                              <PhotoStamp
                                src={photo.src}
                                position={photo.position}
                                width={pw}
                                value={stampDate}
                                caption={
                                  <span dir="ltr" style={{ fontFamily: LABEL, fontSize: Math.max(6.5, W * 0.023), letterSpacing: "0.24em", color: OLIVE_DEEP }}>
                                    {initials[0]} &amp; {initials[1]} · AURÉA
                                  </span>
                                }
                              />
                            </div>
                          ),
                        })}
                      {piece({
                        width: cw,
                        height: ch,
                        bottom: H * 0.95,
                        hiddenShift: H * 0.95 + ch - H * 0.36,
                        dx: -W * 0.31,
                        rotate: -9,
                        delay: 430,
                        z: 3,
                        floatDelay: 800,
                        children: (
                          <div
                            className="flex flex-col items-center justify-center text-center"
                            style={{
                              width: "100%",
                              height: "100%",
                              background: "linear-gradient(160deg, rgba(255,253,247,.86) 0%, rgba(241,240,226,.74) 100%)",
                              backdropFilter: "blur(3px)",
                              WebkitBackdropFilter: "blur(3px)",
                              borderRadius: 2,
                              border: "1px solid rgba(255,255,255,.7)",
                              boxShadow: "0 16px 26px -14px rgba(10,12,4,.55), 0 1px 3px rgba(10,12,4,.15)",
                            }}
                          >
                            <span style={{ fontFamily: SCRIPT, fontSize: W * 0.074, lineHeight: 1, color: OLIVE }}>{saveDateLabel}</span>
                            <span dir="ltr" style={{ fontFamily: LABEL, fontSize: Math.max(7, W * 0.026), letterSpacing: "0.22em", color: INK, marginTop: W * 0.02 }}>
                              {stampDate}
                            </span>
                            <Leaf size={W * 0.04} color={GOLD} style={{ marginTop: W * 0.012 }} />
                          </div>
                        ),
                      })}
                      {piece({
                        width: sw,
                        height: sh,
                        bottom: H * 1.3,
                        hiddenShift: H * 1.3 + sh - H * 0.36,
                        dx: W * 0.36,
                        rotate: -26,
                        delay: 600,
                        z: 3,
                        floatDelay: 1200,
                        children: (
                          <img src={sprig} alt="" draggable={false} style={{ width: "100%", height: "100%", display: "block", filter: "drop-shadow(0 10px 10px rgba(10,12,4,.35))" }} />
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
                      <path d="M0 0.4 L50 53 L100 0.4" fill="none" stroke="rgba(40,46,20,.18)" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
                      <path d="M0 100 L41 58.5 M100 100 L59 58.5" fill="none" stroke="rgba(70,76,46,.15)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                    </svg>

                    {/* olive wax seal with the couple's initials in gold, cracking in two */}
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
                      {[LEFT_HALF, RIGHT_HALF].map((clip, i) => (
                        <div
                          key={clip}
                          aria-hidden
                          style={{
                            position: "absolute",
                            inset: 0,
                            clipPath: clip,
                            filter: "drop-shadow(0 6px 7px rgba(10,12,4,.4))",
                            opacity: step >= 4 ? 0 : 1,
                            transform: step >= 4 ? `translate(${i ? 22 : -22}px, 44px) rotate(${i ? 28 : -28}deg)` : "none",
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
                              fontSize: W * 0.066,
                              color: "#e7d7a4",
                              letterSpacing: "0.04em",
                              textShadow: "0 1px 1px rgba(0,0,0,.5), 0 -1px 0 rgba(255,250,220,.22)",
                            }}
                          >
                            {initials[0]}
                            <span style={{ fontSize: "0.55em", margin: "0 0.12em", opacity: 0.9 }}>&amp;</span>
                            {initials[1]}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* tap cue */}
          <div
            className="flex flex-col items-center"
            style={{
              position: "absolute",
              left: "50%",
              top: "100%",
              transform: "translateX(-50%)",
              marginTop: 34,
              whiteSpace: "nowrap",
              opacity: opening ? 0.55 : 1,
              transition: "opacity .4s ease",
            }}
          >
            <span style={{ fontFamily: LABEL, fontSize: 10, letterSpacing: "0.38em", textTransform: "uppercase", color: ON_OLIVE_MUTED }}>{opening ? skipLabel : tapLabel}</span>
            <span aria-hidden style={{ width: 46, height: 1, background: GOLD_LIGHT, marginTop: 10, animation: reduced ? undefined : "ev-cue 2.4s ease-in-out infinite" }} />
          </div>
        </div>
      </div>
    </div>
  );
};
