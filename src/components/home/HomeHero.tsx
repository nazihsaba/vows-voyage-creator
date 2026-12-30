import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import lumiereReel from "@/assets/home/hero-lumiere.webp";
import lumiereFilm from "@/assets/home/hero-lumiere-film.mp4";
import lumiereFilmStill from "@/assets/home/hero-lumiere-film.webp";
import reverieReel from "@/assets/home/hero-reverie.webp";
import rideauxReel from "@/assets/home/hero-rideaux.webp";

/**
 * Home page hero: the headline and the two actions on a deep espresso ground, beside three
 * phones that scroll through real templates: Lumière in the middle, Rêverie on the left and
 * Rideaux on the right. Each phone holds one tall capture of its template, top to bottom,
 * which glides from the first screen to the last and then starts again. Lumière's capture is
 * see-through where the template shows its film, so the film plays behind it as it does in
 * the template. The captures have their dates removed, so they never look out of date.
 */

const GOLD = "#e3c591";
const PROMISES = ["No coding needed", "Mobile-friendly", "Share your invitation instantly"];

type Capture = { src: string; width: number; height: number };
const LUMIERE: Capture = { src: lumiereReel, width: 540, height: 9101 };
const REVERIE: Capture = { src: reverieReel, width: 440, height: 8406 };
const RIDEAUX: Capture = { src: rideauxReel, width: 440, height: 9601 };

/** A phone screen's height over its width; follows the phone's proportions in the styles below. */
const SCREEN_RATIO = (844 / 390 - 0.06) / 0.94;
/** How long one screenful takes to pass, the same in every phone. */
const SECONDS_PER_SCREEN = 3.8;
/** The share of each loop spent moving; the rest holds on the first and last screens (see hh-reel). */
const GLIDE_SHARE = 0.84;
const loopSeconds = ({ width, height }: Capture) =>
  Math.round(((height / width / SCREEN_RATIO - 1) * SECONDS_PER_SCREEN) / GLIDE_SHARE);

const HERO_CSS = `
.hh-stage { --u: 176px; position: relative; width: calc(var(--u) * 2.08); max-width: 100%; height: calc(var(--u) * 1.8); margin: 0 auto; }
@media (min-width: 480px) { .hh-stage { --u: 204px; } }
@media (min-width: 640px) { .hh-stage { --u: 236px; } }
@media (min-width: 1024px) { .hh-stage { --u: clamp(200px, calc((100svh - 216px) / 2.26), 246px); height: calc(var(--u) * 2.26); margin: 0 0 0 auto; } }
@media (min-width: 1280px) { .hh-stage { --u: clamp(210px, calc((100svh - 216px) / 2.26), 284px); } }
.hh-slot { --bezel: calc(var(--pw) * .03); --ph: calc(var(--pw) * 844 / 390); --sh: calc(var(--ph) - var(--bezel) * 2);
  position: absolute; width: var(--pw); animation: hh-rise 1.1s cubic-bezier(.2,.7,.2,1) both; }
.hh-slot--c { --pw: var(--u); left: 50%; top: 0; margin-left: calc(var(--u) / -2); z-index: 3; animation-delay: .2s; }
.hh-slot--l { --pw: calc(var(--u) * .82); left: 0; top: calc(var(--u) * .3); rotate: -5deg; z-index: 1; animation-delay: .4s; }
.hh-slot--r { --pw: calc(var(--u) * .82); right: 0; top: calc(var(--u) * .3); rotate: 5deg; z-index: 2; animation-delay: .5s; }
.hh-phone { height: var(--ph); padding: var(--bezel); border-radius: calc(var(--pw) * .155);
  background: linear-gradient(150deg, #5a4a3c 0%, #1a130e 36%, #100b08 64%, #43352a 100%);
  box-shadow: 0 0 0 1px rgba(255,232,196,.2), 0 calc(var(--pw) * .18) calc(var(--pw) * .3) calc(var(--pw) * -.12) rgba(0,0,0,.8), 0 2px 8px rgba(0,0,0,.45);
  animation: hh-float 7s ease-in-out infinite; }
.hh-slot--l .hh-phone { animation-delay: -2.3s; }
.hh-slot--r .hh-phone { animation-delay: -4.6s; }
.hh-screen { position: relative; height: 100%; overflow: hidden; border-radius: calc(var(--pw) * .128); background: #0d0907; }
.hh-film { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
.hh-film--live { opacity: 0; transition: opacity .9s ease; }
.hh-film--live.is-on { opacity: 1; }
.hh-veil { position: absolute; inset: 0; background: rgba(0,0,0,.3); }
.hh-reel { position: absolute; top: 0; left: 0; width: 100%; height: auto; display: block; will-change: transform;
  animation: hh-reel 30s linear infinite both; }
.hh-island { position: absolute; z-index: 2; top: 1.9%; left: 50%; width: 28%; height: 3%; margin-left: -14%; border-radius: 999px; background: #0a0706; }
.hh-back::after { content: ""; position: absolute; inset: 0; background: rgba(22,13,8,.16); }
.hh-stage[data-idle] .hh-reel, .hh-stage[data-idle] .hh-phone { animation-play-state: paused; }
.hh-in { animation: hh-rise .9s cubic-bezier(.2,.7,.2,1) both; }
@keyframes hh-rise { from { opacity: 0; translate: 0 26px; } to { opacity: 1; translate: 0 0; } }
@keyframes hh-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-7px); } }
/* Hold on the first screen, glide to the last, hold, then fade out and back in at the top. */
@keyframes hh-reel {
  0%, 8% { transform: translateY(0); opacity: 1; animation-timing-function: cubic-bezier(.3,0,.7,1); }
  92%, 95% { transform: translateY(calc(var(--sh) - 100%)); opacity: 1; }
  97.4% { transform: translateY(calc(var(--sh) - 100%)); opacity: 0; }
  97.5% { transform: translateY(0); opacity: 0; }
  100% { transform: translateY(0); opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .hh-slot, .hh-phone, .hh-in, .hh-reel { animation: none; }
}
`;

/** A phone. `tone` is the screen's own colour, seen while its capture loads and between loops. */
const Phone = ({
  slot,
  back = false,
  tone,
  children,
}: {
  slot: "c" | "l" | "r";
  back?: boolean;
  tone: string;
  children: React.ReactNode;
}) => (
  <div className={`hh-slot hh-slot--${slot}`}>
    <div className="hh-phone">
      <div className={`hh-screen${back ? " hh-back" : ""}`} style={{ background: tone }}>
        {children}
        <span className="hh-island" />
      </div>
    </div>
  </div>
);

/** A template scrolling inside its phone. `delay` staggers the phones so they do not move as one. */
const Reel = ({ capture, delay = 0 }: { capture: Capture; delay?: number }) => (
  <img
    className="hh-reel"
    src={capture.src}
    alt=""
    width={capture.width}
    height={capture.height}
    decoding="async"
    style={{ animationDuration: `${loopSeconds(capture)}s`, animationDelay: `${delay}s` }}
  />
);

const HomeHero = ({ onCreate, onBrowse }: { onCreate: () => void; onBrowse: () => void }) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const filmRef = useRef<HTMLVideoElement>(null);
  const [filmOn, setFilmOn] = useState(false);

  // The phones move only while they are on screen, and Lumière's film is fetched after the page
  // itself has loaded. If the film cannot play (reduced motion, a power-saving mode), its still stays.
  useEffect(() => {
    const stage = stageRef.current;
    const film = filmRef.current;
    if (!stage || !film) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let visible = true;
    let loaded = document.readyState === "complete";
    const sync = () => {
      stage.toggleAttribute("data-idle", !visible);
      if (still) return;
      if (visible && loaded) {
        film.muted = true;
        film.play().catch(() => undefined);
      } else {
        film.pause();
      }
    };
    const onLoad = () => {
      loaded = true;
      sync();
    };
    if (!loaded) window.addEventListener("load", onLoad, { once: true });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(stage);
    sync();
    return () => {
      observer.disconnect();
      window.removeEventListener("load", onLoad);
    };
  }, []);

  return (
    <section
      className="relative overflow-hidden text-white"
      style={{ background: "radial-gradient(120% 100% at 80% 35%, #3b2a1e 0%, #24170f 45%, #170d07 100%)" }}
    >
      <style>{HERO_CSS}</style>
      {/* warm light behind the phones: below the text on small screens, beside it on wide ones */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 lg:hidden"
        style={{ background: "radial-gradient(70% 34% at 50% 96%, rgba(222,176,112,.26), transparent 72%)" }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 hidden lg:block"
        style={{ background: "radial-gradient(30% 54% at 77% 52%, rgba(222,176,112,.27), transparent 72%)" }}
      />

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-5 pt-14 sm:pt-16 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)] lg:gap-8 lg:px-4 lg:py-14">
        <div className="mx-auto max-w-xl text-center lg:mx-0 lg:max-w-none lg:text-left">
          <p
            className="hh-in mb-5 inline-flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.26em] sm:text-xs sm:tracking-[0.32em]"
            style={{ color: GOLD }}
          >
            <span aria-hidden className="h-px w-5 sm:w-8" style={{ background: GOLD, opacity: 0.6 }} />
            Digital Wedding Invitations
            <span aria-hidden className="h-px w-5 sm:w-8 lg:hidden" style={{ background: GOLD, opacity: 0.6 }} />
          </p>
          <h1
            className="hh-in font-serif text-[clamp(1.5rem,7.4vw,2rem)] font-semibold leading-[1.16] tracking-[-0.01em] sm:text-[2.6rem] lg:text-[2.6rem] xl:text-[3.15rem]"
            style={{ animationDelay: ".08s" }}
          >
            <span className="block">The Modern Way to Invite</span>
            <span className="block font-medium italic" style={{ color: "#f0dcb6" }}>
              Your Wedding Guests
            </span>
          </h1>
          <p
            className="hh-in mx-auto mt-5 max-w-[34rem] text-[15px] leading-relaxed text-white/70 sm:text-lg lg:mx-0"
            style={{ animationDelay: ".16s" }}
          >
            Design your wedding invitation, manage guests, RSVP responses, tables, and share personalized links — all in
            one place.
          </p>
          <div
            className="hh-in mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start"
            style={{ animationDelay: ".24s" }}
          >
            <Button size="lg" onClick={onCreate} className="h-[52px] w-full px-8 text-base sm:w-auto">
              Create My Invitation
              <ArrowRight aria-hidden />
            </Button>
            <button
              type="button"
              onClick={onBrowse}
              className="inline-flex h-[52px] w-full items-center justify-center rounded-md border border-white/30 px-8 text-base font-medium text-white/90 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:w-auto"
            >
              Browse Templates
            </button>
          </div>
          <ul
            className="hh-in mt-7 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[13px] text-white/65 lg:justify-start"
            style={{ animationDelay: ".32s" }}
          >
            {PROMISES.map((promise) => (
              <li key={promise} className="flex items-center gap-2">
                <Check aria-hidden className="h-3.5 w-3.5" style={{ color: GOLD }} />
                {promise}
              </li>
            ))}
          </ul>
        </div>

        <div
          ref={stageRef}
          className="hh-stage"
          role="img"
          aria-label="Three phones scrolling through the Lumière, Rêverie and Rideaux wedding invitation templates"
        >
          <Phone slot="l" back tone="#f6f1e9">
            <Reel capture={REVERIE} delay={1.2} />
          </Phone>
          <Phone slot="r" back tone="#e8dfcd">
            <Reel capture={RIDEAUX} delay={2.2} />
          </Phone>
          <Phone slot="c" tone="#4a3835">
            <img className="hh-film" src={lumiereFilmStill} alt="" width={308} height={688} decoding="async" />
            <video
              ref={filmRef}
              className={`hh-film hh-film--live${filmOn ? " is-on" : ""}`}
              src={lumiereFilm}
              muted
              loop
              playsInline
              preload="none"
              disablePictureInPicture
              aria-hidden
              tabIndex={-1}
              onPlaying={() => setFilmOn(true)}
            />
            <span className="hh-veil" />
            <Reel capture={LUMIERE} />
          </Phone>
        </div>
      </div>
    </section>
  );
};

export default HomeHero;
