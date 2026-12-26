import { ChevronDown, Crosshair, Loader2, MapPin, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLocationPref } from "@/contexts/LocationContext";
import { CATEGORIES, KENYA_COUNTIES } from "@/data/mockData";
import { supabase } from "@/integrations/supabase/client";
import { getAdPath } from "@/lib/ad-links";
import { cleanTitle, distinctAds, priceLabel, type HomeAdRow } from "@/lib/distinct-ads";

/** Nairobi skyline. Used here only, so it never repeats on the page. */
const HERO = "https://images.unsplash.com/photo-1611348524140-53c9a25263d6?auto=format&fit=crop&q=70";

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
    <section className="md:container-app md:pt-5">
      <div className="relative isolate flex min-h-[340px] flex-col justify-end overflow-hidden bg-brand-deep px-4 pb-20 pt-16 sm:px-6 md:min-h-[430px] md:rounded-[28px] md:px-12 md:pb-24 lg:px-16">
        <img
          src={`${HERO}&w=1600&h=700`}
          srcSet={`${HERO}&w=800&h=620 800w, ${HERO}&w=1600&h=700 1600w, ${HERO}&w=2400&h=1050 2400w`}
          sizes="(min-width: 1400px) 1304px, 100vw"
          alt=""
          // @ts-expect-error fetchpriority is a valid HTML attribute
          fetchpriority="high"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-[60%_40%]"
        />
        <span className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/45 to-black/10 md:bg-gradient-to-r md:from-black/80 md:via-black/45 md:to-transparent" />
        <h1 className="max-w-[13ch] text-balance font-heading text-[40px] font-bold leading-[1.04] tracking-tight text-white sm:text-5xl lg:text-[64px]">
          Your gateway to everything in Kenya
        </h1>
        <p className="mt-4 max-w-md text-pretty text-base leading-relaxed text-white/85 md:text-lg">
          Buy and sell, book a service, find work and follow the 2027 race, in all 47 counties.
        </p>
      </div>

      <div className="relative z-10 -mt-12 px-4 md:-mt-9 md:px-12 lg:px-16">
        <form onSubmit={submit} role="search" className="relative">
          <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-border bg-card shadow-[0_18px_44px_-18px_rgb(0_0_0/0.35)] focus-within:border-primary md:flex md:h-[72px] md:items-center md:pr-2.5">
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
            <button type="submit" className="col-span-2 m-2 h-12 rounded-xl bg-primary px-8 text-base font-bold text-primary-foreground transition-colors hover:bg-primary/90 md:m-0 md:h-[52px]">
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
                    <span className="shrink-0 text-sm font-bold text-primary">{priceLabel(ad.price)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </form>

        {!county && (
          <button type="button" onClick={detect} disabled={detecting} className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
            {detecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crosshair className="h-4 w-4" />}
            {detecting ? "Finding what's near you…" : "Use my location"}
          </button>
        )}
      </div>
    </section>
  );
};

export default HeroSection;
