import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import bow from "@/assets/porcelaine/bow.webp";
import emboss from "@/assets/porcelaine/emboss.webp";
import florals from "@/assets/porcelaine/florals.webp";
import linen from "@/assets/porcelaine/linen.webp";
import { prefersReducedMotion } from "@/components/templates/reverie/ReverieEffects";
import { CardRules, Floret, Sprig } from "./PorcelaineArt";
import { EVERGREEN, GOLD, GOLD_DEEP, GOLD_LIGHT, INK, MUTED, PAPER, SAGE, SAGE_SOFT, glazeGrain, seeded, useBoxSize } from "./porcelaineTheme";

/**
 * Opening screen for Porcelaine: a gatefold invitation in heavy cotton paper, its doors
 * blind-embossed with a toile and a foil monogram pressed into a debossed oval, lying on
 * ivory linen in dappled sunlight. It is tied with a champagne silk ribbon and bow, with a
 * little paper tag carrying the guest's name. Tapping unties the bow, slips the ribbon away
 * and swings both doors open onto the invitation card in a puff of petals; the card then
 * lifts toward the guest and the page glows into the invitation.
 * A second tap skips ahead.
 */

// Timeline after the tap (ms)
const UNTIE_AT = 0;
const DOORS_AT = 700;
const DOORS_HALF_MS = 430; // the doors' fronts turn edge-on, then their insides fall open
const BACKS_AT = DOORS_AT + DOORS_HALF_MS;
const LIFT_AT = 2750;
const GLOW_AT = 3200;
const FADE_AT = 3500;
const FADE_MS = 800;

const LABEL = '"Jost", "Montserrat", sans-serif';
const TITLE = "var(--font-template-title)";
const SUBTITLE = "var(--font-template-subtitle)";

const BAND_Y = 0.5; // the ribbon and bow sit across the middle
const BOW_KNOT = 0.259; // where the knot sits down the bow image (fraction of its height)
const BOW_RATIO = 583 / 560; // bow image height / width
const SATIN = "linear-gradient(180deg, #c9a774 0%, #dfc596 20%, #f2e3c5 42%, #ead6b1 58%, #d9be90 80%, #c8a672 100%)";
const PAPER_FRONT = "#f6f1e7"; // the cotton stock of the gatefold doors
// a deeper foil than GOLD_FOIL, so small pressed letters still read on ivory
const FOIL_PRESSED = "linear-gradient(105deg, #85652f 0%, #b08c50 26%, #d6bb85 44%, #ad8a51 60%, #86662f 82%, #a6844b 100%)";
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
@keyframes po-bow { from { transform: scale(1) rotate(0deg); } to { transform: scale(1.035) rotate(-.6deg); } }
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
  const doorsTurning = step >= 3;
  const doorsOpen = step >= 4;
  const lifted = step >= 5;
  const cy = H * BAND_Y;
  const ribbonH = Math.max(10, W * 0.062);
  const bowW = W * 0.52;
  const bowH = bowW * BOW_RATIO;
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
        tone: i % 2 === 0 ? PAPER : GOLD_LIGHT,
      };
    });
  }, []);

  /** One door of the gatefold: cotton paper with a blind-embossed toile panel, the monogram split by the fold. */
  const doorFront = (side: "left" | "right") => {
    const left = side === "left";
    const margin = W * 0.05;
    const pressed = "rgba(104,88,60,.2)";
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
          borderRadius: left ? "2px 0 0 2px" : "0 2px 2px 0",
          background: `${glazeGrain(0.07)}, ${PAPER_FRONT}`,
          // the paper's cut edge catches the light; the fold reads as a fine crease
          boxShadow: left
            ? "inset 1px 1px 0 rgba(255,255,255,.95), inset -1px 0 0 rgba(96,80,54,.22)"
            : "inset -1px 1px 0 rgba(255,255,255,.8), inset 1px 0 0 rgba(255,255,255,.95)",
        }}
      >
        {/* the blind-embossed panel, pressed a hair below the margin */}
        <span
          style={{
            position: "absolute",
            top: margin,
            bottom: margin,
            [side]: margin,
            [left ? "right" : "left"]: -2,
            backgroundColor: PAPER_FRONT,
            backgroundImage: `url(${emboss})`,
            backgroundSize: `${H * 1.2}px ${H * 1.2}px`,
            backgroundPosition: `${(left ? 0 : -W / 2) - H * 0.08 + margin}px ${-H * 0.06}px`,
            borderTop: `1px solid ${pressed}`,
            borderBottom: `1px solid ${pressed}`,
            [left ? "borderLeft" : "borderRight"]: `1px solid ${pressed}`,
            boxShadow: `0 1px 0 rgba(255,255,255,.9), inset 0 1px 1.5px rgba(96,80,54,.12)`,
          }}
        />
        {/* soft daylight from the top left and a little shade toward the fold */}
        <span
          style={{
            position: "absolute",
            inset: 0,
            background: left
              ? "linear-gradient(90deg, rgba(255,255,255,.16) 0%, rgba(255,255,255,0) 42%, rgba(80,66,44,0) 80%, rgba(80,66,44,.09) 100%)"
              : "linear-gradient(270deg, rgba(80,66,44,.05) 0%, rgba(80,66,44,0) 30%, rgba(80,66,44,0) 86%, rgba(80,66,44,.05) 100%)",
          }}
        />
        {/* the couple's initials in gold foil, pressed into a plain debossed oval across the fold */}
        <div
          className="flex items-center justify-center"
          style={{
            position: "absolute",
            top: H * 0.09,
            [left ? "right" : "left"]: -W * 0.13,
            width: W * 0.26,
            height: W * 0.32,
            borderRadius: "50%",
            background: `${glazeGrain(0.06)}, #f8f4eb`,
            boxShadow: "inset 1.5px 2px 3px rgba(96,80,54,.26), inset -1px -1.5px 1px rgba(255,255,255,.95), 0 1px 0 rgba(255,255,255,.9), 0 -1px 0 rgba(104,88,60,.12)",
          }}
        >
          <span style={{ position: "absolute", inset: W * 0.017, borderRadius: "50%", border: "0.8px solid rgba(176,145,94,.7)" }} />
          <span
            dir="ltr"
            style={{
              display: "inline-block",
              // room for the script's swashes, which overhang the letters and would lose their foil
              padding: "0.12em 0.22em",
              fontFamily: TITLE,
              fontSize: W * 0.067,
              lineHeight: 1.1,
              whiteSpace: "nowrap",
              color: "transparent",
              backgroundImage: FOIL_PRESSED,
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              filter: "drop-shadow(0 .6px 0 rgba(255,255,255,.9)) drop-shadow(0 -.4px 0 rgba(96,76,40,.25))",
            }}
          >
            {initials[0]}
            <span style={{ fontSize: "0.72em", margin: "0 0.06em" }}>&amp;</span>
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
                  boxShadow: lifted ? "0 40px 60px -26px rgba(60,52,36,.5)" : "0 1px 1px rgba(60,52,36,.14), 0 8px 12px -6px rgba(60,52,36,.2), 0 30px 44px -24px rgba(60,52,36,.42)",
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
                    background: "linear-gradient(115deg, rgba(255,252,240,0) 38%, rgba(255,252,240,.3) 48%, rgba(255,252,240,0) 58%)",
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

              {/* champagne silk ribbon wrapped round the card, sliding away to both sides */}
              {[0, 1].map((i) => (
                <div
                  key={`ribbon${i}`}
                  aria-hidden
                  style={{
                    position: "absolute",
                    top: cy - ribbonH / 2,
                    height: ribbonH,
                    [i ? "right" : "left"]: -1.5,
                    width: "calc(50% + 1.5px)",
                    zIndex: 7,
                    background: SATIN,
                    boxShadow: "0 1.5px 2px rgba(90,70,30,.22), 0 4px 6px -2px rgba(90,70,30,.2)",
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
                  {/* where the ribbon turns round the card's edge */}
                  <span style={{ position: "absolute", top: 0, bottom: 0, [i ? "right" : "left"]: 0, width: 4, background: `linear-gradient(${i ? 270 : 90}deg, rgba(110,84,40,.32), rgba(110,84,40,0))` }} />
                </div>
              ))}

              {/* the silk bow, lifted away when it is untied */}
              <div
                aria-hidden
                style={{
                  position: "absolute",
                  left: (W - bowW) / 2,
                  top: cy - bowH * BOW_KNOT,
                  width: bowW,
                  height: bowH,
                  zIndex: 9,
                  transformOrigin: `50% ${BOW_KNOT * 100}%`,
                  transform: untied ? `translateY(${-W * 0.16}px) scale(.72) rotate(-9deg)` : "none",
                  opacity: untied ? 0 : 1,
                  transition: reduced ? "none" : "transform .62s cubic-bezier(.5,0,.7,.4), opacity .45s ease .12s",
                  pointerEvents: "none",
                }}
              >
                <img
                  src={bow}
                  alt=""
                  draggable={false}
                  style={{
                    display: "block",
                    width: "100%",
                    height: "100%",
                    transformOrigin: `50% ${BOW_KNOT * 100}%`,
                    filter: "saturate(.86) drop-shadow(0 5px 6px rgba(90,70,30,.26)) drop-shadow(0 1px 1px rgba(90,70,30,.22))",
                    animation: reduced || opening ? undefined : "po-bow 2.6s ease-in-out infinite alternate",
                  }}
                />
              </div>

              {/* the tag with the guest's name, hanging from the bow */}
              <div
                style={{
                  position: "absolute",
                  left: W / 2,
                  top: cy + W * 0.03,
                  zIndex: 10,
                  transform: untied ? `translateY(${W * 0.3}px) rotate(14deg)` : "none",
                  opacity: untied ? 0 : 1,
                  transition: ease(620),
                }}
              >
                <div style={{ transformOrigin: "0 0", animation: reduced || untied ? undefined : "po-swing 3.2s ease-in-out infinite alternate" }}>
                  <span aria-hidden style={{ position: "absolute", left: -0.5, top: 0, width: 1, height: W * 0.3, background: "linear-gradient(180deg, rgba(166,134,82,.95), rgba(190,160,110,.9))", boxShadow: "1px 1px 1px rgba(60,52,36,.12)" }} />
                  <div
                    className="text-center"
                    style={{
                      position: "absolute",
                      top: W * 0.285,
                      left: 0,
                      transform: "translateX(-50%) rotate(-2deg)",
                      width: "max-content",
                      minWidth: W * 0.46,
                      maxWidth: W * 0.8,
                      padding: `${W * 0.055}px ${W * 0.055}px ${W * 0.035}px`,
                      background: `${glazeGrain(0.08)}, linear-gradient(170deg, #fffdf8 0%, #faf6ee 100%)`,
                      borderRadius: 2,
                      boxShadow: "0 12px 18px -10px rgba(60,52,36,.45), 0 2px 3px -1px rgba(60,52,36,.18), inset 0 1px 0 rgba(255,255,255,.9)",
                    }}
                  >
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
                        background: "radial-gradient(circle at 50% 40%, #ebe4d6 0%, #f5f0e6 70%)",
                        boxShadow: "0 0 0 1.4px #c4a571, 0 0 0 2px rgba(120,94,50,.35), inset 0 1px 1px rgba(96,80,54,.3)",
                      }}
                    />
                    <p style={{ fontFamily: LABEL, fontSize: 8, letterSpacing: "0.32em", textTransform: "uppercase", color: MUTED, position: "relative" }}>{guestLabel}</p>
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
