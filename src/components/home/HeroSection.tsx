import { ChevronDown, Crosshair, Loader2, MapPin, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLocationPref } from "@/contexts/LocationContext";
import { CATEGORIES, KENYA_COUNTIES } from "@/data/mockData";
import { supabase } from "@/integrations/supabase/client";
import { getAdPath } from "@/lib/ad-links";
import { cleanTitle, distinctAds, type HomeAdRow } from "@/lib/distinct-ads";

/** "I want to…" shortcuts — the site is far more than classifieds. */
const INTENTS = [
  { label: "Buy something", to: "/search" },
  { label: "Book a massage or spa", to: "/wellness" },
  { label: "Find a hotel", to: "/hotels" },
  { label: "Hire a fundi", to: "/artisans" },
  { label: "Hire a car", to: "/vehicles" },
  { label: "Get a job", to: "/jobs" },
  { label: "See a doctor", to: "/doctors" },
  { label: "Follow 2027 politics", to: "/politicians" },
];

const selectClass = "h-full w-full min-w-0 cursor-pointer appearance-none truncate bg-transparent pr-6 text-[15px] text-foreground focus:outline-none";

const HeroSection = () => {
  const [text, setText] = useState("");
  const [category, setCategory] = useState("");
  const [matches, setMatches] = useState<HomeAdRow[]>([]);
  const [open, setOpen] = useState(false);
  const { county, detecting, setCounty, detect } = useLocationPref();
  const navigate = useNavigate();

  useEffect(() => {
    const term = text.trim().replace(/[,()%]/g, " ");
    if (term.length < 2) {
      setMatches([]);
      return;
    }
    let current = true;
    const timer = window.setTimeout(async () => {
      const { data } = await supabase
        .from("ads")
        .select("id,slug,title,price,county,town,images,badge,condition,phone,whatsapp,created_at,categories(name)")
        .eq("status", "active")
        .ilike("title", `%${term}%`)
        .order("created_at", { ascending: false })
        .limit(60);
      if (current) setMatches(distinctAds((data as unknown as HomeAdRow[]) || [], county).slice(0, 5));
    }, 200);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [text, county]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (county) params.set("county", county);
    if (text.trim()) params.set("q", text.trim());
    navigate(`/search?${params.toString()}`);
  };

  return (
    <section className="hero-wash">
      <div className="container-app pb-8 pt-9 text-center md:pb-10 md:pt-14">
        <h1 className="text-balance font-heading text-[36px] font-extrabold leading-[1.06] tracking-tight text-foreground [word-spacing:0.06em] sm:text-5xl lg:text-[60px]">
          Your gateway to <span className="text-primary">everything</span> in Kenya
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground md:text-lg">
          Buy, sell, book, hire and campaign in all 47 counties, from everyday classifieds to jobs, services, politics and digital products.
        </p>

        <form onSubmit={submit} role="search" className="relative mx-auto mt-7 max-w-4xl text-left md:mt-9">
          <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-border bg-card shadow-[0_16px_40px_-20px_rgb(0_0_0/0.25)] focus-within:border-primary md:flex md:h-[68px] md:items-center md:rounded-full md:pr-2">
            <label className="col-span-2 flex h-14 items-center gap-3 px-4 md:h-full md:flex-1 md:pl-6">
              <Search className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <input
                type="search"
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setOpen(true);
                }}
                onFocus={() => setOpen(true)}
                onBlur={() => window.setTimeout(() => setOpen(false), 150)}
                placeholder="Toyota Vitz, bedsitter, plumber…"
                aria-label="What are you looking for?"
                className="h-full w-full min-w-0 bg-transparent text-base text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
            </label>
            <label className="relative flex h-12 items-center border-t border-border px-4 md:h-8 md:w-44 md:border-l md:border-t-0">
              <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category" className={selectClass}>
                <option value="">All categories</option>
                {CATEGORIES.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </label>
            <label className="relative flex h-12 items-center gap-2 border-l border-t border-border px-4 md:h-8 md:w-44 md:border-t-0">
              <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <select value={county || ""} onChange={(e) => setCounty(e.target.value || null)} aria-label="County" className={selectClass}>
                <option value="">All counties</option>
                {KENYA_COUNTIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </label>
            <button type="submit" className="col-span-2 m-2 h-12 rounded-xl bg-primary px-8 text-base font-bold text-primary-foreground transition-colors hover:bg-primary/90 md:m-0 md:h-[52px] md:rounded-full">
              Search
            </button>
          </div>

          {open && matches.length > 0 && (
            <ul className="absolute inset-x-0 top-[60px] z-30 overflow-hidden rounded-2xl border border-border bg-card shadow-2xl md:top-[76px]">
              {matches.map((ad) => (
                <li key={ad.id}>
                  <Link
                    to={getAdPath({ id: ad.id, title: ad.title, slug: ad.slug || undefined })}
                    onMouseDown={(e) => e.preventDefault()}
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted"
                  >
                    <img src={ad.images?.[0] || "/placeholder.svg"} alt="" className="h-11 w-14 shrink-0 rounded-lg object-cover" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-foreground">{cleanTitle(ad.title)}</span>
                      <span className="block truncate text-[13px] text-muted-foreground">{ad.town ? `${ad.town}, ${ad.county}` : ad.county}</span>
                    </span>
                    <span className="shrink-0 text-sm font-bold text-primary">KSh {Number(ad.price).toLocaleString()}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </form>

        <div className="mt-2 flex flex-wrap justify-center gap-x-6 text-sm font-semibold text-primary">
          {!county && (
            <button type="button" onClick={detect} disabled={detecting} className="inline-flex min-h-11 items-center gap-1.5 hover:underline">
              {detecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crosshair className="h-4 w-4" />}
              {detecting ? "Finding what's near you…" : "Use my location"}
            </button>
          )}
          <Link to="/post" className="inline-flex min-h-11 items-center hover:underline">Got something to offer? Publish it free</Link>
        </div>

        <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 scrollbar-hide md:mx-0 md:flex-wrap md:justify-center md:px-0">
          {INTENTS.map((item) => (
            <Link key={item.to} to={item.to} className="inline-flex h-11 shrink-0 items-center rounded-full border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary">
              {item.label}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
