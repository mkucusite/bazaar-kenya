import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search, ShoppingBag, Sparkles, Hotel, Car, Palmtree, UtensilsCrossed, Scissors, GraduationCap,
  Dumbbell, Wrench, Stethoscope, Code2, Briefcase, CalendarDays, Megaphone, Download, Store,
  Landmark, PartyPopper,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import { DIRECTORY_KINDS, type DirectoryKind } from "@/lib/directory";
import EmptyState from "@/components/EmptyState";
import PageHeader from "@/components/PageHeader";

type Tile = {
  to: string;
  title: string;
  blurb: string;
  icon: typeof ShoppingBag;
  badge?: string;
  keywords: string;
};

type Group = { id: string; title: string; caption: string; tiles: Tile[] };

const kindTile = (kind: DirectoryKind, icon: Tile["icon"], blurb: string, badge?: string): Tile => {
  const cfg = DIRECTORY_KINDS[kind];
  return {
    to: `${cfg.path}/new`,
    title: cfg.ctaPost,
    blurb,
    icon,
    badge,
    keywords: `${cfg.label} ${cfg.singular} ${cfg.ctaPost} ${blurb}`,
  };
};

const GROUPS: Group[] = [
  {
    id: "sell",
    title: "Sell something",
    caption: "One item or a whole shop.",
    tiles: [
      {
        to: "/post-ad",
        title: "Post a classified ad",
        blurb: "Phones, cars, furniture, land, electronics, animals — anything with a price.",
        icon: ShoppingBag,
        badge: "Free",
        keywords: "sell item ad classified phone car land furniture product",
      },
      {
        to: "/digital-store/new",
        title: "Sell a digital product",
        blurb: "eBooks, templates, CV designs, courses and files — buyers download instantly.",
        icon: Download,
        keywords: "digital product ebook template file download course",
      },
      {
        to: "/business-profile",
        title: "Create a business page",
        blurb: "A branded shopfront for your company with all your listings in one place.",
        icon: Store,
        badge: "Paid",
        keywords: "business profile shop company brand page store",
      },
    ],
  },
  {
    id: "services",
    title: "Get booked for a service",
    caption: "Your own page, your own price list, calls and WhatsApp straight to you.",
    tiles: [
      kindTile("wellness", Sparkles, "Massage, spa days, therapy rooms and wellness packages.", "Popular"),
      kindTile("salon", Scissors, "Salon, barbershop, braiding, nails, locs and makeup."),
      kindTile("hotel", Hotel, "Hotels, lodges, Airbnbs and short stays with nightly rates."),
      kindTile("vehicle", Car, "Car hire, self-drive, chauffeur, vans, buses and lorries."),
      kindTile("tour", Palmtree, "Safaris, parks, day trips, beach and team-building packages."),
      kindTile("restaurant", UtensilsCrossed, "Restaurant, café, nyama choma spot, bakery or catering."),
      kindTile("artisan", Wrench, "Plumber, electrician, mason, carpenter, welder — any fundi."),
      kindTile("event-service", PartyPopper, "Photography, DJ, tents, decor, MC, cake and planning."),
      kindTile("fitness", Dumbbell, "Gym, personal training, yoga and fitness classes."),
    ],
  },
  {
    id: "professional",
    title: "Publish a profile",
    caption: "Be found by name, specialty and county.",
    tiles: [
      kindTile("doctor", Stethoscope, "Doctors, dentists, specialists and clinics — with consultation fees."),
      kindTile("developer", Code2, "Developers, designers and creatives with live portfolio previews."),
      kindTile("school", GraduationCap, "Schools, colleges, academies and tuition centres."),
    ],
  },
  {
    id: "reach",
    title: "Hire, host or campaign",
    caption: "Reach the whole country, not just your street.",
    tiles: [
      {
        to: "/jobs/new",
        title: "Post a job vacancy",
        blurb: "Describe the work, the pay and how to apply.",
        icon: Briefcase,
        badge: "Free",
        keywords: "job vacancy hire recruit employee career",
      },
      {
        to: "/events/new",
        title: "Host an event",
        blurb: "Concerts, weddings, church events, conferences — with RSVPs and tickets.",
        icon: CalendarDays,
        keywords: "event host concert wedding conference rsvp ticket",
      },
      {
        to: "/banners/new",
        title: "Run a banner campaign",
        blurb: "Homepage and search banners for your brand, product or launch.",
        icon: Megaphone,
        badge: "Paid",
        keywords: "banner advertise campaign promotion marketing brand",
      },
      {
        to: "/politics/new",
        title: "Post a political campaign",
        blurb: "Running in 2027? Your photo, promises and contacts on one page.",
        icon: Landmark,
        badge: "2027",
        keywords: "politician politics campaign claim aspirant governor mca mp senator election",
      },
    ],
  },
];

const PublishHubPage = () => {
  const [query, setQuery] = useState("");

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GROUPS;
    return GROUPS.map((g) => ({
      ...g,
      tiles: g.tiles.filter((t) => `${t.title} ${t.blurb} ${t.keywords}`.toLowerCase().includes(q)),
    })).filter((g) => g.tiles.length > 0);
  }, [query]);

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="Post on KenyaAdvert — Sell, Get Booked, Hire or Campaign"
        description="Choose what to publish on KenyaAdvert: classified ads, spa and salon pages, hotels, car hire, doctors, schools, jobs, events, digital products and 2027 campaign pages."
        canonical="https://www.kenyaadverts.com/post"
        keywords="post free ad Kenya, list my spa Kenya, list my hotel Kenya, post a job Kenya, sell online Kenya, advertise Kenya"
      />
      <Navbar />

      <PageHeader title="What would you like to publish?" here="Publish" line="Pick one. Most are free, and you can come back and edit any time.">
        <div className="relative max-w-xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Type what you offer: spa, plumber, car, job" aria-label="Search publishing options" className="h-12 w-full rounded-xl border border-border bg-background pl-12 pr-4 text-base text-foreground outline-none focus:border-primary" />
        </div>
      </PageHeader>

      <main className="container-app py-8 md:py-12">
        {groups.length === 0 && (
          <EmptyState title={`Nothing called “${query}”`} line="Post it as a normal ad instead. Anything with a price fits there." action={{ to: "/post-ad", label: "Post a classified ad" }} />
        )}
        {groups.map((group) => (
          <section key={group.id} className="grid gap-3 border-b border-border/70 py-8 first:pt-0 last:border-b-0 lg:grid-cols-[280px_1fr] lg:gap-12">
            <div>
              <h2 className="text-balance font-heading text-[22px] font-bold leading-tight tracking-tight text-foreground md:text-[26px]">{group.title}</h2>
              <p className="mt-1.5 text-[15px] text-muted-foreground">{group.caption}</p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {group.tiles.map(({ to, title, blurb, icon: Icon, badge }) => (
                <li key={title}>
                  <Link to={to} className="group flex h-full gap-4 rounded-2xl border border-border/70 bg-card p-4 transition-colors hover:border-primary">
                    <Icon className="mt-0.5 h-6 w-6 shrink-0 text-primary" strokeWidth={1.75} aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block font-semibold leading-snug text-foreground group-hover:text-primary">{title}{badge && <span className="ml-2 whitespace-nowrap text-sm font-medium text-muted-foreground">{badge}</span>}</span>
                      <span className="mt-1 block text-[15px] leading-snug text-muted-foreground">{blurb}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
      <Footer />
    </div>
  );
};

export default PublishHubPage;
