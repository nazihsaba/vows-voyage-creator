import { Button } from "@/components/ui/button";
import { Calendar, Image, Gift, Link as LinkIcon, Instagram, Users, Languages, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";
import aureaLogo from "@/assets/aureaLogoFullColored.png";
import InvitationPreviewSection from "@/components/InvitationPreviewSection";
import HomeHero from "@/components/home/HomeHero";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import heroInvitation from "@/assets/hero-invitation-realistic.jpg";
import { Icon } from "@iconify/react";

const WHATSAPP_URL = "https://wa.me/96179077970";

const NAV = [
  { id: "templates", label: "Templates" },
  { id: "features", label: "Features" },
  { id: "how-it-works", label: "How It Works" },
];

const KICKER = "text-xs sm:text-sm uppercase tracking-[0.3em] text-section-label font-medium mb-3";
const HEADING =
  "text-3xl sm:text-4xl md:text-[2.75rem] md:leading-[1.15] font-serif font-semibold text-foreground mb-4 [text-wrap:balance]";

const FEATURES = [
  {
    icon: Calendar,
    title: "Live Countdown",
    desc: "A live countdown to your special day, building excitement for your guests",
  },
  {
    icon: Image,
    title: "Photos & Video",
    desc: "Showcase your moments with photos and immersive video backgrounds for a stunning experience",
  },
  {
    icon: Gift,
    title: "Gift Registry",
    desc: "Share your gift registry or preferred gift cards in a simple and elegant way",
  },
  {
    icon: Users,
    title: "RSVP & Seating",
    desc: "Track responses, organize guests, and manage tables with ease",
  },
  {
    icon: LinkIcon,
    title: "Personal Invitation Links",
    desc: "Create unique links for each guest or group and share instantly",
  },
  {
    icon: Languages,
    title: "Multi-Language",
    desc: "Seamlessly switch between English and Arabic to welcome every guest in their preferred language",
  },
];

const PATHS = [
  {
    title: "Do It Yourself",
    note: "Perfect for a quick, hands-on experience",
    steps: ["Create your account", "Choose your template", "Customize your invitation", "Pay and share instantly"],
    perks: ["Instant access", "Full control", "Faster setup", "Easy to use"],
  },
  {
    title: "Let Us Handle It",
    note: "Perfect for a more personalized, done-for-you experience",
    steps: ["Contact us", "Share your event details", "We prepare everything for you", "Pay and share with your guests"],
    perks: ["Personalized support", "We handle the setup", "Less effort for you"],
  },
];

const scrollToSection = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

const Index = () => {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setIsAuthenticated(!!session);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(!!session);
    });
    return () => subscription.unsubscribe();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-soft">
      <header className="bg-card/80 backdrop-blur-sm shadow-soft sticky top-0 z-50">
        <div className="relative max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src={aureaLogo} alt="Auréa Invites" className="h-14" />
          </div>
          <nav aria-label="Page sections" className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-9 md:flex">
            {NAV.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="text-sm font-medium text-foreground/70 transition-colors hover:text-bronze"
              >
                {item.label}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Button variant="brand" onClick={() => navigate("/dashboard/my-events")}>My Events</Button>
            ) : (
              <Button variant="brand" onClick={() => navigate("/auth")}>Sign In</Button>
            )}
          </div>
        </div>
      </header>

      <HomeHero onCreate={() => navigate("/dashboard")} onBrowse={() => scrollToSection("templates")} />

      <InvitationPreviewSection />

      <section id="features" className="scroll-mt-20 py-16 md:py-24 px-4 bg-card/50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10 md:mb-16">
            <p className={KICKER}>Features</p>
            <h2 className={HEADING}>Everything You Need</h2>
            <p className="text-section-description text-base sm:text-lg max-w-xl mx-auto">
              Powerful tools to make your invitation truly unforgettable.
            </p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="group text-center p-4 sm:p-8 rounded-2xl border border-border/70 bg-card hover:shadow-elegant hover:-translate-y-1 transition-all duration-500"
              >
                <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3 sm:mb-5 group-hover:bg-primary/20 transition-colors duration-300">
                  <feature.icon className="w-5 h-5 sm:w-7 sm:h-7 text-bronze" />
                </div>
                <h3 className="text-sm sm:text-lg font-semibold leading-snug mb-1.5 sm:mb-2">{feature.title}</h3>
                <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-20 py-16 md:py-24 px-4 bg-card">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10 md:mb-16">
            <p className={KICKER}>How It Works</p>
            <h2 className={HEADING}>Choose the experience that fits you best</h2>
            <p className="text-section-description text-base sm:text-lg max-w-2xl mx-auto">
              Create your invitation yourself, or let Auréa handle everything for you.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-5 md:gap-8 items-stretch">
            {PATHS.map((path) => (
              <div key={path.title} className="rounded-2xl border border-border bg-card p-6 sm:p-8 md:p-10 flex flex-col shadow-soft">
                <div className="text-center mb-7">
                  <h3 className="text-2xl font-serif font-semibold text-bronze mb-2">{path.title}</h3>
                  <p className="text-muted-foreground text-sm">{path.note}</p>
                </div>
                <ol className="relative mb-8 space-y-4">
                  {/* the line that joins the steps */}
                  <span aria-hidden className="absolute left-5 top-5 bottom-5 w-px bg-primary/40" />
                  {path.steps.map((step, i) => (
                    <li key={step} className="relative flex items-center gap-5">
                      <span className="w-10 h-10 rounded-full bg-[#f8f0e3] flex items-center justify-center shrink-0 text-sm font-semibold text-bronze">
                        {i + 1}
                      </span>
                      <span className="text-foreground text-base">{step}</span>
                    </li>
                  ))}
                </ol>
                <div className="flex flex-wrap gap-x-5 gap-y-2 mt-auto border-t border-border/70 pt-5">
                  {path.perks.map((perk) => (
                    <div key={perk} className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-bronze" />
                      <span className="text-[13px] text-muted-foreground">{perk}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Closing call: the sealed envelope beside the last invitation to start */}
      <section className="relative overflow-hidden bg-[#170d07] text-white">
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-[250px] md:inset-y-0 md:right-auto md:h-auto md:w-[58%]">
          <img
            src={heroInvitation}
            alt=""
            loading="lazy"
            width={1920}
            height={1088}
            className="h-full w-full object-cover object-[40%_100%] md:object-[30%_80%]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#170d07] via-[#170d07]/25 to-transparent md:bg-gradient-to-r md:from-transparent md:via-[#170d07]/35 md:to-[#170d07]" />
        </div>
        <div className="relative max-w-7xl mx-auto px-5 pt-16 pb-[270px] md:px-4 md:py-28">
          <div className="mx-auto max-w-xl text-center md:ml-auto md:mr-0 md:max-w-[30rem] md:text-left lg:max-w-[34rem]">
            <p className="text-xs sm:text-sm uppercase tracking-[0.3em] font-medium mb-4 text-[#e3c591]">The First Impression</p>
            <h2 className="text-3xl sm:text-4xl md:text-[2.6rem] md:leading-[1.15] font-serif font-semibold mb-5 [text-wrap:balance]">
              Your invitation is the first impression of your event
            </h2>
            <p className="text-base sm:text-lg text-white/70 mb-9">Make it elegant, organized, and easy to share.</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center md:justify-start items-center">
              <Button size="lg" onClick={() => navigate("/dashboard")} className="h-[52px] text-base px-8 w-full sm:w-auto">
                Create My Invitation
              </Button>
              <button
                type="button"
                onClick={() => window.open(WHATSAPP_URL, "_blank")}
                className="inline-flex h-[52px] w-full items-center justify-center rounded-md border border-white/30 px-8 text-base font-medium text-white/90 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:w-auto"
              >
                Let Auréa Handle It
              </button>
            </div>
          </div>
        </div>
      </section>

      <footer className="py-10 px-4 bg-muted/30">
        <div className="max-w-4xl mx-auto flex flex-col items-center gap-4">
          <img src={aureaLogo} alt="Auréa Invites" className="h-12" />
          <div className="flex items-center gap-6">
            <a
              href="https://www.instagram.com/aureainvites?igsh=MXJjYmJrejF3ejI3eQ=="
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-bronze transition-colors"
              aria-label="Instagram"
            >
              <Instagram size={22} />
            </a>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-bronze transition-colors"
              aria-label="WhatsApp"
            >
              <Icon icon="basil:whatsapp-outline" className="w-6 h-6" />
            </a>
          </div>
          <p className="text-xs text-muted-foreground/70 mt-1">
            © {new Date().getFullYear()} Auréa Invites. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
