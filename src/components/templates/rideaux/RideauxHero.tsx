import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import plaster from "@/assets/rideaux/plaster.webp";
import daylight from "@/assets/rideaux/daylight.webp";
import { SilkCurtains } from "./SilkCurtains";
import { CURTAIN_OPEN_MS, TIE_X, TIE_Y, curtainWide, swagDrop } from "./curtainGeometry";
import { Cord, HairRule, Tassel } from "./RideauxArt";
import { COCOA, GOLD, GOLD_FOIL_DEEP, MUTED, TAUPE, WALL, WALL_DEEP, seeded, useBoxSize } from "./rideauxTheme";

/**
 * The Rideaux hero: a limewash wall in afternoon light with an arched niche holding the
 * invitation, framed by ivory silk drapes under a festoon swag. Before it is opened the
 * drapes are drawn shut, with the guest's name on them; a tap ruffles the silk and draws
 * the drapes aside, where silk tassel tiebacks catch them, while the invitation in the
 * niche comes forward. Tapping again during the opening skips it.
 */

const STIR_AT = 0;
const CURTAINS_AT = 220;
const REVEAL_AT = 950;
const TIES_AT = CURTAINS_AT + Math.round(CURTAIN_OPEN_MS * 0.74);
const DONE_AT = CURTAINS_AT + CURTAIN_OPEN_MS + 250;

const LABEL_FONT = '"Jost", "Montserrat", sans-serif';
const FONT_SCRIPT = "var(--font-template-monogram)";
const FONT_TITLE = "var(--font-template-title)";
const FONT_SUBTITLE = "var(--font-template-subtitle)";

const KEYFRAMES = `
@keyframes ri-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes ri-cue { 0%, 100% { transform: scaleX(.35); opacity: .45; } 50% { transform: scaleX(1); opacity: 1; } }
@keyframes ri-swing { 0% { transform: rotate(9deg); } 30% { transform: rotate(-5deg); } 55% { transform: rotate(2.6deg); } 78% { transform: rotate(-1.1deg); } 100% { transform: rotate(0deg); } }
@keyframes ri-sway { from { transform: rotate(-1.2deg); } to { transform: rotate(1.4deg); } }
@keyframes ri-light { 0% { opacity: .78; transform: translate(0, 0); } 50% { opacity: 1; transform: translate(-.8%, .5%); } 100% { opacity: .86; transform: translate(.6%, -.4%); } }
@keyframes ri-mote { 0% { transform: translate(0, 0); opacity: 0; } 15% { opacity: var(--ri-o); } 85% { opacity: var(--ri-o); } 100% { transform: translate(var(--ri-dx), var(--ri-dy)); opacity: 0; } }
`;

type Labels = { dear: string; invited: string; tap: string; skip: string; open: string };

type Props = {
  opening: boolean;
  opened: boolean;
  reduced: boolean;
  onOpen: () => void;
  onReveal: () => void;
  onDone: () => void;
  initials: [string, string];
  guestName: string;
  labels: Labels;
  /** The invitation inside the niche. */
  children: React.ReactNode;
  /** Shown under the niche once the drapes are open. */
  footer?: React.ReactNode;
};

/** Dust drifting in the window light. */
const Motes = () => {
  const motes = useMemo(() => {
    const rand = seeded(29);
    return Array.from({ length: 16 }, () => ({
      left: 26 + rand() * 52,
      top: 18 + rand() * 60,
      size: 1.2 + rand() * 2.2,
      dx: `${Math.round((rand() - 0.3) * 60)}px`,
      dy: `${Math.round(-30 - rand() * 90)}px`,
      dur: 9 + rand() * 9,
      delay: -rand() * 16,
      o: 0.35 + rand() * 0.45,
    }));
  }, []);
  return (
    <div aria-hidden className="pointer-events-none" style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      {motes.map((m, i) => (
        <span
          key={i}
          style={
            {
              position: "absolute",
              left: `${m.left}%`,
              top: `${m.top}%`,
              width: m.size,
              height: m.size,
              borderRadius: "50%",
              background: "#fffaf0",
              boxShadow: "0 0 4px 1px rgba(255,246,226,.7)",
              ["--ri-dx" as string]: m.dx,
              ["--ri-dy" as string]: m.dy,
              ["--ri-o" as string]: m.o,
              animation: `ri-mote ${m.dur.toFixed(1)}s linear ${m.delay.toFixed(1)}s infinite`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};

/**
 * Centres the invitation in the niche and, where the niche is short (a landscape screen, a
 * small phone, a long name), scales it down to fit under the arch rather than spill out.
 */
const NicheFit = ({ children }: { children: React.ReactNode }) => {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    const measure = () => {
      const cs = getComputedStyle(outer);
      const room = outer.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const need = inner.offsetHeight;
      const next = need > 0 && room > 0 ? Math.min(1, room / need) : 1;
      setScale((prev) => (Math.abs(prev - next) > 0.005 ? next : prev));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(outer);
    ro.observe(inner);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={outerRef} className="relative flex h-full flex-col items-center justify-center text-center" style={{ padding: "16% 18px 5%" }}>
      <div ref={innerRef} className="flex w-full flex-none flex-col items-center" style={{ transform: scale < 1 ? `scale(${scale})` : undefined, transformOrigin: "50% 50%" }}>
        {children}
      </div>
    </div>
  );
};

export const RideauxHero = ({ opening, opened, reduced, onOpen, onReveal, onDone, initials, guestName, labels, children, footer }: Props) => {
  const [rootRef, box] = useBoxSize<HTMLDivElement>();
  const [stirKey, setStirKey] = useState(0);
  const [drawn, setDrawn] = useState(opened);
  const [tied, setTied] = useState(opened);
  const [skipped, setSkipped] = useState(false);
  const timers = useRef<number[]>([]);
  const started = useRef(false);
  const finished = useRef(opened);
  const callbacks = useRef({ onReveal, onDone });
  callbacks.current = { onReveal, onDone };

  const clearTimers = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);
  useEffect(() => clearTimers, [clearTimers]);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    clearTimers();
    setDrawn(true);
    setTied(true);
    setSkipped(true);
    callbacks.current.onReveal();
    timers.current.push(window.setTimeout(() => callbacks.current.onDone(), 350));
  }, [clearTimers]);

  useEffect(() => {
    if (!opening || started.current || finished.current) return;
    started.current = true;
    if (reduced) {
      finish();
      return;
    }
    const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
    at(STIR_AT, () => setStirKey((k) => k + 1));
    at(CURTAINS_AT, () => setDrawn(true));
    at(REVEAL_AT, () => callbacks.current.onReveal());
    at(TIES_AT, () => setTied(true));
    at(DONE_AT, () => {
      finished.current = true;
      callbacks.current.onDone();
    });
  }, [opening, reduced, finish]);

  const handleTap = () => {
    if (opened) return;
    if (!opening) onOpen();
    else finish();
  };
  const handleKey = (e: React.KeyboardEvent) => {
    if (opened) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleTap();
    }
  };

  const w = box.w || 390;
  const h = box.h || 844;
  const wide = curtainWide(w, h);
  const swagMid = swagDrop(w, h) * h;
  const tieX = TIE_X * wide * w;
  const tieY = TIE_Y * h;
  const tasselH = Math.min(150, Math.max(92, h * 0.13));
  const closed = !opening && !opened;
  const interactive = !opened;
  const nicheBox: React.CSSProperties = {
    position: "absolute",
    left: "50%",
    top: swagMid + Math.max(22, h * 0.03),
    bottom: Math.max(84, h * 0.115),
    width: Math.min(w * 0.64, Math.max(360, h * 0.56)),
    transform: "translateX(-50%)",
  };
  // the window's light keeps its proportions, falling a little left of centre
  const lightH = h * 1.12;
  const lightW = (lightH * 2) / 3;

  return (
    <div
      ref={rootRef}
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? (opening ? labels.skip : labels.open) : undefined}
      onClick={interactive ? handleTap : undefined}
      onKeyDown={interactive ? handleKey : undefined}
      className="focus-visible:outline-none"
      style={{
        position: "relative",
        minHeight: "100svh",
        overflow: "hidden",
        cursor: interactive ? "pointer" : undefined,
        backgroundColor: WALL,
        backgroundImage: `url(${plaster})`,
        backgroundSize: "512px 512px",
        WebkitTapHighlightColor: "transparent",
      }}
    >
      <style>{KEYFRAMES}</style>

      {/* the arched niche set into the wall */}
      <div aria-hidden style={nicheBox}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: "999px 999px 3px 3px",
            backgroundColor: WALL_DEEP,
            backgroundImage: `linear-gradient(180deg, rgba(70,54,38,.1) 0%, rgba(70,54,38,0) 34%, rgba(255,250,240,.16) 100%), url(${plaster})`,
            backgroundSize: "auto, 512px 512px",
            boxShadow:
              "inset 0 22px 30px -14px rgba(70,54,38,.3), inset 12px 0 22px -14px rgba(70,54,38,.22), inset -10px 0 20px -14px rgba(255,250,240,.5), 0 0 0 1px rgba(255,250,240,.55)",
          }}
        />
        {/* the sill */}
        <span
          aria-hidden
          style={{
            position: "absolute",
            left: -10,
            right: -10,
            bottom: -11,
            height: 12,
            borderRadius: 2,
            background: `linear-gradient(180deg, #fbf7ef 0%, #f1eadf 40%, #d8ccb8 100%)`,
            boxShadow: "0 12px 16px -8px rgba(70,54,38,.45), 0 -1px 0 rgba(70,54,38,.12)",
          }}
        />
      </div>

      {/* the room in shade, so the window's light reads where it falls */}
      <div aria-hidden className="pointer-events-none" style={{ position: "absolute", inset: 0, background: "rgba(112,90,64,.13)" }} />
      {/* afternoon light through a tall arched window, drifting as clouds pass */}
      <div aria-hidden className="pointer-events-none" style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
        <div
          style={{
            position: "absolute",
            left: w / 2 - lightW * 0.46,
            top: -h * 0.03,
            width: lightW,
            height: lightH,
            backgroundImage: `url(${daylight})`,
            backgroundSize: "100% 100%",
            opacity: 0.62,
            animation: reduced ? undefined : "ri-light 16s ease-in-out infinite alternate",
          }}
        />
      </div>
      {/* the room's shade toward the corners and the floor */}
      <div
        aria-hidden
        className="pointer-events-none"
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(110% 75% at 58% 36%, rgba(80,62,44,0) 42%, rgba(80,62,44,.16) 100%), linear-gradient(180deg, rgba(80,62,44,.08) 0%, rgba(80,62,44,.02) 30%, rgba(80,62,44,.02) 78%, rgba(80,62,44,.12) 100%)",
        }}
      />

      {/* the invitation, standing in the niche */}
      <div style={nicheBox}>
        <NicheFit>{children}</NicheFit>
      </div>

      {!reduced && <Motes />}
      {footer && (
        <div
          className="flex justify-center"
          style={{ position: "absolute", left: 0, right: 0, bottom: Math.max(18, h * 0.025), opacity: opened ? 1 : 0, transition: "opacity .8s ease .2s", pointerEvents: opened ? "auto" : "none" }}
        >
          {footer}
        </div>
      )}

      {/* the silk drapes */}
      <SilkCurtains open={drawn} stirKey={stirKey} reduced={reduced} settled={skipped} style={{ position: "absolute", inset: 0, zIndex: 5, pointerEvents: "none" }} />

      {/* silk tassel tiebacks, caught round the drapes once they are drawn back */}
      <svg
        aria-hidden
        width={w}
        height={h}
        className="pointer-events-none"
        style={{ position: "absolute", left: 0, top: 0, zIndex: 6, overflow: "visible", opacity: tied ? 1 : 0, transition: reduced ? "none" : "opacity .7s ease" }}
      >
        <Cord d={`M -6 ${tieY - 7} Q ${tieX * 0.55} ${tieY + 7} ${tieX + 6} ${tieY + 1}`} />
        <Cord d={`M ${w + 6} ${tieY - 7} Q ${w - tieX * 0.55} ${tieY + 7} ${w - tieX - 6} ${tieY + 1}`} />
      </svg>
      {[0, 1].map((i) => (
        <div
          key={i}
          aria-hidden
          className="pointer-events-none"
          style={{
            position: "absolute",
            zIndex: 6,
            top: tieY - 2,
            [i ? "right" : "left"]: tieX + 6 - (tasselH * 40) / 132 / 2,
            transformOrigin: "50% 0",
            opacity: tied ? 1 : 0,
            transition: reduced ? "none" : "opacity .6s ease",
            animation: tied && !reduced && !skipped ? "ri-swing 2.6s ease-out both" : undefined,
          }}
        >
          <div style={{ transformOrigin: "50% 0", animation: reduced ? undefined : `ri-sway ${i ? 5.2 : 4.6}s ease-in-out ${i ? -2 : 0}s infinite alternate` }}>
            <Tassel height={tasselH} style={{ filter: "drop-shadow(2px 5px 4px rgba(60,44,28,.32))" }} />
          </div>
        </div>
      ))}

      {/* on the closed drapes: the couple's initials and the guest's name */}
      {!opened && (
        <div
          className="pointer-events-none flex flex-col items-center justify-center text-center"
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 7,
            padding: "0 22px",
            opacity: closed ? 1 : 0,
            transform: closed ? "none" : "translateY(-10px)",
            transition: "opacity .6s ease, transform .8s ease",
          }}
        >
          <div style={{ position: "relative", padding: "34px 30px 30px", animation: reduced ? undefined : "ri-fade 1.4s ease .3s both" }}>
            <span
              aria-hidden
              style={{ position: "absolute", inset: "-30px -50px", background: "radial-gradient(closest-side, rgba(251,247,239,.82), rgba(251,247,239,.5) 55%, rgba(251,247,239,0))" }}
            />
            <p
              dir="ltr"
              style={{
                position: "relative",
                display: "inline-block",
                padding: "0.1em 0.3em",
                fontFamily: FONT_TITLE,
                fontStyle: "italic",
                fontWeight: 400,
                fontSize: "clamp(44px, 12vw, 56px)",
                lineHeight: 1.1,
                color: "transparent",
                backgroundImage: GOLD_FOIL_DEEP,
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                filter: "drop-shadow(0 1px 0 rgba(255,255,255,.7))",
              }}
            >
              {initials[0]}
              <span style={{ fontFamily: FONT_SCRIPT, fontStyle: "normal", fontSize: "0.72em", margin: "0 0.14em" }}>&amp;</span>
              {initials[1]}
            </p>
            <div className="relative flex justify-center" style={{ marginTop: 6 }}>
              <HairRule width={120} color={GOLD} />
            </div>
            <p className="ri-label" style={{ position: "relative", fontFamily: LABEL_FONT, fontSize: 10, letterSpacing: "0.36em", textTransform: "uppercase", color: TAUPE, marginTop: 16 }}>{labels.dear}</p>
            <p
              style={{
                position: "relative",
                fontFamily: FONT_SUBTITLE,
                fontStyle: "italic",
                fontWeight: 400,
                fontSize: guestName.length > 26 ? "clamp(24px, 6.6vw, 30px)" : "clamp(28px, 8vw, 36px)",
                lineHeight: 1.2,
                color: COCOA,
                marginTop: 6,
                maxWidth: 320,
                textWrap: "balance",
              }}
            >
              {guestName}
            </p>
            <p style={{ position: "relative", fontFamily: FONT_SUBTITLE, fontStyle: "italic", fontSize: 17, color: MUTED, marginTop: 8 }}>{labels.invited}</p>
          </div>
        </div>
      )}

      {/* tap cue */}
      {!opened && (
        <div
          className="pointer-events-none flex flex-col items-center"
          style={{ position: "absolute", left: 0, right: 0, bottom: "max(7svh, 34px)", zIndex: 7, opacity: opening ? 0.75 : 1, transition: "opacity .4s ease" }}
        >
          <span
            className="ri-label"
            style={{
              fontFamily: LABEL_FONT,
              fontSize: 10,
              letterSpacing: "0.38em",
              textTransform: "uppercase",
              color: COCOA,
              padding: "7px 14px",
              borderRadius: 999,
              background: "rgba(251,247,239,.72)",
              animation: reduced ? undefined : "ri-fade 1.2s ease 1.2s both",
            }}
          >
            {opening ? labels.skip : labels.tap}
          </span>
          <span aria-hidden style={{ width: 46, height: 1, background: GOLD, marginTop: 10, animation: reduced ? undefined : "ri-cue 2.4s ease-in-out infinite" }} />
        </div>
      )}
    </div>
  );
};
