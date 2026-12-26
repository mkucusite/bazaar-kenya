import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AdCard from "@/components/AdCard";
import FilterPills from "@/components/FilterPills";
import FirstListing from "@/components/FirstListing";
import PhotoTiles from "@/components/PhotoTiles";
import ListingCard from "@/components/home/ListingCard";
import SectionHeading from "@/components/home/SectionHeading";
import { CATEGORY_COPY, CATEGORY_PHOTOS } from "@/data/section-photos";
import { useHomeAds } from "@/hooks/use-home-ads";
import PageHeader from "@/components/PageHeader";
import SiteBanner from "@/components/SiteBanner";
import { CATEGORIES, KENYA_COUNTIES, type Ad } from "@/data/mockData";
import { supabase } from "@/integrations/supabase/client";
import { ArrowRight, LayoutGrid, Loader2, Rows3 } from "lucide-react";
import { mapDbAdToCard, type DbAd } from "@/lib/ad-mappers";
import SEOHead from "@/components/SEOHead";
import { adVisibilityOr } from "@/lib/aiVisibility";

const PAGE_SIZE = 60;
const FETCH_LIMIT = 1000;

const GRID = "grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-5";

const SELECT = "h-11 min-w-0 rounded-xl border border-input bg-card px-3 text-[15px] text-foreground";
const PRICES = [
  ["-", "Any price"], ["-1000", "Under KSh 1,000"], ["1000-10000", "KSh 1,000 to 10,000"], ["10000-50000", "KSh 10,000 to 50,000"],
  ["50000-200000", "KSh 50,000 to 200,000"], ["200000-1000000", "KSh 200,000 to 1M"], ["1000000-", "Over KSh 1M"],
];
const BIG_COUNTIES = ["Nairobi", "Mombasa", "Kisumu", "Nakuru", "Kiambu", "Uasin Gishu", "Machakos", "Kajiado"];

const toSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const categoryTiles = CATEGORIES.filter((c) => CATEGORY_PHOTOS[c.name]).map((c) => ({
  to: `/category/${toSlug(c.name)}`, label: c.name, photo: CATEGORY_PHOTOS[c.name](400),
}));

const SearchPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const pathParams = useParams<{ category?: string; county?: string }>();
  const query = searchParams.get("q") || "";
  const rawCat = searchParams.get("category") || pathParams.category || "";
  const rawCounty = searchParams.get("county") || pathParams.county || "";
  const badgeParam = searchParams.get("badge") || "";
  const imageHint = searchParams.get("image") || "";

  const categoryParam = useMemo(() => {
    if (!rawCat) return "";
    const clean = decodeURIComponent(rawCat).trim();
    const matched = CATEGORIES.find(
      c => c.name.toLowerCase() === clean.toLowerCase() ||
           toSlug(c.name) === toSlug(clean)
    );
    return matched ? matched.name : clean;
  }, [rawCat]);

  const countyParam = useMemo(() => {
    if (!rawCounty) return "";
    const clean = decodeURIComponent(rawCounty).trim();
    const matched = KENYA_COUNTIES.find(
      c => c.toLowerCase() === clean.toLowerCase() ||
           toSlug(c) === toSlug(clean)
    );
    return matched || clean;
  }, [rawCounty]);

  const [searchTerm, setSearchTerm] = useState(query);
  const [category, setCategory] = useState(categoryParam);
  const [county, setCounty] = useState(
    countyParam || (typeof window !== "undefined" ? localStorage.getItem("preferred_county") || "" : "")
  );
  const [condition, setCondition] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState("latest");
  const [badge, setBadge] = useState(badgeParam);
  const [subcategory, setSubcategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [ads, setAds] = useState<Ad[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [viewMode, setViewMode] = useState<"grid" | "list">(() => {
    if (typeof window === "undefined") return "grid";
    return (localStorage.getItem("search_view_mode") as "grid" | "list") || "grid";
  });

  useEffect(() => {
    if (typeof window !== "undefined") localStorage.setItem("search_view_mode", viewMode);
  }, [viewMode]);

  useEffect(() => {
    setSearchTerm(query);
    setCategory(categoryParam);
    if (countyParam) setCounty(countyParam);
    setBadge(badgeParam);
    setSubcategory("");
  }, [query, categoryParam, countyParam, badgeParam]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (county) localStorage.setItem("preferred_county", county);
    else localStorage.removeItem("preferred_county");
  }, [county]);


  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [searchTerm, category, county, condition, minPrice, maxPrice, sortBy, badge, subcategory]);

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      setLoading(true);

      // Resolve category_id if category is selected
      let categoryId: string | null = null;
      if (category) {
        const { data: catRow } = await supabase.from("categories").select("id").eq("name", category).single();
        if (catRow) categoryId = catRow.id;
      }

      let request = supabase.from("ads").select("*", { count: "exact" }).neq("status", "expired").or(adVisibilityOr());

      const term = searchTerm.trim();
      if (term) {
        const escaped = term.replace(/,/g, " ");
        request = request.or(`title.ilike.%${escaped}%,description.ilike.%${escaped}%,county.ilike.%${escaped}%,town.ilike.%${escaped}%`);
      }

      if (categoryId) request = request.eq("category_id", categoryId);
      if (county) request = request.eq("county", county);
      if (condition) request = request.ilike("condition", condition);
      if (minPrice) request = request.gte("price", Number(minPrice));
      if (maxPrice) request = request.lte("price", Number(maxPrice));
      if (badge) request = request.eq("badge", badge);

      if (categoryId && subcategory) {
        if (subcategory === "__uncategorized__") {
          request = request.is("subcategory_id", null);
        } else {
          const { data: subRow } = await supabase
            .from("subcategories")
            .select("id")
            .eq("category_id", categoryId)
            .eq("name", subcategory)
            .single();

          if (subRow) request = request.eq("subcategory_id", subRow.id);
          else request = request.eq("id", "00000000-0000-0000-0000-000000000000");
        }
      }

      // Always prioritize gold/silver first via DB-side ordering — paid ads always at top.
      // Human-published listings first, then premium badges.
      request = request.order("ai_generated", { ascending: true, nullsFirst: true });
      request = request.order("badge", { ascending: true, nullsFirst: false });
      if (sortBy === "price-low") request = request.order("price", { ascending: true });
      else if (sortBy === "price-high") request = request.order("price", { ascending: false });
      else if (sortBy === "popular") request = request.order("views_count", { ascending: false });
      else request = request.order("created_at", { ascending: false });

      const { data, error, count } = await request.limit(FETCH_LIMIT);

      if (error) {
        setAds([]);
        setTotalCount(0);
        setLoading(false);
        return;
      }

      const badgeOrder: Record<string, number> = { gold: 0, silver: 1, standard: 2 };
      const mapped = ((data || []) as DbAd[]).map(mapDbAdToCard);
      mapped.sort((a, b) => {
        const aOrder = badgeOrder[a.badge || "standard"] ?? 2;
        const bOrder = badgeOrder[b.badge || "standard"] ?? 2;
        return aOrder - bOrder;
      });
      setAds(mapped);
      setTotalCount(count ?? mapped.length);
      setLoading(false);
    }, 200);

    return () => window.clearTimeout(timer);
  }, [searchTerm, category, county, condition, minPrice, maxPrice, sortBy, badge, subcategory]);

  const shownAds = useMemo(() => ads.slice(0, visibleCount), [ads, visibleCount]);
  const hasMoreAds = ads.length > visibleCount;
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Infinite scroll: when the sentinel enters the viewport, reveal another page.
  useEffect(() => {
    if (!hasMoreAds || loading) return;
    const node = sentinelRef.current;
    if (!node) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setVisibleCount((prev) => prev + PAGE_SIZE);
      }
    }, { rootMargin: "600px 0px" });
    io.observe(node);
    return () => io.disconnect();
  }, [hasMoreAds, loading, ads.length]);


  const subcategories = CATEGORIES.find((c) => c.name === category)?.subcategories || [];
  const filtered = Boolean(county || condition || minPrice || maxPrice || badge);
  const clearFilters = () => {
    setCounty(""); setCondition(""); setMinPrice(""); setMaxPrice(""); setBadge(""); setSubcategory("");
    if (pathParams.county) navigate(category ? `/category/${toSlug(category)}` : "/search");
  };

  // Something real to look at when this section has no ads yet.
  const [missing, setMissing] = useState<string[]>([]);
  const { data: latest = [] } = useHomeAds("latest", "");
  const elsewhere = !loading && ads.length < 4 ? latest.filter((ad) => !missing.includes(ad.id) && !ads.some((a) => a.id === ad.id)).slice(0, 4) : [];

  // Per-category SEO copy + intro paragraph (auto-generated from category name).
  const categoryIntros: Record<string, { title: string; description: string; intro: string }> = {
    "Building Supplies": {
      title: "Buy & Sell Building Supplies in Kenya | KenyaAdvert",
      description: "Browse cement, steel, roofing sheets, tiles, paint and hardware deals across Kenya. Compare prices from verified suppliers on KenyaAdvert classifieds.",
      intro: "Find affordable building supplies in Kenya including cement, steel bars, roofing iron sheets, tiles, paint, plumbing fittings and hardware from verified suppliers in Nairobi, Mombasa, Kisumu and across all 47 counties. KenyaAdvert connects contractors, homeowners and developers with trusted hardware merchants offering competitive Kenya shilling prices, bulk discounts and M-Pesa-friendly transactions.",
    },
    "Car Parts & Accessories": {
      title: "Car Parts & Accessories for Sale in Kenya | KenyaAdvert",
      description: "Genuine and aftermarket car parts, tyres, batteries, rims and accessories for Toyota, Nissan, Subaru, Mazda and more. Buy and sell on KenyaAdvert.",
      intro: "Shop genuine and aftermarket car parts in Kenya — engine spares, body panels, tyres, batteries, rims, audio systems and accessories for Toyota, Nissan, Subaru, Mazda, Honda and every popular model. KenyaAdvert is Kenya's most active car-parts classifieds marketplace with daily listings from importers, garages and individual sellers nationwide.",
    },
    "Electronics": {
      title: "Buy & Sell Electronics in Kenya | KenyaAdvert",
      description: "Phones, laptops, TVs, speakers, cameras and gadgets at the best prices in Kenya. New, used and refurbished electronics on KenyaAdvert classifieds.",
      intro: "Discover the best deals on electronics in Kenya — smartphones, laptops, smart TVs, home theatres, gaming consoles, cameras, smartwatches and accessories from trusted Kenyan sellers. Whether you want a brand-new iPhone in Nairobi, a refurbished MacBook in Mombasa or a Samsung TV in Kisumu, KenyaAdvert lists thousands of verified electronics ads with M-Pesa-friendly pricing.",
    },
    "Home, Garden & Kids": {
      title: "Home, Garden & Kids Items for Sale in Kenya | KenyaAdvert",
      description: "Furniture, kitchenware, garden tools, baby gear, toys and kids' clothing across Kenya. Affordable home essentials on KenyaAdvert classifieds.",
      intro: "Furnish your home in Kenya the easy way — sofas, beds, dining sets, kitchenware, garden tools, baby cots, strollers, toys and kids' clothing from sellers across Nairobi, Mombasa, Nakuru, Eldoret and beyond. KenyaAdvert's home, garden and kids section is Kenya's favourite place for affordable household items, new and gently used.",
    },
    "Jobs": {
      title: "Jobs in Kenya — Apply Today | KenyaAdvert",
      description: "Latest job vacancies in Kenya — sales, drivers, IT, teachers, hospitality, NGO and government opportunities. Browse and apply free on KenyaAdvert.",
      intro: "Find the latest jobs in Kenya across every industry — sales and marketing, driving, IT and software, teaching, hospitality, NGO, healthcare, engineering and government vacancies. KenyaAdvert publishes fresh jobs daily from Nairobi, Mombasa, Kisumu, Nakuru, Eldoret and all 47 counties. Apply directly to employers, free for all jobseekers.",
    },
    "Property Rentals & Sales": {
      title: "Property for Rent & Sale in Kenya | KenyaAdvert",
      description: "Bedsitters, 1-bedrooms, apartments, houses, land and commercial property for rent and sale across Kenya. Find your next home on KenyaAdvert.",
      intro: "Search property to rent or buy in Kenya — bedsitters and 1-bedrooms in Nairobi, family houses in Kiambu, beachfront homes in Mombasa, plots in Kajiado and commercial space across the country. KenyaAdvert lists thousands of verified property ads from landlords, agents and developers with transparent rent and sale prices in Kenya shillings.",
    },
    "Vehicles": {
      title: "Cars, Motorbikes & Vehicles for Sale in Kenya | KenyaAdvert",
      description: "Used and new cars, motorbikes, trucks, buses and tuktuks for sale in Kenya. Toyota, Nissan, Mazda, Subaru and more on KenyaAdvert classifieds.",
      intro: "Buy and sell vehicles in Kenya on KenyaAdvert — Toyota Probox, Mark X, Nissan Note, Subaru Forester, Mazda Demio, Honda Fit, Boxer motorbikes, lorries, pickups, tuktuks and luxury cars from verified dealers and private owners. Compare prices in Kenya shillings, view photos and contact sellers directly across all 47 counties.",
    },
  };

  const catSeo = category ? categoryIntros[category] : undefined;
  const canonicalParams = new URLSearchParams();
  if (category && !pathParams.category) canonicalParams.set("category", category);
  if (county && !pathParams.county) canonicalParams.set("county", county);
  const canonicalQs = canonicalParams.toString();
  const canonicalUrl = pathParams.category && pathParams.county
    ? `https://www.kenyaadverts.com/category/${toSlug(category)}/${toSlug(county)}`
    : pathParams.category
    ? `https://www.kenyaadverts.com/category/${toSlug(category)}`
    : pathParams.county
    ? `https://www.kenyaadverts.com/county/${toSlug(county)}`
    : `https://www.kenyaadverts.com/search${canonicalQs ? `?${canonicalQs}` : ""}`;
  const computedTitle = searchTerm
    ? `"${searchTerm}" Classified Ads in Kenya | KenyaAdvert`
    : catSeo?.title || (category ? `${category}${county ? ` in ${county}` : ""} for Sale in Kenya | KenyaAdvert` : "Free Classified Ads in Kenya | Browse KenyaAdvert");
  const computedDesc = catSeo?.description
    || (category
      ? `Buy and sell ${category.toLowerCase()}${county ? ` in ${county}` : ""} on KenyaAdvert. Browse ${totalCount || ads.length}+ listings from trusted Kenyan sellers.`
      : `Browse free classified ads in Kenya on KenyaAdvert. Find cars, phones, property, jobs, services and electronics across all 47 counties.`);

  const heading = searchTerm
    ? `Results for "${searchTerm}"`
    : category
      ? `${category} in ${county || "Kenya"}`
      : county
        ? `Ads in ${county}`
        : "Marketplace";

  return (
    <div className="flex min-h-screen flex-col bg-background pb-16 md:pb-0">
      <SEOHead
        title={computedTitle}
        description={computedDesc}
        canonical={canonicalUrl}
        robots={searchTerm || badge || imageHint ? "noindex, follow" : "index, follow, max-image-preview:large, max-snippet:-1"}
        ogImage="https://www.kenyaadverts.com/og/og-search.png"
        keywords={`${category || "free classifieds"} Kenya, classified ads Kenya, ${category || "buy sell"} ${county || "Kenya"}, classifieds ${county || "all counties"}, KenyaAdvert, Jiji Kenya alternative, PigiaMe alternative, post free ads Kenya, browse ads Kenya, search listings Kenya, find deals Kenya, cheap ${category || "items"} Kenya, ${county || "Nairobi"} marketplace, online shopping Kenya, second hand ${category || "goods"}, used items Kenya, buy near me Kenya, sell fast Kenya, trusted sellers Kenya, verified ads Kenya, best deals Kenya, affordable prices Kenya, M-Pesa marketplace`}
      />
      <Navbar />
      <SiteBanner position={category && !searchTerm ? "category_top" : "search_results"} className="container-app mt-4" />
      <PageHeader
        title={heading}
        here={searchTerm ? "Search" : county && category ? county : category || county || "Marketplace"}
        crumbs={[
          ...(searchTerm || category || county ? [{ to: "/search", label: "Marketplace" }] : []),
          ...(category && county && !searchTerm ? [{ to: `/category/${toSlug(category)}`, label: category }] : []),
        ]}
        line={(!searchTerm && CATEGORY_COPY[category]?.line) || "Pick a category or county, then call or WhatsApp the seller directly."}
        image={!searchTerm && category ? CATEGORY_PHOTOS[category]?.(900) : undefined}
      >
        {category && !searchTerm && subcategories.length > 0 && (
          <FilterPills
            label={`Types of ${category}`}
            options={[{ key: "", label: "All" }, ...subcategories.map((name) => ({ key: name, label: name }))]}
            value={subcategory}
            onChange={setSubcategory}
          />
        )}
        {!category && <PhotoTiles tiles={categoryTiles} />}
      </PageHeader>

      <main className="container-app w-full flex-1 py-6 md:py-9">
        <div className="mb-7 grid grid-cols-2 gap-2 md:flex md:flex-wrap md:items-center">
          <p className="col-span-2 text-[17px] font-bold text-foreground md:mr-auto">
            {loading ? "Loading…" : `${totalCount.toLocaleString()} ${totalCount === 1 ? "ad" : "ads"}`}
          </p>
          {searchTerm && (
            <select value={category} onChange={(e) => { setCategory(e.target.value); setSubcategory(""); }} aria-label="Category" className={SELECT}>
              <option value="">All categories</option>
              {CATEGORIES.map((c) => <option key={c.name}>{c.name}</option>)}
            </select>
          )}
          <select value={county} onChange={(e) => setCounty(e.target.value)} aria-label="County" className={SELECT}>
            <option value="">All counties</option>
            {KENYA_COUNTIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select value={condition} onChange={(e) => setCondition(e.target.value)} aria-label="Condition" className={SELECT}>
            <option value="">New or used</option>
            <option>New</option>
            <option>Used</option>
            <option>Refurbished</option>
          </select>
          <select
            value={`${minPrice}-${maxPrice}`}
            onChange={(e) => { const [low, high] = e.target.value.split("-"); setMinPrice(low); setMaxPrice(high); }}
            aria-label="Price"
            className={SELECT}
          >
            {PRICES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort" className={SELECT}>
            <option value="latest">Newest first</option>
            <option value="price-low">Lowest price</option>
            <option value="price-high">Highest price</option>
            <option value="popular">Most viewed</option>
          </select>
          {filtered && (
            <button type="button" onClick={clearFilters} className="col-span-2 h-11 px-3 text-[15px] font-bold text-primary hover:underline">Clear filters</button>
          )}
          <div className="hidden h-11 items-center gap-1 rounded-xl border border-input bg-card p-1 md:flex">
            {([["grid", LayoutGrid], ["list", Rows3]] as const).map(([mode, Icon]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                aria-label={`Show as ${mode}`}
                aria-pressed={viewMode === mode}
                className={`flex h-full w-9 items-center justify-center rounded-lg transition-colors ${viewMode === mode ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary"}`}
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className={GRID}>
            {Array.from({ length: 8 }, (_, i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-muted" />)}
          </div>
        ) : shownAds.length > 0 ? (
          <div className={viewMode === "list" ? "flex flex-col gap-3" : GRID}>
            {shownAds.map((ad) => (
              <AdCard key={ad.id} ad={ad} variant={ad.badge === "gold" ? "gold" : ad.badge === "silver" ? "silver" : "default"} layout={viewMode} />
            ))}
          </div>
        ) : (
            <FirstListing
              title={searchTerm ? `Nothing matches "${searchTerm}"` : filtered || subcategory ? "Nothing here with these filters" : `Be the first to sell in ${category || county || "Kenya"}`}
              line={searchTerm ? "Try a shorter word, or look through the categories below." : "Your ad would be the first thing buyers see on this page."}
              action={{ to: `/post-ad${category ? `?category=${encodeURIComponent(category)}` : ""}`, label: "Post an ad" }}
              points={["Free to post, with up to 5 photos", "Buyers call or WhatsApp you directly", "Edit it or take it down any time"]}
            >
              {(filtered || subcategory) && (
                <button type="button" onClick={clearFilters} className="h-12 rounded-xl border border-border px-6 font-bold text-foreground hover:border-primary hover:text-primary">Show all counties and prices</button>
              )}
            </FirstListing>
        )}
        {elsewhere.length > 0 && (
          <section className="mt-10 md:mt-12">
            <SectionHeading title={category ? "New in other categories" : "Newest ads"} to="/search" linkLabel="All ads" />
            <div className={GRID}>{elsewhere.map((ad) => <ListingCard key={ad.id} ad={ad} onMissing={(id) => setMissing((list) => [...list, id])} />)}</div>
          </section>
        )}

        {!loading && hasMoreAds && (
          <div ref={sentinelRef} className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading more
          </div>
        )}
      </main>

      {category && (
        <section className="border-t border-border/70 bg-card">
          <div className="container-app py-9 md:py-12">
            <SectionHeading title="More categories" />
            <PhotoTiles tiles={categoryTiles.filter((t) => t.label !== category)} />
            {!searchTerm && (
              <div className="mt-10 grid gap-8 border-t border-border/70 pt-8 md:grid-cols-[1.4fr_1fr] md:gap-14">
                <div>
                  <h2 className="font-heading text-xl font-bold text-foreground">{category} in your county</h2>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {BIG_COUNTIES.map((c) => (
                      <li key={c}>
                        <Link to={`/category/${toSlug(category)}/${toSlug(c)}`} className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-[15px] font-medium text-foreground hover:border-primary hover:text-primary">{c}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
                {CATEGORY_COPY[category] && (
                  <div>
                    <h2 className="font-heading text-xl font-bold text-foreground">Also useful</h2>
                    <ul className="mt-2">
                      {CATEGORY_COPY[category].related.map((r) => (
                        <li key={r.to}>
                          <Link to={r.to} className="flex min-h-12 items-center justify-between border-b border-border/70 text-[15px] font-semibold text-foreground hover:text-primary">
                            {r.label} <ArrowRight className="h-4 w-4 text-primary" aria-hidden="true" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}
      <Footer />
    </div>
  );
};

export default SearchPage;
