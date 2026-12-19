import { useEffect, useRef, useState } from "react";
import aureaIcon from "@/assets/aureaLogoIcon.png";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import {
  Heart,
  LogOut,
  Calendar,
  Video,
  Images,
  MapPin,
  Gift as GiftIcon,
  Clock,
  Sparkles,
  UserCog,
  Eye,
  X,
  Users,
  Music,
  Smartphone,
  Mail,
  CalendarDays,
  Gem,
  Palette,
  LayoutList,
  Link2,
  Image as ImageIcon,
} from "lucide-react";
import veriteTemplate from "@/assets/verite-preview-10.jpg";
import graceTemplate from "@/assets/preview-wedding-10.jpg";
import eclatTemplate from "@/assets/aura-preview-10.jpg";
import auraTemplate from "@/assets/doree1.jpeg";
import lumiereTemplate from "@/assets/lumiere-4.jpg";
import tresorCover from "@/assets/tresor-cover.jpeg";
import etoileTemplate from "@/assets/etoile-6.jpg";
import reverieCover from "@/assets/reverie/cover.jpg";

import { VeritePreview } from "@/components/templates/VeritePreview";
import { GracePreview } from "@/components/templates/GracePreview";
import { EclatPreview } from "@/components/templates/EclatPreview";
import { AuraPreview } from "@/components/templates/AuraPreview";
import LumierePreview from "@/components/templates/LumierePreview";
import EtoilePreview from "@/components/templates/EtoilePreview";
import TresorPreview from "@/components/templates/TresorPreview";
import ReveriePreview from "@/components/templates/ReveriePreview";
import EnvelopePreview from "@/components/templates/EnvelopePreview";
import PorcelainePreview from "@/components/templates/PorcelainePreview";
import RideauxPreview from "@/components/templates/RideauxPreview";
import envelopeCover from "@/assets/envelope/cover.webp";
import porcelaineCover from "@/assets/porcelaine/cover.webp";
import rideauxCover from "@/assets/rideaux/cover.webp";
import BookingCalendar from "@/components/BookingCalendar";
import PrintedCardsIllustration from "@/components/PrintedCardsIllustration";
import { PHYSICAL_CARDS_CALENDLY_URL } from "@/config/booking";
import EngagementInvite from "@/components/engagement/EngagementInvite";
import EngagementDesignThumb from "@/components/engagement/EngagementDesignThumb";
import { ENGAGEMENT_DESIGNS, ENGAGEMENT_FEES, getStarterDesign } from "@/lib/engagementDesign";
import { getPreviewDates } from "@/lib/previewDates";


const Dashboard = () => {
  const navigate = useNavigate();
  const [showPreview, setShowPreview] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab: "digital" | "physical" =
    searchParams.get("tab") === "physical" ? "physical" : "digital";

  const switchTab = (tab: "digital" | "physical") => {
    if (tab === activeTab) return;
    const next = new URLSearchParams(searchParams);
    if (tab === "digital") next.delete("tab");
    else next.set("tab", tab);
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const activeEvent: "weddings" | "engagements" =
    searchParams.get("event") === "engagements" ? "engagements" : "weddings";

  const switchEvent = (event: "weddings" | "engagements") => {
    if (event === activeEvent) return;
    const next = new URLSearchParams(searchParams);
    if (event === "weddings") next.delete("event");
    else next.set("event", event);
    setSearchParams(next);
  };

  const engagementPreviewDesign = ENGAGEMENT_DESIGNS.find((d) => d.id === showPreview);
  const previewDates = getPreviewDates();

  const cardTabs = [
    { id: "digital" as const, label: "Digital Cards", icon: Smartphone },
    { id: "physical" as const, label: "Physical Cards", icon: Mail },
  ];

  useEffect(() => {
    checkUser();
  }, []);

  const loggingOut = useRef(false);

  const checkUser = async () => {
    if (loggingOut.current) return;
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session && !loggingOut.current) {
      navigate("/auth");
      return;
    }
    setUserEmail(session?.user?.email ?? undefined);
  };

  const handleLogout = async () => {
    loggingOut.current = true;
    await supabase.auth.signOut();
    navigate("/");
  };

  const weddingTemplates = [
    {
      id: "lumiere-editorial",
      name: "Lumière",
      price: 100,
      description: "Cinematic video & torn-edge luxury editorial design",
      image: lumiereTemplate,
      features: [
        { icon: Video, text: "Video Background" },
        { icon: Images, text: "Photo Gallery" },
        { icon: GiftIcon, text: "Gift Registry" },
        { icon: Clock, text: "Countdown Timer" },
        { icon: Calendar, text: "RSVP" },
        { icon: Music, text: "Background Music" },
      ],
    },
    {
      id: "template6",
      name: "Grâce",
      price: 100,
      description: "Immersive full-screen video background experience",
      image: graceTemplate,
      features: [
        { icon: Video, text: "Video Background" },
        { icon: MapPin, text: "Event Locations" },
        { icon: GiftIcon, text: "Gift Registry" },
        { icon: Clock, text: "Countdown Timer" },
        { icon: Calendar, text: "RSVP" },
        { icon: Music, text: "Background Music" },
      ],
    },
    {
      id: "template2",
      name: "Vérité",
      price: 100,
      description: "Contemporary design with stunning gallery showcase",
      image: veriteTemplate,
      features: [
        { icon: Images, text: "Photo Gallery" },
        { icon: MapPin, text: "Event Locations" },
        { icon: GiftIcon, text: "Gift Registry" },
        { icon: Clock, text: "Countdown Timer" },
        { icon: Calendar, text: "RSVP" },
        { icon: Music, text: "Background Music" },
      ],
    },
    {
      id: "classic-romance",
      name: "Éclat",
      price: 100,
      description: "Elegant scrollable design with photo gallery and RSVP",
      image: eclatTemplate,
      features: [
        { icon: Images, text: "Photo Gallery" },
        { icon: MapPin, text: "Event Locations" },
        { icon: GiftIcon, text: "Gift Registry" },
        { icon: Clock, text: "Countdown Timer" },
        { icon: Calendar, text: "RSVP" },
        { icon: Music, text: "Background Music" },
      ],
    },
    {
      id: "bible-verse-tabs",
      name: "Dorée",
      price: 100,
      description: "Elegant tab design, family names & botanical decor",
      image: auraTemplate,
      features: [
        { icon: Sparkles, text: "Bible Verse" },
        { icon: Heart, text: "Family Names" },
        { icon: MapPin, text: "Event Locations" },
        { icon: Clock, text: "Countdown Timer" },
        { icon: Calendar, text: "RSVP" },
        { icon: Music, text: "Background Music" },
      ],
    },
    {
      id: "etoile-carousel",
      name: "Étoile",
      price: 100,
      description: "Fullscreen photo carousel with animated cards & cinematic reveals",
      image: etoileTemplate,
      features: [
        { icon: Images, text: "Photo Carousel" },
        { icon: Images, text: "Photo Gallery" },
        { icon: GiftIcon, text: "Gift Registry" },
        { icon: Clock, text: "Countdown Timer" },
        { icon: Calendar, text: "RSVP" },
        { icon: Music, text: "Background Music" },
      ],
    },
    {
      id: "tresor-swipe",
      name: "Trésor",
      price: 120,
      description: "Horizontal swipe storytelling with cinematic transitions",
      image: tresorCover,
      features: [
        { icon: Video, text: "Video Background" },
        { icon: Images, text: "Photo Gallery" },
        { icon: GiftIcon, text: "Gift Registry" },
        { icon: Clock, text: "Countdown Timer" },
        { icon: Calendar, text: "RSVP" },
        { icon: Music, text: "Background Music" },
      ],
    },
    {
      id: "dentelle-lace",
      name: "Rêverie",
      price: 110,
      description: "Romantic lace with a wax-sealed envelope opening and mocha accents",
      image: reverieCover,
      features: [
        { icon: Sparkles, text: "Wax Seal Opening" },
        { icon: Images, text: "Photo Gallery" },
        { icon: MapPin, text: "Event Locations" },
        { icon: Clock, text: "Day Timeline & Countdown" },
        { icon: GiftIcon, text: "Gift Registry" },
        { icon: Calendar, text: "RSVP" },
        { icon: Music, text: "Background Music" },
      ],
    },
    {
      id: "envelope-ivory",
      name: "Envelope Ivory",
      price: 110,
      description: "Ivory lace and wine florals: the envelope opens and your photo, cards and bouquet rise out of it",
      image: envelopeCover,
      features: [
        { icon: Sparkles, text: "Envelope Opening" },
        { icon: Mail, text: "Letter & Our Story" },
        { icon: Clock, text: "Countdown & Timeline" },
        { icon: MapPin, text: "Venue & Directions" },
        { icon: Images, text: "Our Moments" },
        { icon: GiftIcon, text: "Gifts & RSVP" },
        { icon: Music, text: "Background Music" },
      ],
    },
    {
      id: "porcelaine-blue",
      name: "Porcelaine",
      price: 100,
      description: "Celadon porcelain & champagne gold: untie the silk bow and the toile gatefold opens onto your invitation card",
      image: porcelaineCover,
      features: [
        { icon: Sparkles, text: "Gatefold & Bow Opening" },
        { icon: Heart, text: "Guest Name Tag" },
        { icon: Mail, text: "Letter & Our Story" },
        { icon: Clock, text: "Countdown & Programme" },
        { icon: MapPin, text: "Venue & Directions" },
        { icon: Images, text: "Our Moments" },
        { icon: GiftIcon, text: "Gifts & RSVP" },
        { icon: Music, text: "Background Music" },
      ],
    },
    {
      id: "rideaux-silk",
      name: "Rideaux",
      price: 100,
      description: "Ivory silk drapes in afternoon light: a tap draws the curtains aside onto gold tassels, revealing your invitation in an arched niche",
      image: rideauxCover,
      features: [
        { icon: Sparkles, text: "Silk Curtain Opening" },
        { icon: Heart, text: "Guest Name on the Drapes" },
        { icon: Mail, text: "Letter & Our Story" },
        { icon: Clock, text: "Countdown & Programme" },
        { icon: MapPin, text: "Venue & Directions" },
        { icon: Images, text: "Gallery Wall" },
        { icon: GiftIcon, text: "Gifts & RSVP" },
        { icon: Music, text: "Background Music" },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <header className="bg-card/80 backdrop-blur-lg border-b border-border/50 sticky top-0 z-50">
        <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src={aureaIcon}
                alt="Auréa Invites"
                loading="lazy"
                className="h-12 sm:h-12 object-contain cursor-pointer"
                onClick={() => navigate("/")}
              />
              <div>
                <h1 className="text-lg sm:text-xl md:text-2xl font-serif font-bold text-foreground">
                  <span
                    key={activeTab}
                    className="inline-block animate-in fade-in slide-in-from-bottom-1 duration-300"
                  >
                    {activeTab === "digital" ? "Choose Your Template" : "Physical Cards"}
                  </span>
                </h1>
                <p className="text-xs text-muted-foreground hidden sm:block">
                  <span
                    key={`sub-${activeTab}`}
                    className="inline-block animate-in fade-in duration-300"
                  >
                    {activeTab === "digital" ? "Create beautiful invitations" : "Printed invitations for your guests"}
                  </span>
                </p>
              </div>
            </div>
            <div
              role="tablist"
              aria-label="Card type"
              className="relative grid w-full sm:w-[22rem] grid-cols-2 items-center p-1 rounded-full bg-muted/60 border border-border/50 shadow-inner"
            >
              <span
                aria-hidden
                className={`absolute top-1 bottom-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-button shadow-sm transition-transform duration-300 ease-out will-change-transform ${
                  activeTab === "physical" ? "translate-x-full" : "translate-x-0"
                }`}
              />
              {cardTabs.map((tab) => {
                const TabIcon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => switchTab(tab.id)}
                    className={`relative z-10 flex items-center justify-center gap-2 whitespace-nowrap rounded-full px-3 sm:px-4 py-2 text-sm font-medium transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                      isActive
                        ? "text-primary"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <TabIcon
                      aria-hidden
                      className={`w-4 h-4 shrink-0 transition-transform duration-300 ${
                        isActive ? "scale-105" : "scale-100"
                      }`}
                    />
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
              <Button
                variant="brand"
                onClick={() => navigate("/dashboard/my-events")}
                className="flex-1 sm:flex-none rounded-full px-5 shadow-sm"
              >
                My Events
              </Button>
              <Button
                variant="outline"
                onClick={handleLogout}
                className="flex-1 sm:flex-none rounded-full border-border/60 hover:bg-muted/50"
              >
                <LogOut className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Logout</span>
                <span className="sm:hidden">Logout</span>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate("/dashboard/settings")}
                title="Settings"
                className="rounded-full hover:bg-muted/50"
              >
                <UserCog className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div
          key={activeTab}
          className="animate-in fade-in slide-in-from-bottom-3 duration-500 ease-out"
        >
        {activeTab === "physical" ? (
          <div className="space-y-10 sm:space-y-14">
            {/* Intro: what physical cards are, and what the call covers */}
            <section className="grid items-center gap-10 lg:gap-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
              <div className="order-2 lg:order-1 max-w-xl">
                <h2 className="font-serif text-[2.1rem] leading-[1.1] sm:text-5xl sm:leading-[1.08] font-bold text-foreground">
                  Printed cards, designed with you
                </h2>
                <p className="mt-5 text-base sm:text-[17px] leading-relaxed text-muted-foreground">
                  Book a short call with us. We'll go through paper, printing finishes, quantities and delivery dates,
                  and shape a card that matches your wedding.
                </p>

                <dl className="mt-8 grid grid-cols-2 gap-x-6 sm:gap-x-10 border-t border-bronze/20">
                  {[
                    { term: "When", detail: "Mon to Fri, 6 to 8 PM" },
                    { term: "How", detail: "Google Meet or WhatsApp call" },
                    { term: "Length", detail: "30 minutes" },
                    { term: "Notice", detail: "Book 3 days ahead" },
                  ].map(({ term, detail }) => (
                    <div key={term} className="border-b border-bronze/20 py-3.5">
                      <dt className="font-serif italic text-sm text-bronze">{term}</dt>
                      <dd className="mt-0.5 text-sm sm:text-[15px] text-foreground">{detail}</dd>
                    </div>
                  ))}
                </dl>

                <a
                  href="#book"
                  className="mt-8 inline-flex items-center rounded-full border border-bronze bg-button px-7 py-3 text-sm font-medium text-button-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze focus-visible:ring-offset-2"
                >
                  Choose a time
                </a>
              </div>

              {/* The memorable element: a small stack of printed cards */}
              <div aria-hidden className="order-1 lg:order-2 relative mx-auto w-[250px] h-[300px] sm:w-[320px] sm:h-[380px]">
                <PrintedCardsIllustration className="absolute inset-0 w-full h-full" />
              </div>
            </section>

            {/* Booking */}
            <section
              id="book"
              className="scroll-mt-28 rounded-[28px] bg-card border border-bronze/20 shadow-[0_30px_60px_-40px_rgba(90,60,20,0.35)] overflow-hidden"
            >
              <div className="px-5 sm:px-8 pt-6 sm:pt-8 pb-2 flex flex-wrap items-end justify-between gap-2 border-b border-bronze/15">
                <div className="pb-4">
                  <h3 className="font-serif text-2xl sm:text-[28px] font-bold text-foreground">Pick a time</h3>
                  <p className="text-sm text-muted-foreground mt-1">Highlighted days have free times. All times are Beirut time.</p>
                </div>
              </div>
              <div className="px-1 sm:px-2 pb-2">
                <BookingCalendar prefillEmail={userEmail} calendlyUrl={PHYSICAL_CARDS_CALENDLY_URL} />
              </div>
            </section>
          </div>
        ) : (
        <div className="space-y-10 sm:space-y-16">
          {/* Event type switch */}
          <div role="tablist" aria-label="Event type" className="flex flex-wrap gap-2 -mb-4 sm:-mb-8">
            {[
              { id: "weddings" as const, label: "Weddings", icon: Heart },
              { id: "engagements" as const, label: "Engagements", icon: Gem },
            ].map((ev) => {
              const EvIcon = ev.icon;
              const isActive = activeEvent === ev.id;
              return (
                <button
                  key={ev.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => switchEvent(ev.id)}
                  className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                    isActive
                      ? "bg-foreground text-background shadow-sm"
                      : "bg-card/80 text-foreground ring-1 ring-border hover:bg-card"
                  }`}
                >
                  <EvIcon className="w-4 h-4" aria-hidden />
                  {ev.label}
                  {ev.id === "engagements" && (
                    <span className={`rounded-full px-2 py-0.5 text-[10px] ${isActive ? "bg-background/20" : "bg-primary/15 text-primary"}`}>New</span>
                  )}
                </button>
              );
            })}
          </div>

          {activeEvent === "engagements" ? (
          <div>
            <div className="flex items-center gap-3 mb-6 sm:mb-8">
              <div className="p-2.5 rounded-xl bg-gradient-to-br from-muted to-background shadow-sm ring-1 ring-border">
                <Gem className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-serif font-bold text-foreground">Engagements</h2>
                <p className="text-xs text-muted-foreground">Three designs, each with its own layout, made only for engagement announcements and parties</p>
              </div>
            </div>

            <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {ENGAGEMENT_DESIGNS.map((starter) => (
                <Card
                  key={starter.id}
                  className="group border-0 bg-card/80 backdrop-blur-sm shadow-md hover:shadow-xl transition-all duration-300 flex flex-col rounded-2xl overflow-hidden"
                >
                  <CardHeader className="p-0 flex-grow">
                    <div className="aspect-video overflow-hidden">
                      <EngagementDesignThumb design={starter.design} />
                    </div>
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <CardTitle className="text-lg font-serif">{starter.name}</CardTitle>
                        <span className="flex-shrink-0 text-right leading-tight">
                          <span className="block text-[10px] uppercase tracking-wide text-muted-foreground">from</span>
                          <span className="text-lg font-bold font-serif text-primary">{`$${ENGAGEMENT_FEES.image}`}</span>
                        </span>
                      </div>
                      <CardDescription className="text-sm text-muted-foreground leading-relaxed">{starter.description}</CardDescription>
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {[
                          { icon: Link2, text: `Link $${ENGAGEMENT_FEES.link}` },
                          { icon: ImageIcon, text: `WhatsApp image $${ENGAGEMENT_FEES.image}` },
                          { icon: Palette, text: "Your colors & fonts" },
                          { icon: LayoutList, text: "Pick your sections" },
                          { icon: Clock, text: "Countdown" },
                          { icon: Calendar, text: "RSVP" },
                          { icon: Music, text: "Music" },
                        ].map((feature) => {
                          const FeatureIcon = feature.icon;
                          return (
                            <Badge
                              key={feature.text}
                              variant="secondary"
                              className="text-[10px] flex items-center gap-1 py-0.5 px-2 bg-muted/60 text-foreground/80 hover:bg-muted transition-colors"
                            >
                              <FeatureIcon className="w-2.5 h-2.5" />
                              {feature.text}
                            </Badge>
                          );
                        })}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="px-5 pb-5 pt-0 mt-auto space-y-2.5">
                    <Button
                      variant="outline"
                      className="w-full text-sm rounded-full border-border/60 hover:bg-muted/50 hover:border-primary/30 transition-all"
                      onClick={() => setShowPreview(starter.id)}
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      Preview
                    </Button>
                    <Button
                      className="w-full text-sm rounded-full shadow-sm hover:shadow-md transition-all"
                      onClick={() => navigate(`/dashboard/engagement/new?design=${starter.id}`)}
                    >
                      Start designing
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
          ) : (
          /* Weddings Section */
          <div>
            <div className="flex items-center gap-3 mb-6 sm:mb-8">
              <div className="p-2.5 rounded-xl bg-gradient-to-br from-muted to-background shadow-sm ring-1 ring-border">
                <Heart className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-serif font-bold text-foreground">Weddings</h2>
                <p className="text-xs text-muted-foreground">Elegant templates for your special day</p>
              </div>
            </div>

            <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
              {weddingTemplates.map((template) => (
                <Card
                  key={template.id}
                  className="group border-0 bg-card/80 backdrop-blur-sm shadow-md hover:shadow-xl transition-all duration-300 flex flex-col rounded-2xl overflow-hidden"
                >
                  <CardHeader className="p-0 flex-grow">
                    <div className="aspect-video overflow-hidden relative">
                      <img
                        src={template.image}
                        alt={template.name}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      {/* Overlay gradient on hover */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    </div>
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <CardTitle className="text-lg font-serif">{template.name}</CardTitle>
                        <span className="flex-shrink-0 text-lg font-bold font-serif text-primary">{`$${template.price}`}</span>
                      </div>
                      <CardDescription className="text-sm text-muted-foreground leading-relaxed">
                        {template.description}
                      </CardDescription>

                      {template.features && (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {template.features.map((feature, idx) => {
                            const FeatureIcon = feature.icon;
                            return (
                              <Badge
                                key={idx}
                                variant="secondary"
                                className="text-[10px] flex items-center gap-1 py-0.5 px-2 bg-muted/60 text-foreground/80 hover:bg-muted transition-colors"
                              >
                                <FeatureIcon className="w-2.5 h-2.5" />
                                {feature.text}
                              </Badge>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="px-5 pb-5 pt-0 mt-auto space-y-2.5">
                    <Button
                      variant="outline"
                      className="w-full text-sm rounded-full border-border/60 hover:bg-muted/50 hover:border-primary/30 transition-all"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowPreview(template.id);
                      }}
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      Preview
                    </Button>
                    <Button
                      className="w-full text-sm rounded-full shadow-sm hover:shadow-md transition-all"
                      onClick={() => {
                        const routeMap: Record<string, string> = {
                          "bible-verse-tabs": "/dashboard/aura-form",
                          template2: "/dashboard/verite-form",
                          "classic-romance": "/dashboard/eclat-form",
                          template6: "/dashboard/grace-form",
                          "lumiere-editorial": "/dashboard/lumiere-form",
                          "etoile-carousel": "/dashboard/etoile-form",
                          "tresor-swipe": "/dashboard/tresor-form",
                          "dentelle-lace": "/dashboard/reverie-form",
                          "envelope-ivory": "/dashboard/envelope-form",
                          "porcelaine-blue": "/dashboard/porcelaine-form",
                          "rideaux-silk": "/dashboard/rideaux-form",
                        };
                        const route = routeMap[template.id] || "/dashboard/create";
                        navigate(`${route}?eventType=weddings&template=${template.id}`);
                      }}
                    >
                      Use This Template
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
          )}
        </div>
        )}
        </div>
      </main>

      {/* Preview Modal */}
      <Dialog open={showPreview !== null} onOpenChange={(open) => !open && setShowPreview(null)}>
        <DialogContent className="max-w-[100vw] w-full h-[100dvh] max-h-[100dvh] p-0 overflow-hidden rounded-none border-none top-0 left-0 translate-x-0 translate-y-0 sm:rounded-lg sm:max-w-[95vw] sm:max-h-[95vh] sm:h-[95vh] sm:top-[50%] sm:left-[50%] sm:translate-x-[-50%] sm:translate-y-[-50%]">
          <VisuallyHidden>
            <DialogTitle>Template Preview</DialogTitle>
            <DialogDescription>Preview of the selected wedding template</DialogDescription>
          </VisuallyHidden>
          <DialogHeader className="absolute top-4 right-4 z-50">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowPreview(null)}
              className="bg-black/50 hover:bg-black/70 text-white rounded-full"
            >
              <X className="w-5 h-5" />
            </Button>
          </DialogHeader>
          <div className="theme-light w-full h-full overflow-y-auto bg-background">
            {showPreview === "template2" && <VeritePreview />}
            {showPreview === "template6" && <GracePreview />}
            {showPreview === "classic-romance" && <EclatPreview />}
            {showPreview === "bible-verse-tabs" && <AuraPreview />}
            {showPreview === "lumiere-editorial" && <LumierePreview />}
            {showPreview === "etoile-carousel" && <EtoilePreview />}
            {showPreview === "tresor-swipe" && <TresorPreview />}
            {showPreview === "dentelle-lace" && <ReveriePreview />}
            {showPreview === "envelope-ivory" && <EnvelopePreview />}
            {showPreview === "porcelaine-blue" && <PorcelainePreview />}
            {showPreview === "rideaux-silk" && <RideauxPreview />}
            {engagementPreviewDesign && (
              <EngagementInvite
                wedding={{
                  bride_name: "Maya",
                  groom_name: "Karim",
                  wedding_date: previewDates.weddingDateString,
                  rsvp_deadline: previewDates.rsvpDeadlineString,
                  main_description:
                    "Join us for an evening of love, laughter and celebration as we begin our forever.",
                  template_type: engagementPreviewDesign.id,
                }}
                design={{
                  ...getStarterDesign(engagementPreviewDesign.id).design,
                  hosts: "The Haddad & Khoury families",
                  venueName: "Le Jardin, Beirut",
                  venueTime: "19:30",
                  venueLink: "https://maps.google.com",
                  hidden: [],
                }}
                isPreview
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Dashboard;
