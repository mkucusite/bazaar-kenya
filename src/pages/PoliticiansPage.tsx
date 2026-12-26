import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import EmptyState from "@/components/EmptyState";
import FilterPills from "@/components/FilterPills";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import PageHeader from "@/components/PageHeader";
import PoliticianPortrait from "@/components/politics/PoliticianPortrait";
import SEOHead from "@/components/SEOHead";
import politicians from "@/data/politicians.json";
import { slugify } from "@/data/elections2027";
import { SEATS, getAccuratePoliticianProfile, normalisePosition } from "@/lib/politician-profile";
import { matchesPoliticianSearch } from "@/lib/politician-seo";

// People with a real photo come first.
const accuratePoliticians = (politicians as any[]).map(getAccuratePoliticianProfile).sort((a, b) => Number(!!b.photo) - Number(!!a.photo));
const POSITIONS = [{ key: "all", label: "All seats" }, ...SEATS.map((s) => ({ key: s, label: s }))];
const COUNTY_NAMES = Array.from(new Set(accuratePoliticians.map((p: any) => p.county).filter(Boolean) as string[])).sort();
const PAGE_SIZE = 40;

const PoliticiansPage = () => {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  // The address is the only record of the filters, so shared links and the back button always work.
  const pos = normalisePosition(params.get("position")) || "all";
  const county = params.get("county") || "all";

  const setFilter = (key: "position" | "county", value: string) => {
    const next = new URLSearchParams(params);
    if (value === "all") next.delete(key);
    else next.set(key, value);
    setPage(1);
    setParams(next, { replace: true });
  };

  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return accuratePoliticians.filter((p: any) => {
      if (pos !== "all" && p.position !== pos) return false;
      if (county !== "all" && p.county !== county && p.region !== county) return false;
      return !ql || matchesPoliticianSearch(p, ql);
    });
  }, [q, pos, county]);

  const pageItems = filtered.slice(0, page * PAGE_SIZE);
  const hasMore = pageItems.length < filtered.length;

  useEffect(() => {
    const node = sentinelRef.current;
    if (!hasMore || !node) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setPage((n) => n + 1);
    }, { rootMargin: "700px 0px" });
    io.observe(node);
    return () => io.disconnect();
  }, [hasMore, filtered.length]);

  // Dynamic SEO
  const posLabel = pos === "all" ? "" : pos;
  const countyLabel = county === "all" ? "" : county;
  const seoTitle = posLabel && countyLabel
    ? `${posLabel} Aspirants ${countyLabel} 2027 — Campaigns, Profiles & Boost | KenyaAdverts`
    : countyLabel
      ? `${countyLabel} Politicians 2027 — Governor, Senator, MP, Women Rep, MCA Aspirants`
      : posLabel
        ? `${posLabel} Aspirants Kenya 2027 — All 47 Counties | KenyaAdverts`
        : "Kenya Politicians 2027 — Aspirants by County, Party & Position";
  const seoDesc = posLabel && countyLabel
    ? `Browse ${filtered.length} ${posLabel.toLowerCase()} aspirants and campaign profiles for ${countyLabel} County in Kenya's 2027 General Election. Boost your campaign, claim your profile, and reach voters directly.`
    : countyLabel
      ? `${filtered.length}+ declared aspirants for ${countyLabel} County 2027 — governors, senators, MPs, women reps and MCAs. Compare profiles, boost campaigns, post adverts.`
      : posLabel
        ? `${filtered.length}+ ${posLabel.toLowerCase()} aspirants across all 47 counties in Kenya for the 2027 General Election. Profiles, parties, claim & boost campaigns.`
        : `${accuratePoliticians.length}+ Kenyan political profiles across 47 counties. Filter by position, party and county.`;
  const canonicalQuery = [
    countyLabel && `county=${encodeURIComponent(countyLabel)}`,
    posLabel && `position=${encodeURIComponent(posLabel)}`,
  ].filter(Boolean).join("&");
  const canonical = `https://www.kenyaadverts.com/politicians${canonicalQuery ? `?${canonicalQuery}` : ""}`;
  const keywords = [
    posLabel && countyLabel && `${posLabel} aspirants ${countyLabel}`,
    posLabel && countyLabel && `${posLabel} campaign ${countyLabel} 2027`,
    countyLabel && `${countyLabel} politicians 2027`,
    countyLabel && `${countyLabel} governor 2027`,
    countyLabel && `${countyLabel} senator 2027`,
    countyLabel && `${countyLabel} MP 2027`,
    posLabel && `${posLabel} aspirants Kenya 2027`,
    "Kenya politicians 2027",
    "Kenya elections 2027",
    "campaign ads Kenya",
  ].filter(Boolean).join(", ");

  const heading = `${posLabel ? `${posLabel} aspirants` : "Politicians"}${countyLabel ? ` in ${countyLabel}` : ""}`;

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title={seoTitle} description={seoDesc} canonical={canonical} keywords={keywords} />
      <Navbar />
      <PageHeader
        title={heading}
        line="Leaders and people running in 2027. Open a profile to read about them or follow their campaign."
        crumbs={[{ to: "/politics", label: "Politics" }]}
        action={{ to: "/politics/new", label: "Post your campaign" }}
      >
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                value={q}
                onChange={(e) => { setQ(e.target.value); setPage(1); }}
                aria-label="Search politicians"
                placeholder="Name, party or county"
                className="h-12 w-full rounded-xl border border-border bg-background pl-12 pr-4 text-base text-foreground outline-none focus:border-primary"
              />
            </div>
            <select value={county} aria-label="County" onChange={(e) => setFilter("county", e.target.value)} className="h-12 rounded-xl border border-border bg-background px-4 text-base text-foreground outline-none focus:border-primary sm:w-56">
              <option value="all">All counties</option>
              {COUNTY_NAMES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <FilterPills label="Seat" options={POSITIONS} value={pos} onChange={(v) => setFilter("position", v)} />
        </div>
      </PageHeader>

      <main className="container-app py-8 md:py-12">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
          <p className="font-semibold text-foreground">{filtered.length.toLocaleString()} {filtered.length === 1 ? "profile" : "profiles"}</p>
          {countyLabel && <Link to={`/counties/${slugify(countyLabel)}`} className="font-bold text-primary hover:underline">See every {countyLabel} seat</Link>}
        </div>
        {filtered.length === 0 ? (
          <EmptyState title="Nobody matches that" line="Try another county or seat. Running yourself? Put your campaign here." action={{ to: "/politics/new", label: "Post your campaign" }} />
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:gap-x-5 lg:grid-cols-5">
            {pageItems.map((p: any) => (
              <Link key={p.slug} to={`/politicians/${p.slug}`} className="group block">
                <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-secondary">
                  <PoliticianPortrait name={p.name} photo={p.photo} imageClassName="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]" />
                </div>
                <h2 className="mt-3 line-clamp-2 text-base font-semibold leading-snug text-foreground group-hover:text-primary">{p.name}</h2>
                <p className="mt-0.5 line-clamp-1 text-sm text-foreground/80">{[p.position, p.region || p.county].filter(Boolean).join(", ")}</p>
                {(p.party_abbr || p.party_name) && <p className="line-clamp-1 text-sm text-muted-foreground">{p.party_abbr || p.party_name}</p>}
              </Link>
            ))}
          </div>
        )}
        {hasMore && (
          <div ref={sentinelRef} className="mt-10 text-center">
            <button type="button" onClick={() => setPage((n) => n + 1)} className="h-12 rounded-xl border border-border bg-card px-6 font-bold text-foreground hover:border-primary">Show more</button>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default PoliticiansPage;
