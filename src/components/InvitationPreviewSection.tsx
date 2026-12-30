import { useState, lazy, Suspense, useRef } from "react";
import Autoplay from "embla-carousel-autoplay";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext } from "@/components/ui/carousel";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { X, Eye } from "lucide-react";
import bibleVerseTabs from "@/assets/template-bible-verse.jpg";
import veriteTemplate from "@/assets/verite-preview-10.jpg";
import eclatTemplate from "@/assets/aura-preview-10.jpg";
import graceTemplate from "@/assets/preview-wedding-10.jpg";
import auraTemplate from "@/assets/doree1.jpeg";
import lumiereTemplate from "@/assets/lumiere-4.jpg";
import etoileTemplate from "@/assets/etoile-6.jpg";
import eprisTemplate from "@/assets/epris-preview.jpg";
import tresorTemplate from "@/assets/tresor-cover.jpeg";
import reverieTemplate from "@/assets/reverie/card.jpg";
// Date-free captures of each template's own opening (see the home page rule in AGENTS.md).
import envelopeTemplate from "@/assets/home/card-envelope.webp";
import porcelaineTemplate from "@/assets/home/card-porcelaine.webp";
import rideauxTemplate from "@/assets/home/card-rideaux.webp";

// Lazy load preview components
const GracePreview = lazy(() => import("@/components/templates/GracePreview"));
const VeritePreview = lazy(() => import("@/components/templates/VeritePreview"));
const EclatPreview = lazy(() => import("@/components/templates/EclatPreview"));
const AuraPreview = lazy(() => import("@/components/templates/AuraPreview").then((m) => ({ default: m.AuraPreview })));
const LumierePreview = lazy(() => import("@/components/templates/LumierePreview"));
const EtoilePreview = lazy(() => import("@/components/templates/EtoilePreview"));
const EprisPreview = lazy(() => import("@/components/templates/EprisPreview"));
const TresorPreview = lazy(() => import("@/components/templates/TresorPreview"));
const ReveriePreview = lazy(() => import("@/components/templates/ReveriePreview"));
const EnvelopePreview = lazy(() => import("@/components/templates/EnvelopePreview"));
const PorcelainePreview = lazy(() => import("@/components/templates/PorcelainePreview"));
const RideauxPreview = lazy(() => import("@/components/templates/RideauxPreview"));

type TemplateKey =
  | "grace"
  | "verite"
  | "eclat"
  | "aura"
  | "lumiere"
  | "etoile"
  | "epris"
  | "tresor"
  | "reverie"
  | "envelope"
  | "porcelaine"
  | "rideaux";

const previewCards: { image: string; label: string; tagline: string; featured: boolean; templateKey: TemplateKey }[] = [
  {
    image: reverieTemplate,
    label: "Rêverie",
    tagline: "Wax-sealed envelope & romantic lace",
    featured: false,
    templateKey: "reverie",
  },
  {
    image: rideauxTemplate,
    label: "Rideaux",
    tagline: "Silk curtains that draw open",
    featured: false,
    templateKey: "rideaux",
  },
  {
    image: lumiereTemplate,
    label: "Lumière",
    tagline: "Cinematic video & torn-edge cards",
    featured: false,
    templateKey: "lumiere",
  },
  {
    image: porcelaineTemplate,
    label: "Porcelaine",
    tagline: "Silk bow & embossed gatefold",
    featured: false,
    templateKey: "porcelaine",
  },
  {
    image: tresorTemplate,
    label: "Trésor",
    tagline: "Cinematic swipe storytelling",
    featured: false,
    templateKey: "tresor",
  },
  {
    image: envelopeTemplate,
    label: "Envelope Ivory",
    tagline: "Opening envelope & wine florals",
    featured: false,
    templateKey: "envelope",
  },
  {
    image: etoileTemplate,
    label: "Étoile",
    tagline: "PHOTO CAROUSEL & ANIMATED CARDS",
    featured: false,
    templateKey: "etoile",
  },
  {
    image: veriteTemplate,
    label: "Vérité",
    tagline: "Contemporary gallery showcase",
    featured: false,
    templateKey: "verite",
  },
  {
    image: eclatTemplate,
    label: "Éclat",
    tagline: "Elegant scrollable design",
    featured: false,
    templateKey: "eclat",
  },
  {
    image: auraTemplate,
    label: "Dorée",
    tagline: "Quote highlight & botanical elegance",
    featured: true,
    templateKey: "aura",
  },
  {
    image: graceTemplate,
    label: "Grâce",
    tagline: "Immersive video background",
    featured: false,
    templateKey: "grace",
  },
];

const templateComponents: Record<TemplateKey, React.LazyExoticComponent<React.ComponentType>> = {
  grace: GracePreview,
  verite: VeritePreview,
  eclat: EclatPreview,
  aura: AuraPreview,
  lumiere: LumierePreview,
  etoile: EtoilePreview,
  epris: EprisPreview,
  tresor: TresorPreview,
  reverie: ReveriePreview,
  envelope: EnvelopePreview,
  porcelaine: PorcelainePreview,
  rideaux: RideauxPreview,
};

const PreviewLoadingFallback = () => (
  <div className="flex items-center justify-center h-[60vh]">
    <div className="text-center space-y-4">
      <div className="w-10 h-10 border-3 border-primary/30 border-t-primary rounded-full animate-spin mx-auto" />
      <p className="text-muted-foreground text-sm">Loading preview…</p>
    </div>
  </div>
);

const TemplateCard = ({
  card,
  onPreview,
}: {
  card: (typeof previewCards)[0];
  onPreview: (key: TemplateKey) => void;
}) => (
  <div
    className="group relative rounded-2xl overflow-hidden shadow-md hover:shadow-lg transition-all duration-500 aspect-[3/4] cursor-pointer"
    onClick={() => onPreview(card.templateKey)}
  >
    <img
      src={card.image}
      alt={card.label}
      loading="lazy"
      className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
    />
    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />

    {/* Eye icon badge */}
    <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
      <div className="w-9 h-9 rounded-full bg-white/20 backdrop-blur-sm border border-white/20 flex items-center justify-center">
        <Eye className="w-4 h-4 text-white" />
      </div>
    </div>

    {/* Name and tagline */}
    <div className="absolute bottom-0 left-0 right-0 p-5 text-white">
      <p className="font-serif text-2xl font-medium leading-tight">{card.label}</p>
      <p className="mt-1.5 text-[11px] font-light tracking-[0.16em] uppercase opacity-80">{card.tagline}</p>
    </div>
  </div>
);

const InvitationPreviewSection = () => {
  const navigate = useNavigate();
  const [activePreview, setActivePreview] = useState<TemplateKey | null>(null);
  const autoplayMobile = useRef(Autoplay({ delay: 3000, stopOnInteraction: false, stopOnMouseEnter: true }));
  const autoplayDesktop = useRef(Autoplay({ delay: 3500, stopOnInteraction: false, stopOnMouseEnter: true }));

  const ActiveComponent = activePreview ? templateComponents[activePreview] : null;
  const activeLabel = activePreview ? previewCards.find((c) => c.templateKey === activePreview)?.label : "";

  return (
    <section id="templates" className="scroll-mt-20 py-16 md:py-24 px-4 bg-card">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10 md:mb-14 max-w-2xl mx-auto">
          <p className="text-xs sm:text-sm uppercase tracking-[0.3em] text-section-label font-medium mb-3">Our Templates</p>
          <h2 className="text-3xl sm:text-4xl md:text-[2.75rem] md:leading-[1.15] font-serif font-semibold text-foreground mb-4 [text-wrap:balance]">
            More Than an Invitation&nbsp;— A&nbsp;Complete Wedding Experience
          </h2>
          <p className="text-section-description text-base sm:text-lg max-w-xl mx-auto">
            Beautifully designed templates, personalized for every guest, and ready to share instantly.
          </p>
        </div>

        {/* Mobile carousel */}
        <div className="lg:hidden">
          <Carousel opts={{ align: "start", loop: true }} plugins={[autoplayMobile.current]} className="w-full">
            <CarouselContent className="-ml-4">
              {previewCards.map((card) => (
                <CarouselItem key={card.label} className="pl-4 basis-[85%] sm:basis-1/2">
                  <TemplateCard card={card} onPreview={setActivePreview} />
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="-left-2" />
            <CarouselNext className="-right-2" />
          </Carousel>
        </div>

        {/* Desktop carousel */}
        <div className="hidden lg:block">
          <Carousel opts={{ align: "start", loop: true }} plugins={[autoplayDesktop.current]} className="w-full">
            <CarouselContent className="-ml-6">
              {previewCards.map((card) => (
                <CarouselItem key={card.label} className="pl-6 basis-1/4">
                  <TemplateCard card={card} onPreview={setActivePreview} />
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="-left-4" />
            <CarouselNext className="-right-4" />
          </Carousel>
        </div>
        <p className="mt-8 text-center text-sm text-muted-foreground">Tap any template to preview it live.</p>
      </div>

      {/* Fullscreen Preview Dialog */}
      <Dialog open={!!activePreview} onOpenChange={(open) => !open && setActivePreview(null)}>
        <DialogContent className="p-0 gap-0 border-0 overflow-hidden w-full h-[100dvh] max-w-none max-h-none top-0 left-0 translate-x-0 translate-y-0 sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:w-[95vw] sm:h-[95vh] sm:rounded-lg [&>button]:hidden">
          <div className="absolute top-3 right-3 z-50">
            <button
              onClick={() => setActivePreview(null)}
              className="h-8 w-8 inline-flex items-center justify-center rounded-full shadow-md bg-black/50 hover:bg-black/60 text-white transition-colors"
              aria-label="Close preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="overflow-y-auto h-full w-full">
            <div className="theme-light h-full bg-background"><Suspense fallback={<PreviewLoadingFallback />}>{ActiveComponent && <ActiveComponent />}</Suspense></div>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default InvitationPreviewSection;
