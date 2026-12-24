import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import reverieEnvelope from "@/assets/home/hero-reverie-envelope.webp";
import reverieCard from "@/assets/home/hero-reverie-card.webp";
import etoileScreen from "@/assets/home/hero-etoile.webp";
import veriteScreen from "@/assets/home/hero-verite.webp";

/**
 * Home page hero: the headline and the two actions on a deep espresso ground, beside three
 * phones showing real templates. The middle phone alternates between Rêverie's sealed
 * envelope and the card inside it. The screens are captures with their dates removed, so
 * they never look out of date.
 */

const GOLD = "#e3c591";
const PROMISES = ["No coding needed", "Mobile-friendly", "Share your invitation instantly"];

const HERO_CSS = `
.hh-stage { --u: 176px; position: relative; width: calc(var(--u) * 2.08); max-width: 100%; height: calc(var(--u) * 1.8); margin: 0 auto; }
@media (min-width: 480px) { .hh-stage { --u: 204px; } }
@media (min-width: 640px) { .hh-stage { --u: 236px; } }
@media (min-width: 1024px) { .hh-stage { --u: clamp(200px, calc((100svh - 216px) / 2.26), 246px); height: calc(var(--u) * 2.26); margin: 0 0 0 auto; } }
@media (min-width: 1280px) { .hh-stage { --u: clamp(210px, calc((100svh - 216px) / 2.26), 284px); } }
.hh-slot { position: absolute; width: var(--pw); animation: hh-rise 1.1s cubic-bezier(.2,.7,.2,1) both; }
.hh-slot--c { --pw: var(--u); left: 50%; top: 0; margin-left: calc(var(--u) / -2); z-index: 3; animation-delay: .2s; }
.hh-slot--l { --pw: calc(var(--u) * .82); left: 0; top: calc(var(--u) * .3); rotate: -5deg; z-index: 1; animation-delay: .4s; }
.hh-slot--r { --pw: calc(var(--u) * .82); right: 0; top: calc(var(--u) * .3); rotate: 5deg; z-index: 2; animation-delay: .5s; }
.hh-phone { aspect-ratio: 390 / 844; padding: calc(var(--pw) * .03); border-radius: calc(var(--pw) * .155);
  background: linear-gradient(150deg, #5a4a3c 0%, #1a130e 36%, #100b08 64%, #43352a 100%);
  box-shadow: 0 0 0 1px rgba(255,232,196,.2), 0 calc(var(--pw) * .18) calc(var(--pw) * .3) calc(var(--pw) * -.12) rgba(0,0,0,.8), 0 2px 8px rgba(0,0,0,.45);
  animation: hh-float 7s ease-in-out infinite; }
.hh-slot--l .hh-phone { animation-delay: -2.3s; }
.hh-slot--r .hh-phone { animation-delay: -4.6s; }
.hh-screen { position: relative; height: 100%; overflow: hidden; border-radius: calc(var(--pw) * .128); background: #0d0907; }
.hh-screen img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
.hh-island { position: absolute; z-index: 2; top: 1.9%; left: 50%; width: 28%; height: 3%; margin-left: -14%; border-radius: 999px; background: #0a0706; }
.hh-back::after { content: ""; position: absolute; inset: 0; background: rgba(22,13,8,.26); }
.hh-swap { animation: hh-swap 9s ease-in-out infinite; }
.hh-in { animation: hh-rise .9s cubic-bezier(.2,.7,.2,1) both; }
@keyframes hh-rise { from { opacity: 0; translate: 0 26px; } to { opacity: 1; translate: 0 0; } }
@keyframes hh-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-7px); } }
@keyframes hh-swap { 0%, 42% { opacity: 0; } 50%, 92% { opacity: 1; } 100% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .hh-slot, .hh-phone, .hh-in, .hh-swap { animation: none; }
  .hh-swap { opacity: 0; }
}
`;

const Phone = ({ slot, back = false, children }: { slot: "c" | "l" | "r"; back?: boolean; children: React.ReactNode }) => (
  <div className={`hh-slot hh-slot--${slot}`}>
    <div className="hh-phone">
      <div className={`hh-screen${back ? " hh-back" : ""}`}>
        {children}
        <span className="hh-island" />
      </div>
    </div>
  </div>
);

const HomeHero = ({ onCreate, onBrowse }: { onCreate: () => void; onBrowse: () => void }) => (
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

      <div className="hh-stage" role="img" aria-label="Three phones showing Auréa wedding invitation templates">
        <Phone slot="l" back>
          <img src={etoileScreen} alt="" width={600} height={1298} decoding="async" />
        </Phone>
        <Phone slot="r" back>
          <img src={veriteScreen} alt="" width={600} height={1298} decoding="async" />
        </Phone>
        <Phone slot="c">
          <img src={reverieEnvelope} alt="" width={600} height={1298} decoding="async" />
          <img src={reverieCard} alt="" width={600} height={1298} decoding="async" className="hh-swap" />
        </Phone>
      </div>
    </div>
  </section>
);

export default HomeHero;
