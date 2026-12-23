import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import bow from "@/assets/porcelaine/bow.webp";
import emboss from "@/assets/porcelaine/emboss.webp";
import florals from "@/assets/porcelaine/florals.webp";
import light from "@/assets/porcelaine/light.webp";
import linen from "@/assets/porcelaine/linen.webp";
import paper from "@/assets/porcelaine/paper.webp";
import ribbon from "@/assets/porcelaine/ribbon.webp";
import { prefersReducedMotion } from "@/components/templates/reverie/ReverieEffects";
import { CardRules, Floret, Sprig } from "./PorcelaineArt";
import { EVERGREEN, GOLD, GOLD_DEEP, GOLD_LIGHT, INK, MUTED, PAPER, SAGE, SAGE_SOFT, glazeGrain, seeded, useBoxSize } from "./porcelaineTheme";

/**
 * Opening screen for Porcelaine: a gatefold invitation in heavy deckle-edged cotton paper,
 * its doors softly blind-embossed with a toile and a foil monogram pressed into a debossed
 * oval, lying on ivory linen in dappled sunlight (the same leaf shadows fall across the
 * card). It is tied with a woven champagne satin ribbon and bow, and a cotton tag carrying
 * the guest's name hangs from the knot on a silk cord. Tapping pulls the bow loose, slides
 * both ends of the ribbon off round the card's edges and swings the doors open onto the
 * invitation card in a puff of petals; the card then lifts toward the guest and the page
 * glows into the invitation.
 * A second tap skips ahead.
 */

// Timeline after the tap (ms)
const UNTIE_AT = 0;
const RIBBON_SLIDE_DELAY = 260; // the bow collapses first, then the ribbon's ends slide away
const RIBBON_SLIDE_MS = 720;
const DOORS_AT = 1000;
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
@keyframes po-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes po-arrive { from { opacity: 0; transform: translateY(30px) rotate(-3deg) scale(.96); } to { opacity: 1; transform: none; } }
@keyframes po-breeze { from { transform: scale(1.08) translate(-1.6%, .8%); } to { transform: scale(1.1) translate(1.6%, -.8%); } }
@keyframes po-cue { 0%, 100% { transform: scaleX(.35); opacity: .4; } 50% { transform: scaleX(1); opacity: 1; } }
@keyframes po-drift { from { transform: translate3d(0, -10vh, 0) rotate(0deg); } to { transform: translate3d(14vw, 115vh, 0) rotate(300deg); } }
@keyframes po-burst { 0% { opacity: 0; transform: translate(0, 0) scale(.4) rotate(0deg); } 15% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(1) rotate(var(--rot)); } }
@keyframes po-bow-pull { 0% { transform: none; opacity: 1; } 22% { transform: scale(1.04, .96) rotate(1.5deg); opacity: 1; } 70% { transform: translate(3%, 2%) scale(.5, .62) rotate(-3deg); opacity: .92; } 100% { transform: translate(6%, 5%) scale(.16, .3) rotate(-6deg); opacity: 0; } }
`;

/** A deckled outline for clip-path: points walk the edges with small fibrous bites taken
 *  out of them. Lengths in % with the bites in px, so it fits any box. `edges` picks which
 *  sides are deckled (top, right, bottom, left); the others stay as clean cuts. */
const deckle = (seed: number, edges: [boolean, boolean, boolean, boolean], depth = 1.3, n = [44, 60]) => {
  const rand = seeded(seed);
  let prev = 0;
  const bite = () => {
    prev = prev * 0.55 + rand() * depth * 0.9;
    return prev.toFixed(2);
  };
  const pts: string[] = [];
  const [top, right, bottom, left] = edges;
  for (let i = 0; i <= n[0]; i++) pts.push(`${((i / n[0]) * 100).toFixed(2)}% ${top ? bite() : 0}px`);
  for (let i = 1; i <= n[1]; i++) pts.push(`calc(100% - ${right ? bite() : 0}px) ${((i / n[1]) * 100).toFixed(2)}%`);
  for (let i = n[0] - 1; i >= 0; i--) pts.push(`${((i / n[0]) * 100).toFixed(2)}% calc(100% - ${bottom ? bite() : 0}px)`);
  for (let i = n[1] - 1; i >= 1; i--) pts.push(`${left ? bite() : 0}px ${((i / n[1]) * 100).toFixed(2)}%`);
  return `polygon(${pts.join(", ")})`;
};
const DECKLE_LEFT_DOOR = deckle(71, [true, false, true, true]);
const DECKLE_RIGHT_DOOR = deckle(72, [true, true, true, false]);
const DECKLE_TAG = deckle(73, [true, true, true, true], 1.1, [36, 14]);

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
  const rootRef = useRef<HTMLDivElement>(null);
  // Where the linen (and its leaf shadows) sits relative to the card, so the same light can fall on the card.
  const [lightBox, setLightBox] = useState<{ x: number; y: number; w: number; h: number; delay: number } | null>(null);
  const mountedAt = useRef(0);
  const arrived = useRef(false);
  const [step, setStep] = useState(0);
  const timers = useRef<number[]>([]);
  const started = useRef(false);
  const finished = useRef(false);
  // Latest callbacks, so a parent re-render never restarts the timeline.
  const callbacks = useRef({ onReveal, onDone });
  callbacks.current = { onReveal, onDone };

  useEffect(() => {
    mountedAt.current = performance.now();
  }, []);
  useEffect(() => {
    const measure = () => {
      const root = rootRef.current;
      const card = boxRef.current;
      if (!root || !card) return;
      const r = root.getBoundingClientRect();
      const c = card.getBoundingClientRect();
      setLightBox({
        x: r.left - r.width * 0.04 - c.left,
        y: r.top - r.height * 0.04 - c.top,
        w: r.width * 1.08,
        h: r.height * 1.08,
        delay: (performance.now() - mountedAt.current) / 1000,
      });
    };
    // the card glides in first; measure once it has settled, and again on any resize
    const id = window.setTimeout(
      () => {
        arrived.current = true;
        measure();
      },
      arrived.current ? 0 : 1700,
    );
    window.addEventListener("resize", measure);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("resize", measure);
    };
  }, [box.w, boxRef]);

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
  const tagTop = W * 0.29; // from the knot down to the tag's top edge
  const holeY = W * 0.03; // the punched hole, below the tag's top edge
  const holeDx = -0.4; // where the cord meets the hole, from the knot's line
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
          clipPath: left ? DECKLE_LEFT_DOOR : DECKLE_RIGHT_DOOR,
          // with the cotton texture multiplied in, this comes out the same tone as the embossed panel
          backgroundColor: "#faf8f4",
          backgroundImage: `url(${paper})`,
          backgroundSize: "256px 256px",
          backgroundBlendMode: "multiply",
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
      ref={rootRef}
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
          <p className="po-label" style={{ fontFamily: LABEL, fontSize: 10.5, fontWeight: 400, letterSpacing: "0.36em", textTransform: "uppercase", color: SAGE }}>{kicker}</p>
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
              {/* the invitation card inside, a hair smaller than the folder so it never shows past its deckled edges */}
              <div
                className="flex flex-col items-center justify-center text-center"
                style={{
                  position: "absolute",
                  inset: 2.5,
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
                <p className="po-label-sm" style={{ fontFamily: LABEL, fontSize: Math.max(8, W * 0.032), letterSpacing: "0.3em", textTransform: "uppercase", color: SAGE, position: "relative" }}>{invitedLabel}</p>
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

              {/* the narrow gap where the doors meet shows only shadowed paper, never the card's lettering */}
              <span
                aria-hidden
                style={{
                  position: "absolute",
                  left: "calc(50% - 2px)",
                  width: 4,
                  top: 0,
                  bottom: 0,
                  zIndex: 4,
                  background: "#e4dccb",
                  opacity: doorsTurning ? 0 : 1,
                  transition: reduced ? "none" : "opacity .25s ease",
                }}
              />
              {doorBack("left")}
              {doorBack("right")}
              {doorFront("left")}
              {doorFront("right")}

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

              {/* woven satin ribbon wrapped round the card. Untied, both ends slide off to the sides and
                  disappear round the card's edges (the box clips them there). */}
              <div
                aria-hidden
                style={{
                  position: "absolute",
                  left: -1.5,
                  right: -1.5,
                  top: cy - ribbonH / 2 - 6,
                  height: ribbonH + 14,
                  zIndex: 7,
                  overflow: "hidden",
                  pointerEvents: "none",
                }}
              >
                {[0, 1].map((i) => (
                  <div
                    key={`ribbon${i}`}
                    style={{
                      position: "absolute",
                      top: 6,
                      height: ribbonH,
                      [i ? "right" : "left"]: 0,
                      width: "50%",
                      backgroundColor: "#e2c595",
                      backgroundImage: `url(${ribbon})`,
                      backgroundSize: `${ribbonH * (1024 / 56)}px ${ribbonH}px`,
                      backgroundRepeat: "repeat-x",
                      backgroundPosition: i ? `${-(W / 2 + 1.5)}px 0` : "0 0",
                      filter: "saturate(.86)",
                      boxShadow: "0 1.5px 2px rgba(90,70,30,.24), 0 4px 7px -3px rgba(90,70,30,.26)",
                      transform: untied ? `translateX(${i ? 102 : -102}%)` : "none",
                      transition: reduced ? "none" : `transform ${RIBBON_SLIDE_MS}ms cubic-bezier(.55,.02,.3,1) ${RIBBON_SLIDE_DELAY}ms`,
                    }}
                  />
                ))}
                {/* where the ribbon turns round the card's edges */}
                {[0, 1].map((i) => (
                  <span
                    key={`wrap${i}`}
                    style={{
                      position: "absolute",
                      top: 6,
                      height: ribbonH,
                      [i ? "right" : "left"]: 0,
                      width: 5,
                      background: `linear-gradient(${i ? 270 : 90}deg, rgba(96,70,30,.42), rgba(96,70,30,0))`,
                      opacity: untied ? 0 : 1,
                      transition: reduced ? "none" : `opacity .25s ease ${RIBBON_SLIDE_DELAY + 120}ms`,
                    }}
                  />
                ))}
              </div>

              {/* the silk bow: untying pulls its loops into the knot and it slips away */}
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
                  animation: untied && !reduced ? "po-bow-pull .6s cubic-bezier(.45,0,.75,.5) both" : undefined,
                  opacity: untied && reduced ? 0 : undefined,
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
                    filter: "saturate(.86) drop-shadow(1px 5px 5px rgba(90,70,30,.26)) drop-shadow(0 1px 1px rgba(90,70,30,.22))",
                  }}
                />
              </div>

              {/* a cotton tag with the guest's name, tied to the bow's knot by a silk cord looped through
                  its punched hole. It lies under the bow's tails, and slides away as the ribbon comes undone. */}
              <div
                style={{
                  position: "absolute",
                  left: W / 2,
                  top: cy,
                  zIndex: 8,
                  transform: untied ? `translate(${W * 0.05}px, ${W * 0.36}px) rotate(8deg)` : "none",
                  opacity: untied ? 0 : 1,
                  transition: reduced ? "none" : "transform .75s cubic-bezier(.5,0,.7,.45) .1s, opacity .45s ease .36s",
                }}
              >
                {/* the strand that passes behind the tag's top edge */}
                <svg aria-hidden width={24} height={tagTop + 6} viewBox={`-12 0 24 ${tagTop + 6}`} style={{ position: "absolute", left: -12, top: 0, overflow: "visible", filter: "drop-shadow(1px 1.5px 1px rgba(60,52,36,.25))" }}>
                  <path d={`M0 0 C 2 ${tagTop * 0.45}, 5 ${tagTop * 0.8}, 4.5 ${tagTop + 6}`} fill="none" stroke="#b5965f" strokeWidth={1.4} strokeLinecap="round" />
                  <path d={`M0 0 C 2 ${tagTop * 0.45}, 5 ${tagTop * 0.8}, 4.5 ${tagTop + 6}`} fill="none" stroke="#efdcb4" strokeWidth={0.5} strokeLinecap="round" transform="translate(-.4 0)" />
                </svg>
                <div
                  style={{
                    position: "absolute",
                    top: tagTop,
                    left: 0,
                    transform: "translateX(-50%) rotate(-2.2deg)",
                    transformOrigin: "50% 0",
                    filter: "drop-shadow(1.5px 3px 2.5px rgba(60,52,36,.3)) drop-shadow(0 .6px .6px rgba(60,52,36,.22))",
                  }}
                >
                  <div
                    className="text-center"
                    style={{
                      position: "relative",
                      width: "max-content",
                      minWidth: W * 0.46,
                      maxWidth: W * 0.8,
                      padding: `${W * 0.06}px ${W * 0.06}px ${W * 0.04}px`,
                      clipPath: DECKLE_TAG,
                      backgroundColor: "#fcf9f3",
                      backgroundImage: `linear-gradient(172deg, rgba(255,255,255,.55) 0%, rgba(255,255,255,0) 45%, rgba(110,92,62,.06) 100%), url(${paper})`,
                      backgroundSize: "auto, 200px 200px",
                      backgroundBlendMode: "normal, multiply",
                    }}
                  >
                    {/* the punched hole, showing the card beneath */}
                    <span
                      aria-hidden
                      style={{
                        position: "absolute",
                        left: "50%",
                        top: holeY - 3,
                        width: 6,
                        height: 6,
                        marginLeft: -3,
                        borderRadius: "50%",
                        background: "#ece5d7",
                        boxShadow: "inset 0.6px 1.2px 1.4px rgba(60,52,36,.45)",
                      }}
                    />
                    <p className="po-label-sm" style={{ fontFamily: LABEL, fontSize: 8, letterSpacing: "0.32em", textTransform: "uppercase", color: MUTED, position: "relative" }}>{guestLabel}</p>
                    <p
                      style={{
                        fontFamily: TITLE,
                        fontSize: guestName.length > 24 ? W * 0.064 : W * 0.078,
                        lineHeight: 1.15,
                        color: EVERGREEN,
                        marginTop: 2,
                        position: "relative",
                        textWrap: "balance",
                        // printed ink sits a hair into the cotton
                        textShadow: "0 .6px 0 rgba(255,255,255,.7)",
                      }}
                    >
                      {guestName}
                    </p>
                  </div>
                </div>
                {/* the strand that comes down in front and goes through the hole */}
                <svg aria-hidden width={24} height={tagTop + holeY + 2} viewBox={`-12 0 24 ${tagTop + holeY + 2}`} style={{ position: "absolute", left: -12, top: 0, overflow: "visible", filter: "drop-shadow(1px 1.5px 1px rgba(60,52,36,.28))" }}>
                  <path d={`M0 0 C -2.5 ${tagTop * 0.5}, -2.5 ${tagTop * 0.85}, ${holeDx} ${tagTop + holeY}`} fill="none" stroke="#b5965f" strokeWidth={1.4} strokeLinecap="round" />
                  <path d={`M0 0 C -2.5 ${tagTop * 0.5}, -2.5 ${tagTop * 0.85}, ${holeDx} ${tagTop + holeY}`} fill="none" stroke="#f1e0bc" strokeWidth={0.5} strokeLinecap="round" transform="translate(-.4 0)" />
                </svg>
              </div>

              {/* the same leaf-dappled daylight that lies on the linen, falling across the closed card */}
              {lightBox && !reduced && (
                <span
                  aria-hidden
                  className="pointer-events-none"
                  style={{
                    position: "absolute",
                    inset: 0,
                    zIndex: 12,
                    overflow: "hidden",
                    mixBlendMode: "multiply",
                    animation: "po-fade .9s ease both",
                  }}
                >
                  <span style={{ position: "absolute", inset: 0, opacity: doorsTurning ? 0 : 0.82, transition: "opacity .3s ease" }}>
                    <span
                      style={{
                        position: "absolute",
                        left: lightBox.x,
                        top: lightBox.y,
                        width: lightBox.w,
                        height: lightBox.h,
                        backgroundImage: `url(${light})`,
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                        animation: `po-breeze 14s ease-in-out -${lightBox.delay.toFixed(3)}s infinite alternate`,
                      }}
                    />
                  </span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* tap cue */}
        <div className="flex flex-col items-center text-center" style={{ position: "absolute", left: "50%", top: "100%", transform: "translateX(-50%)", width: "min(92vw, 420px)", marginTop: 30 }}>
          <span
            className="po-label"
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
