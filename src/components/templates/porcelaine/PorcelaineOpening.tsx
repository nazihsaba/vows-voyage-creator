import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import china from "@/assets/porcelaine/china.webp";
import florals from "@/assets/porcelaine/florals.webp";
import linen from "@/assets/porcelaine/linen.webp";
import { prefersReducedMotion } from "@/components/templates/reverie/ReverieEffects";
import { CardRules, Floret, Sprig } from "./PorcelaineArt";
import { EVERGREEN, GOLD, GOLD_DEEP, GOLD_LIGHT, INK, MUTED, PAPER, SAGE, SAGE_SOFT, glazeGrain, seeded, useBoxSize } from "./porcelaineTheme";

/**
 * Opening screen for Porcelaine: a gatefold invitation printed with a celadon toile and
 * framed in gold, lying on ivory linen in dappled sunlight. It is held shut by a vellum band
 * and a champagne silk bow, with a little tag carrying the guest's name. Tapping unties the
 * bow, slips the band off and swings both doors open onto the invitation card in a puff of
 * florets; the card then lifts toward the guest and the page glows into the invitation.
 * A second tap skips ahead.
 */

// Timeline after the tap (ms)
const UNTIE_AT = 0;
const BAND_AT = 420;
const DOORS_AT = 820;
const DOORS_HALF_MS = 430; // the doors' fronts turn edge-on, then their insides fall open
const BACKS_AT = DOORS_AT + DOORS_HALF_MS;
const LIFT_AT = 2750;
const GLOW_AT = 3200;
const FADE_AT = 3500;
const FADE_MS = 800;

const LABEL = '"Jost", "Montserrat", sans-serif';
const TITLE = "var(--font-template-title)";
const SUBTITLE = "var(--font-template-subtitle)";

const BAND_Y = 0.6; // the band, ribbon and bow sit a little below the middle
const SATIN = "linear-gradient(180deg, #84663a 0%, #c6a56b 26%, #f2e3bb 45%, #cdae75 60%, #7c5f33 100%)";
const SATIN_SIDE = "linear-gradient(90deg, #7c5f33 0%, #c2a066 38%, #f0e0b6 52%, #b8955a 74%, #7c5f33 100%)";
const GLOW = "radial-gradient(circle at 50% 50%, rgba(251,248,242,.98) 0%, rgba(251,248,242,.86) 45%, rgba(251,248,242,.38) 85%, rgba(251,248,242,.1) 100%)";

interface PorcelaineOpeningProps {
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
  groomName: string;
  brideName: string;
  andLabel: string;
  placeText: string;
  initials: [string, string];
}

const KEYFRAMES = `
@keyframes po-in { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes po-arrive { from { opacity: 0; transform: translateY(30px) rotate(-3deg) scale(.96); } to { opacity: 1; transform: none; } }
@keyframes po-breeze { from { transform: scale(1.08) translate(-1.6%, .8%); } to { transform: scale(1.1) translate(1.6%, -.8%); } }
@keyframes po-swing { from { transform: rotate(-3.5deg); } to { transform: rotate(3deg); } }
@keyframes po-cue { 0%, 100% { transform: scaleX(.35); opacity: .4; } 50% { transform: scaleX(1); opacity: 1; } }
@keyframes po-drift { from { transform: translate3d(0, -10vh, 0) rotate(0deg); } to { transform: translate3d(14vw, 115vh, 0) rotate(300deg); } }
@keyframes po-burst { 0% { opacity: 0; transform: translate(0, 0) scale(.4) rotate(0deg); } 15% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(1) rotate(var(--rot)); } }
@keyframes po-sheen { 0% { background-position: 170% 0; } 55%, 100% { background-position: -70% 0; } }
@keyframes po-gleam { 0%, 62% { background-position: 150% 0; } 100% { background-position: -50% 0; } }
@keyframes po-breathe { 0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: .6; } 50% { transform: translate(-50%, -50%) scale(1.25); opacity: 0; } }
`;

/** Florets drifting across the linen. */
const Drift = () => {
  const items = useMemo(() => {
    const rand = seeded(57);
    return Array.from({ length: 7 }, (_, i) => ({
      left: -8 + ((i * 14.5 + rand() * 9) % 100),
      size: 9 + rand() * 8,
      dur: 15 + rand() * 10,
      delay: -rand() * 25,
      opacity: 0.5 + rand() * 0.35,
      tone: i % 3 === 0 ? PAPER : i % 3 === 1 ? GOLD_LIGHT : SAGE_SOFT,
    }));
  }, []);
  return (
    <div aria-hidden className="pointer-events-none" style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      {items.map((p, i) => (
        <span
          key={i}
          style={{
            position: "absolute",
            top: 0,
            left: `${p.left}%`,
            opacity: p.opacity,
            filter: "drop-shadow(0 3px 3px rgba(60,52,36,.16))",
            animation: `po-drift ${p.dur}s linear ${p.delay}s infinite`,
          }}
        >
          <Floret size={p.size} color={p.tone} center={p.tone === PAPER ? GOLD_LIGHT : PAPER} />
        </span>
      ))}
    </div>
  );
};

export const PorcelaineOpening = ({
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
  groomName,
  brideName,
  andLabel,
  placeText,
  initials,
}: PorcelaineOpeningProps) => {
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
    at(UNTIE_AT, () => setStep(1));
    at(BAND_AT, () => setStep(2));
    at(DOORS_AT, () => setStep(3));
    at(BACKS_AT, () => setStep(4));
    at(LIFT_AT, () => setStep(5));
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

  const W = box.w || 280;
  const H = W * 1.38;
  const untied = step >= 1;
  const bandOff = step >= 2;
  const doorsTurning = step >= 3;
  const doorsOpen = step >= 4;
  const lifted = step >= 5;
  const cy = H * BAND_Y;
  const ribbonH = Math.max(8, H * 0.042);
  const bandH = H * 0.19;
  const loopW = W * 0.25;
  const loopH = W * 0.19;
  const knot = W * 0.085;
  const ease = (ms: number, curve = "cubic-bezier(.5,0,.75,.4)") => (reduced ? "none" : `transform ${ms}ms ${curve}, opacity ${Math.round(ms * 0.7)}ms ease`);

  const burst = useMemo(() => {
    const rand = seeded(13);
    return Array.from({ length: 16 }, (_, i) => {
      const side = i % 2 ? 1 : -1;
      return {
        y: 14 + rand() * 66,
        dx: side * (60 + rand() * 120),
        dy: -(40 + rand() * 150),
        rot: `${Math.round((rand() - 0.5) * 360)}deg`,
        delay: rand() * 500,
        size: 8 + rand() * 9,
        tone: i % 3 === 0 ? PAPER : i % 3 === 1 ? GOLD_LIGHT : SAGE_SOFT,
      };
    });
  }, []);

  /** One door of the gatefold: outside printed with the toile, inside plain with a floral spray. */
  const doorFront = (side: "left" | "right") => {
    const left = side === "left";
    return (
      <div
        aria-hidden
        style={{
          position: "absolute",
          top: 0,
          [side]: 0,
          width: "50%",
          height: "100%",
          zIndex: 5,
          transformOrigin: left ? "0 50%" : "100% 50%",
          transform: doorsTurning ? `rotateY(${left ? -90 : 90}deg)` : "none",
          transition: reduced ? "none" : `transform ${DOORS_HALF_MS}ms cubic-bezier(.55,.05,.85,.5)`,
          visibility: doorsOpen ? "hidden" : "visible",
          overflow: "hidden",
          borderRadius: left ? "3px 0 0 3px" : "0 3px 3px 0",
          backgroundColor: "#f8f5ee",
          backgroundImage: `url(${china})`,
          backgroundSize: `${H}px ${H}px`,
          backgroundPosition: left ? `0 0` : `${-W / 2}px 0`,
          boxShadow: left ? "inset -1px 0 0 rgba(60,52,36,.22)" : "inset 1px 0 0 rgba(255,253,249,.9)",
        }}
      >
        {/* a glazed sheen and a soft shade toward the fold in the middle */}
        <span
          style={{
            position: "absolute",
            inset: 0,
            background: left
              ? "linear-gradient(90deg, rgba(255,253,249,.28) 0%, rgba(255,253,249,0) 40%, rgba(60,52,36,0) 80%, rgba(60,52,36,.14) 100%)"
              : "linear-gradient(270deg, rgba(255,253,249,.22) 0%, rgba(255,253,249,0) 40%, rgba(60,52,36,0) 82%, rgba(60,52,36,.09) 100%)",
          }}
        />
        {/* a gilt frame inside the edge, haloed in ivory so it reads on the toile */}
        <span
          style={{
            position: "absolute",
            top: W * 0.035,
            bottom: W * 0.035,
            [side]: W * 0.035,
            [left ? "right" : "left"]: -2,
            borderTop: `1.2px solid ${GOLD}`,
            borderBottom: `1.2px solid ${GOLD}`,
            [left ? "borderLeft" : "borderRight"]: `1.2px solid ${GOLD}`,
            boxShadow: "0 0 0 2.5px rgba(255,253,249,.82), inset 0 0 0 2.5px rgba(255,253,249,.82)",
          }}
        />
        {/* the couple's initials in a cartouche, split by the fold */}
        <div
          className="flex items-center justify-center"
          style={{
            position: "absolute",
            top: H * 0.13,
            [left ? "right" : "left"]: -W * 0.16,
            width: W * 0.32,
            height: W * 0.4,
            borderRadius: "50%",
            background: `${glazeGrain(0.08)}, ${PAPER}`,
            border: `1.2px solid ${GOLD}`,
            boxShadow: `0 0 0 3px ${PAPER}, 0 0 0 4px ${GOLD_LIGHT}, 0 6px 16px rgba(60,52,36,.25)`,
          }}
        >
          <span dir="ltr" style={{ fontFamily: SUBTITLE, fontStyle: "italic", fontSize: W * 0.085, color: EVERGREEN, letterSpacing: "0.02em", lineHeight: 1 }}>
            {initials[0]}
            <span style={{ fontSize: "0.6em", color: GOLD_DEEP, margin: "0 0.08em" }}>&amp;</span>
            {initials[1]}
          </span>
        </div>
      </div>
    );
  };

  const doorBack = (side: "left" | "right") => {
    const left = side === "left";
    return (
      <div
        aria-hidden
        style={{
          position: "absolute",
          top: 0,
          [left ? "right" : "left"]: "100%",
          width: "50%",
          height: "100%",
          zIndex: 2,
          transformOrigin: left ? "100% 50%" : "0 50%",
          transform: doorsOpen ? `rotateY(${left ? 26 : -26}deg)` : `rotateY(${left ? 90 : -90}deg)`,
          transition: reduced ? "none" : "transform 760ms cubic-bezier(.2,.65,.3,1), opacity .7s ease",
          visibility: doorsOpen ? "visible" : "hidden",
          opacity: lifted ? 0 : 1,
          overflow: "hidden",
          borderRadius: left ? "3px 0 0 3px" : "0 3px 3px 0",
          background: `${glazeGrain(0.08)}, linear-gradient(${left ? 90 : 270}deg, #f1ebdf 0%, ${PAPER} 60%)`,
          boxShadow: "0 24px 36px -22px rgba(60,52,36,.42)",
        }}
      >
        <span style={{ position: "absolute", inset: W * 0.04, border: `1px solid ${GOLD}`, opacity: 0.85 }} />
        <img
          src={florals}
          alt=""
          draggable={false}
          style={{
            position: "absolute",
            width: "96%",
            [left ? "left" : "right"]: "-6%",
            bottom: "4%",
            transform: left ? "rotate(-12deg)" : "scaleX(-1) rotate(-12deg)",
            opacity: 0.95,
          }}
        />
      </div>
    );
  };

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
        backgroundColor: "#f1ede5",
        opacity: step >= 8 ? 0 : 1,
        transform: step >= 8 ? "scale(1.04)" : "none",
        transition: reduced ? "opacity .4s ease" : `opacity ${FADE_MS}ms ease, transform 1s ease`,
        pointerEvents: step >= 8 ? "none" : "auto",
        WebkitTapHighlightColor: "transparent",
      }}
    >
      <style>{KEYFRAMES}</style>

      {/* white linen in dappled sunlight, the leaf shadows moving in a light breeze */}
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: "-4%",
          backgroundImage: `url(${linen})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          animation: reduced ? undefined : "po-breeze 14s ease-in-out infinite alternate",
        }}
      />
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(251,248,242,.76) 0%, rgba(251,248,242,.22) 30%, rgba(251,248,242,0) 55%, rgba(236,229,216,.35) 100%), radial-gradient(120% 90% at 50% 55%, rgba(60,52,36,0) 55%, rgba(60,52,36,.12) 100%)",
        }}
      />
      {!reduced && <Drift />}

      {/* Heading */}
      <div className="text-center" style={{ position: "absolute", left: 0, right: 0, top: "max(6svh, 28px)", padding: "0 20px" }}>
        <div style={{ animation: reduced ? undefined : "po-in 1.2s ease .2s both" }}>
          <p style={{ fontFamily: LABEL, fontSize: 10.5, fontWeight: 400, letterSpacing: "0.36em", textTransform: "uppercase", color: SAGE }}>{kicker}</p>
          <p style={{ fontFamily: TITLE, fontSize: "clamp(44px, 12.5vw, 60px)", lineHeight: 1.15, color: EVERGREEN, marginTop: 6 }}>{names}</p>
          <div className="flex justify-center" style={{ marginTop: 2 }}>
            <Sprig width={140} color={GOLD} />
          </div>
          <p dir="ltr" style={{ fontFamily: LABEL, fontSize: 11, letterSpacing: "0.32em", color: MUTED, marginTop: 4 }}>
            {dateText}
          </p>
        </div>
      </div>

      {/* The gatefold */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "calc(53svh + 8px)",
          width: "min(70vw, 300px, calc((100svh - 330px) / 1.38))",
          minWidth: 210,
          transform: "translate(-50%, -50%)",
        }}
      >
        <div style={{ animation: reduced ? undefined : "po-arrive 1.3s cubic-bezier(.2,.8,.2,1) .3s both" }}>
          <div
            style={{
              transform: lifted ? "translateY(-3%) scale(1.16)" : doorsTurning ? "scale(.86)" : "none",
              transition: reduced ? "none" : lifted ? "transform 1.1s cubic-bezier(.3,.6,.2,1)" : "transform .9s cubic-bezier(.3,.7,.3,1)",
            }}
          >
            <div ref={boxRef} style={{ position: "relative", width: "100%", height: H, perspective: 1300 }}>
              {/* the invitation card inside */}
              <div
                className="flex flex-col items-center justify-center text-center"
                style={{
                  position: "absolute",
                  inset: 0,
                  zIndex: 1,
                  overflow: "hidden",
                  borderRadius: 3,
                  background: `${glazeGrain(0.08)}, ${PAPER}`,
                  boxShadow: lifted ? "0 40px 60px -26px rgba(60,52,36,.5)" : "0 30px 44px -22px rgba(60,52,36,.46), 0 3px 8px rgba(60,52,36,.1)",
                  transition: "box-shadow .8s ease",
                  padding: `${H * 0.1}px ${W * 0.1}px ${H * 0.08}px`,
                }}
              >
                <CardRules inset={W * 0.03} gap={W * 0.014} />
                <img
                  src={florals}
                  alt=""
                  draggable={false}
                  style={{ position: "absolute", width: W * 0.5, left: -W * 0.15, top: -W * 0.13, transform: "rotate(-34deg)", pointerEvents: "none" }}
                />
                <img
                  src={florals}
                  alt=""
                  draggable={false}
                  style={{ position: "absolute", width: W * 0.42, right: -W * 0.12, bottom: -W * 0.1, transform: "rotate(146deg)", pointerEvents: "none" }}
                />
                <p style={{ fontFamily: LABEL, fontSize: Math.max(8, W * 0.032), letterSpacing: "0.3em", textTransform: "uppercase", color: SAGE, position: "relative" }}>{invitedLabel}</p>
                <p style={{ fontFamily: TITLE, fontSize: W * 0.135, lineHeight: 1.12, color: EVERGREEN, marginTop: W * 0.04, position: "relative" }}>{groomName}</p>
                <p style={{ fontFamily: SUBTITLE, fontStyle: "italic", fontSize: W * 0.058, lineHeight: 1, color: GOLD_DEEP, position: "relative" }}>{andLabel}</p>
                <p style={{ fontFamily: TITLE, fontSize: W * 0.135, lineHeight: 1.12, color: EVERGREEN, position: "relative" }}>{brideName}</p>
                <div style={{ marginTop: W * 0.03, position: "relative" }}>
                  <Sprig width={W * 0.5} color={GOLD} />
                </div>
                <p dir="ltr" style={{ fontFamily: LABEL, fontSize: Math.max(8.5, W * 0.036), letterSpacing: "0.3em", color: INK, marginTop: W * 0.025, position: "relative" }}>
                  {dateText}
                </p>
                {placeText && (
                  <p style={{ fontFamily: SUBTITLE, fontStyle: "italic", fontSize: Math.max(12, W * 0.05), color: MUTED, marginTop: W * 0.012, position: "relative" }}>{placeText}</p>
                )}
              </div>

              {doorBack("left")}
              {doorBack("right")}
              {doorFront("left")}
              {doorFront("right")}

              {/* a slow gleam of light across the closed card */}
              {!reduced && (
                <span
                  aria-hidden
                  className="pointer-events-none"
                  style={{
                    position: "absolute",
                    inset: 0,
                    zIndex: 5,
                    borderRadius: 3,
                    background: "linear-gradient(115deg, rgba(255,252,240,0) 38%, rgba(255,252,240,.42) 48%, rgba(255,252,240,0) 58%)",
                    backgroundSize: "260% 100%",
                    mixBlendMode: "screen",
                    opacity: doorsTurning ? 0 : 1,
                    transition: "opacity .25s ease",
                    animation: "po-gleam 6.5s ease-in-out 1.8s infinite",
                  }}
                />
              )}

              {/* florets puffing out as the doors open */}
              {doorsOpen && !reduced && (
                <div aria-hidden className="pointer-events-none" style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 0, zIndex: 9 }}>
                  {burst.map((p, i) => (
                    <span
                      key={i}
                      style={
                        {
                          position: "absolute",
                          left: 0,
                          top: `${p.y}%`,
                          opacity: 0,
                          "--dx": `${p.dx}px`,
                          "--dy": `${p.dy}px`,
                          "--rot": p.rot,
                          animation: `po-burst 1.9s cubic-bezier(.2,.7,.3,1) ${p.delay}ms both`,
                        } as React.CSSProperties
                      }
                    >
                      <Floret size={p.size} color={p.tone} center={p.tone === PAPER ? GOLD_LIGHT : PAPER} />
                    </span>
                  ))}
                </div>
              )}

              {/* the vellum band */}
              <div
                aria-hidden
                style={{
                  position: "absolute",
                  left: -5,
                  right: -5,
                  top: cy - bandH / 2,
                  height: bandH,
                  zIndex: 6,
                  background: "linear-gradient(180deg, rgba(255,253,249,.64) 0%, rgba(250,246,238,.5) 50%, rgba(255,253,249,.64) 100%)",
                  backdropFilter: "blur(2.5px) saturate(1.05)",
                  WebkitBackdropFilter: "blur(2.5px) saturate(1.05)",
                  borderTop: "1px solid rgba(255,255,255,.95)",
                  borderBottom: "1px solid rgba(255,255,255,.95)",
                  boxShadow: "0 3px 8px rgba(60,52,36,.14)",
                  transform: bandOff ? `translateY(${H * 0.32}px)` : "none",
                  opacity: bandOff ? 0 : 1,
                  transition: ease(560, "cubic-bezier(.45,0,.7,.5)"),
                }}
              >
                <span style={{ position: "absolute", left: 0, right: 0, top: bandH * 0.14, borderTop: `0.7px solid ${GOLD}`, opacity: 0.85 }} />
                <span style={{ position: "absolute", left: 0, right: 0, bottom: bandH * 0.14, borderTop: `0.7px solid ${GOLD}`, opacity: 0.85 }} />
                <span style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: 5, background: "rgba(60,52,36,.1)" }} />
                <span style={{ position: "absolute", top: 0, bottom: 0, right: 0, width: 5, background: "rgba(60,52,36,.1)" }} />
              </div>

              {/* champagne silk ribbon round the band, sliding away to both sides */}
              {[0, 1].map((i) => (
                <div
                  key={`ribbon${i}`}
                  aria-hidden
                  style={{
                    position: "absolute",
                    top: cy - ribbonH / 2,
                    height: ribbonH,
                    [i ? "right" : "left"]: -7,
                    width: "calc(50% + 7px)",
                    zIndex: 7,
                    background: SATIN,
                    boxShadow: "0 2px 4px -1px rgba(70,52,20,.42)",
                    overflow: "hidden",
                    transform: untied ? `translateX(${i ? 75 : -75}%)` : "none",
                    opacity: untied ? 0 : 1,
                    transition: reduced ? "none" : "transform .6s cubic-bezier(.5,0,.75,.4) .12s, opacity .35s ease .3s",
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      inset: 0,
                      background: "linear-gradient(100deg, rgba(255,255,255,0) 40%, rgba(255,247,222,.7) 50%, rgba(255,255,255,0) 60%)",
                      backgroundSize: "260% 100%",
                      animation: reduced ? undefined : `po-sheen 4.4s ease-in-out ${i ? 0.25 : 0}s infinite`,
                    }}
                  />
                  <span style={{ position: "absolute", top: 0, bottom: 0, [i ? "right" : "left"]: 0, width: 7, background: "rgba(70,52,20,.35)" }} />
                </div>
              ))}

              {/* the bow: two loops, a knot and two tails, which come apart when it is untied */}
              {[-1, 1].map((s) => (
                <div
                  key={`tail${s}`}
                  aria-hidden
                  style={{
                    position: "absolute",
                    left: W / 2 - W * 0.035,
                    top: cy + knot * 0.25,
                    width: W * 0.07,
                    height: W * 0.3,
                    zIndex: 8,
                    transformOrigin: "50% 0",
                    transform: `rotate(${s * 24}deg)${untied ? ` translateY(${W * 0.22}px)` : ""}`,
                    opacity: untied ? 0 : 1,
                    transition: ease(520),
                    background: SATIN_SIDE,
                    clipPath: "polygon(8% 0, 92% 0, 100% 100%, 50% 86%, 0 100%)",
                    filter: "drop-shadow(0 3px 3px rgba(70,52,20,.32))",
                  }}
                />
              ))}
              {[-1, 1].map((s) => (
                <div
                  key={`loop${s}`}
                  aria-hidden
                  style={{
                    position: "absolute",
                    left: s < 0 ? W / 2 - loopW + 2 : W / 2 - 2,
                    top: cy - loopH / 2 - 1,
                    width: loopW,
                    height: loopH,
                    zIndex: 8,
                    transformOrigin: s < 0 ? "100% 50%" : "0 50%",
                    transform: untied ? `scale(.15) rotate(${s * 40}deg)` : "none",
                    opacity: untied ? 0 : 1,
                    transition: ease(440),
                  }}
                >
                  <svg viewBox="0 0 100 76" width="100%" height="100%" style={{ display: "block", overflow: "visible", transform: s > 0 ? "scaleX(-1)" : undefined, filter: "drop-shadow(0 3px 3px rgba(70,52,20,.32))" }}>
                    <defs>
                      <linearGradient id={`po-loop${s}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#caa96d" />
                        <stop offset=".42" stopColor="#f1e1b7" />
                        <stop offset=".7" stopColor="#b8955a" />
                        <stop offset="1" stopColor="#7c5f33" />
                      </linearGradient>
                    </defs>
                    <path d="M100 38 C 74 2, 18 -6, 6 20 C -2 40, 16 64, 42 60 C 66 56, 86 46, 100 41 Z" fill={`url(#po-loop${s})`} />
                    <path d="M100 39 C 80 27, 50 24, 36 34 C 50 41, 78 43, 100 41 Z" fill="#6e5429" opacity="0.6" />
                    <path d="M14 22 C 26 8, 58 10, 80 26" fill="none" stroke="#fff6dc" strokeWidth="1.6" strokeLinecap="round" opacity="0.75" />
                  </svg>
                </div>
              ))}
              <div
                aria-hidden
                style={{
                  position: "absolute",
                  left: W / 2 - knot / 2,
                  top: cy - knot * 0.6,
                  width: knot,
                  height: knot * 1.2,
                  zIndex: 9,
                  borderRadius: "36%",
                  background: "linear-gradient(90deg, #7c5f33 0%, #c6a56b 36%, #f2e3bb 50%, #b8955a 72%, #7c5f33 100%)",
                  boxShadow: "0 2px 4px rgba(70,52,20,.45), inset 0 -2px 3px rgba(70,52,20,.3)",
                  transform: untied ? "scale(.3)" : "none",
                  opacity: untied ? 0 : 1,
                  transition: reduced ? "none" : "transform .4s ease .1s, opacity .3s ease .2s",
                }}
              />
              {!opening && !reduced && (
                <span
                  aria-hidden
                  style={{
                    position: "absolute",
                    left: W / 2,
                    top: cy,
                    width: W * 0.5,
                    height: W * 0.24,
                    zIndex: 8,
                    borderRadius: "50%",
                    border: "1px solid rgba(255,250,236,.95)",
                    pointerEvents: "none",
                    animation: "po-breathe 2.8s ease-out infinite",
                  }}
                />
              )}

              {/* the tag with the guest's name, hanging from the bow */}
              <div
                style={{
                  position: "absolute",
                  left: W / 2,
                  top: cy + knot * 0.4,
                  zIndex: 10,
                  transform: untied ? `translateY(${W * 0.3}px) rotate(14deg)` : "none",
                  opacity: untied ? 0 : 1,
                  transition: ease(620),
                }}
              >
                <div style={{ transformOrigin: "0 0", animation: reduced || untied ? undefined : "po-swing 3.2s ease-in-out infinite alternate" }}>
                  <span aria-hidden style={{ position: "absolute", left: -0.5, top: 0, width: 1, height: W * 0.085, background: "rgba(151,119,65,.9)" }} />
                  <div
                    className="text-center"
                    style={{
                      position: "absolute",
                      top: W * 0.07,
                      left: 0,
                      transform: "translateX(-50%) rotate(-2deg)",
                      width: "max-content",
                      minWidth: W * 0.46,
                      maxWidth: W * 0.8,
                      padding: `${W * 0.055}px ${W * 0.055}px ${W * 0.035}px`,
                      background: `${glazeGrain(0.1)}, ${PAPER}`,
                      borderRadius: 3,
                      boxShadow: "0 10px 16px -8px rgba(60,52,36,.42), 0 1px 2px rgba(60,52,36,.14)",
                    }}
                  >
                    <CardRules inset={3} gap={2.5} />
                    <span
                      aria-hidden
                      style={{
                        position: "absolute",
                        left: "50%",
                        top: W * 0.014,
                        width: 7,
                        height: 7,
                        marginLeft: -3.5,
                        borderRadius: "50%",
                        background: "#f1ebdf",
                        boxShadow: `0 0 0 1.5px ${GOLD}`,
                      }}
                    />
                    <p style={{ fontFamily: LABEL, fontSize: 8, letterSpacing: "0.32em", textTransform: "uppercase", color: SAGE, position: "relative" }}>{guestLabel}</p>
                    <p
                      style={{
                        fontFamily: TITLE,
                        fontSize: guestName.length > 24 ? W * 0.064 : W * 0.078,
                        lineHeight: 1.15,
                        color: EVERGREEN,
                        marginTop: 2,
                        position: "relative",
                      }}
                    >
                      {guestName}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* tap cue */}
        <div className="flex flex-col items-center text-center" style={{ position: "absolute", left: "50%", top: "100%", transform: "translateX(-50%)", width: "min(92vw, 420px)", marginTop: 30 }}>
          <span
            style={{
              fontFamily: LABEL,
              fontSize: 10,
              letterSpacing: "0.36em",
              textTransform: "uppercase",
              color: SAGE,
              opacity: opening ? 0.6 : 1,
              transition: "opacity .4s ease",
              animation: reduced ? undefined : "po-in 1.2s ease 1.3s both",
            }}
          >
            {opening ? skipLabel : tapLabel}
          </span>
          <span aria-hidden style={{ width: 46, height: 1, background: GOLD, marginTop: 10, animation: reduced ? undefined : "po-cue 2.4s ease-in-out infinite" }} />
        </div>
      </div>

      {/* the page glows white as the card comes forward */}
      <div aria-hidden className="pointer-events-none" style={{ position: "absolute", inset: 0, background: GLOW, opacity: step >= 6 ? 1 : 0, transition: "opacity .45s ease" }} />
    </div>
  );
};
