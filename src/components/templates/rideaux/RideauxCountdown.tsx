import { RollingNumber, useInView } from "@/components/templates/reverie/ReverieEffects";
import plaster from "@/assets/rideaux/plaster.webp";
import daylight from "@/assets/rideaux/daylight.webp";
import { Cord, Tassel } from "./RideauxArt";
import { COCOA, WALL_DEEP } from "./rideauxTheme";

/**
 * The Rideaux countdown: an arcade of niches carved into the limewash wall. The days stand
 * in a tall gilt-framed niche hung with a silk cord festoon and two tassels; the hours,
 * minutes and seconds sit in three smaller niches below, each named on a brass plaque. The
 * window's light falls across the arcade, so the niches are drawn in two passes, the
 * carved recesses under the light and the figures over it, laid out identically.
 */

const LABEL_FONT = '"Jost", "Montserrat", sans-serif';
const FONT_COUNTDOWN = "var(--font-template-countdown)";

const BIG_W = "min(236px, 62vw)";
const BIG_RATIO = "236 / 296";
const SMALL_W = "min(100px, 26.5vw)";
const SMALL_RATIO = "100 / 134";
const ROW_GAP = "min(16px, 4vw)";
const ROW_TOP = 40;
/** A deeper foil than the ornaments, so the days read clearly in the light. */
const FIGURE_FOIL = "linear-gradient(100deg, #5f4520 0%, #8c6c36 24%, #c2a467 43%, #93733c 60%, #6a4e24 82%, #957640 100%)";

const KEYFRAMES = `
@keyframes ri-cd-rise { from { opacity: 0; transform: translateY(22px); } to { opacity: 1; transform: none; } }
@keyframes ri-cd-hang { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: none; } }
@keyframes ri-cd-swing { 0% { transform: rotate(10deg); } 30% { transform: rotate(-6deg); } 55% { transform: rotate(3deg); } 78% { transform: rotate(-1.2deg); } 100% { transform: rotate(0deg); } }
@keyframes ri-cd-sway { from { transform: rotate(-1.6deg); } to { transform: rotate(1.8deg); } }
@keyframes ri-cd-glow { 0% { opacity: .82; transform: translate(0, 0); } 50% { opacity: 1; transform: translate(-1.2%, .8%); } 100% { opacity: .88; transform: translate(.8%, -.6%); } }
`;

type Unit = { value: string; label: string };
type Pass = "recess" | "figures";

/** A brass plaque, screwed to the wall, engraved with the unit's name. */
const Plaque = ({ children, small = false }: { children: React.ReactNode; small?: boolean }) => {
  const screw = (
    <span
      aria-hidden
      style={{
        width: small ? 3 : 3.5,
        height: small ? 3 : 3.5,
        borderRadius: "50%",
        flex: "none",
        background: "radial-gradient(circle at 35% 30%, #fff4d6 0%, #b0904f 55%, #6d5226 100%)",
        boxShadow: "0 .5px 0 rgba(255,248,226,.6)",
      }}
    />
  );
  return (
    <span
      className="inline-flex items-center"
      style={{
        gap: small ? 6 : 8,
        padding: small ? "4px 7px" : "5px 11px",
        borderRadius: 2,
        background: "linear-gradient(180deg, #f0e2bf 0%, #dcc28c 40%, #c6a76b 56%, #d9c08a 82%, #ead8ae 100%)",
        boxShadow: "inset 0 1px 0 rgba(255,251,238,.85), inset 0 -1px 0 rgba(112,84,40,.35), 0 0 0 .5px rgba(112,84,40,.45), 0 3px 5px -1px rgba(60,44,28,.32)",
      }}
    >
      {screw}
      <span
        className="ri-label"
        style={{
          fontFamily: LABEL_FONT,
          fontSize: small ? 7.5 : 9,
          fontWeight: 500,
          letterSpacing: small ? "0.2em" : "0.3em",
          marginRight: small ? "-0.2em" : "-0.3em",
          textTransform: "uppercase",
          lineHeight: 1.2,
          color: "#3b2b18",
          textShadow: "0 1px 0 rgba(255,246,222,.55)",
          whiteSpace: "nowrap",
        }}
      >
        {children}
      </span>
      {screw}
    </span>
  );
};

/** The carved recess of a niche: shadowed plaster, a gilt moulding and a stone sill. */
const Recess = ({ big }: { big: boolean }) => (
  <>
    {/* the gilt moulding round the arch */}
    <span
      aria-hidden
      className="absolute"
      style={{ inset: big ? -9 : -6, borderRadius: "999px 999px 3px 3px", border: "1px solid rgba(178,146,95,.6)", borderBottom: "none" }}
    />
    {big && <span aria-hidden className="absolute" style={{ inset: -14, borderRadius: "999px 999px 3px 3px", border: "1px solid rgba(178,146,95,.26)", borderBottom: "none" }} />}
    <span
      aria-hidden
      className="absolute inset-0"
      style={{
        borderRadius: "999px 999px 2px 2px",
        backgroundColor: WALL_DEEP,
        backgroundImage: `linear-gradient(180deg, rgba(70,54,38,.12) 0%, rgba(70,54,38,0) 38%, rgba(255,250,240,.18) 100%), url(${plaster})`,
        backgroundSize: "auto, 512px 512px",
        boxShadow: big
          ? "inset 0 26px 32px -16px rgba(70,54,38,.34), inset 14px 0 24px -16px rgba(70,54,38,.24), inset -10px 0 20px -14px rgba(255,250,240,.55), 0 0 0 1px rgba(255,250,240,.6)"
          : "inset 0 16px 20px -11px rgba(70,54,38,.32), inset 9px 0 15px -10px rgba(70,54,38,.22), inset -7px 0 13px -10px rgba(255,250,240,.55), 0 0 0 1px rgba(255,250,240,.6)",
      }}
    />
    {/* the sill */}
    <span
      aria-hidden
      className="absolute"
      style={{
        left: big ? -16 : -5,
        right: big ? -16 : -5,
        bottom: big ? -12 : -9,
        height: big ? 13 : 10,
        borderRadius: 2,
        background: "linear-gradient(180deg, #fbf7ef 0%, #f1eadf 42%, #d6c9b4 100%)",
        boxShadow: "0 12px 16px -8px rgba(70,54,38,.42), 0 -1px 0 rgba(70,54,38,.12)",
      }}
    />
  </>
);

/** A silk cord caught at the keystone and swagged to two hooks, a tassel at each. */
const Festoon = ({ animate, reduced }: { animate: boolean; reduced: boolean }) => (
  <div aria-hidden className="pointer-events-none absolute" style={{ left: "-12.5%", width: "125%", top: "-10%", aspectRatio: "300 / 150" }}>
    <svg
      viewBox="0 0 300 150"
      width="100%"
      height="100%"
      style={{ position: "absolute", inset: 0, overflow: "visible", animation: animate ? "ri-cd-hang 1s cubic-bezier(.2,.8,.2,1) .35s both" : undefined }}
    >
      <Cord d="M150 16 Q 94 118 21 62" width={4} />
      <Cord d="M150 16 Q 206 118 279 62" width={4} />
      {/* the keystone rosette */}
      <circle cx="150" cy="15" r="7.5" fill="url(#ri-cd-rosette)" />
      <circle cx="150" cy="15" r="3.2" fill="#8a6a34" opacity=".55" />
      {/* the hooks */}
      <circle cx="21" cy="61" r="3" fill="url(#ri-cd-rosette)" />
      <circle cx="279" cy="61" r="3" fill="url(#ri-cd-rosette)" />
      <defs>
        <radialGradient id="ri-cd-rosette" cx=".38" cy=".32" r=".75">
          <stop offset="0" stopColor="#fbf0d2" />
          <stop offset=".5" stopColor="#c9a86a" />
          <stop offset="1" stopColor="#6f5426" />
        </radialGradient>
      </defs>
    </svg>
    {[21, 279].map((x, i) => (
      <div key={x} className="absolute" style={{ left: `${(x / 300) * 100}%`, top: `${(61 / 150) * 100}%`, transform: "translateX(-50%)" }}>
        <div style={{ transformOrigin: "50% 0", animation: animate ? `ri-cd-swing 2.4s ease-out ${0.6 + i * 0.12}s both` : undefined }}>
          <div style={{ transformOrigin: "50% 0", animation: reduced ? undefined : `ri-cd-sway ${i ? 5.4 : 4.8}s ease-in-out ${i ? -2.2 : 0}s infinite alternate` }}>
            <Tassel height={68} style={{ display: "block", filter: "drop-shadow(2px 5px 4px rgba(60,44,28,.3))" }} />
          </div>
        </div>
      </div>
    ))}
  </div>
);

const figure: React.CSSProperties = { fontFamily: FONT_COUNTDOWN, fontWeight: 300, lineHeight: 1, fontVariantNumeric: "lining-nums tabular-nums" };

const Arcade = ({ pass, units, inView, reduced }: { pass: Pass; units: Unit[]; inView: boolean; reduced: boolean }) => {
  const figures = pass === "figures";
  const animate = inView && !reduced;
  const enter = (i: number): React.CSSProperties => (reduced ? {} : inView ? { animation: `ri-cd-rise 1s cubic-bezier(.2,.8,.2,1) ${i * 0.12}s both` } : { opacity: 0 });
  const [days, ...rest] = units;
  return (
    <div className="flex flex-col items-center" style={figures ? { position: "absolute", inset: 0 } : { position: "relative" }}>
      <div className="relative" style={{ width: BIG_W, aspectRatio: BIG_RATIO, ...enter(0) }}>
        {figures ? (
          <>
            <Festoon animate={animate} reduced={reduced} />
            <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ paddingTop: "30%" }}>
              <div
                style={{
                  ...figure,
                  fontSize: days.value.length > 3 ? "clamp(62px, 18vw, 80px)" : "clamp(84px, 25vw, 108px)",
                  color: "transparent",
                  backgroundImage: FIGURE_FOIL,
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  filter: "drop-shadow(0 1px 0 rgba(255,252,244,.75))",
                  padding: "0 .04em",
                }}
              >
                {days.value}
              </div>
              <div style={{ marginTop: 16 }}>
                <Plaque>{days.label}</Plaque>
              </div>
            </div>
          </>
        ) : (
          <Recess big />
        )}
      </div>
      <div className="flex justify-center" style={{ gap: ROW_GAP, marginTop: ROW_TOP }}>
        {rest.map((u, i) => (
          <div key={u.label} className="relative" style={{ width: SMALL_W, aspectRatio: SMALL_RATIO, ...enter(i + 1) }}>
            {figures ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ paddingTop: "26%" }}>
                <div style={{ ...figure, fontSize: "clamp(36px, 10.6vw, 44px)", color: COCOA, textShadow: "0 1px 0 rgba(255,252,244,.7)" }}>
                  <RollingNumber value={u.value} />
                </div>
                <div style={{ marginTop: 11 }}>
                  <Plaque small>{u.label}</Plaque>
                </div>
              </div>
            ) : (
              <Recess big={false} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const RideauxCountdown = ({ units, reduced }: { units: Unit[]; reduced: boolean }) => {
  const { ref, inView } = useInView<HTMLDivElement>({ threshold: 0.2 });
  return (
    <div ref={ref} dir="ltr" className="relative mx-auto" style={{ width: "fit-content", paddingTop: 34, paddingBottom: 14 }}>
      <style>{KEYFRAMES}</style>
      {/* the room's shade round the arcade, so the window's light reads where it falls */}
      <span
        aria-hidden
        className="pointer-events-none absolute"
        style={{ inset: "-12% -40%", background: "radial-gradient(closest-side, rgba(112,90,64,.11), rgba(112,90,64,.06) 60%, rgba(112,90,64,0))" }}
      />
      <div className="relative">
        <Arcade pass="recess" units={units} inView={inView} reduced={reduced} />
        {/* the window's light across the arcade, drifting as clouds pass */}
        <div
          aria-hidden
          className="pointer-events-none absolute"
          style={{
            top: "-14%",
            height: "128%",
            aspectRatio: "2 / 3",
            left: "50%",
            transform: "translateX(-54%)",
            WebkitMaskImage: "radial-gradient(closest-side, #000 62%, transparent)",
            maskImage: "radial-gradient(closest-side, #000 62%, transparent)",
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `url(${daylight})`,
              backgroundSize: "100% 100%",
              opacity: 0.42,
              animation: reduced ? undefined : "ri-cd-glow 16s ease-in-out infinite alternate",
            }}
          />
        </div>
        <Arcade pass="figures" units={units} inView={inView} reduced={reduced} />
      </div>
    </div>
  );
};
