import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Plus, Search } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FilterPills from "@/components/FilterPills";
import FirstListing from "@/components/FirstListing";
import SectionHeading from "@/components/home/SectionHeading";
import { DIRECTORY_PHOTOS } from "@/data/section-photos";
import { SERVICE_TOPICS, servicePath } from "@/lib/services";
import OtherServices from "@/components/OtherServices";
import PageHeader from "@/components/PageHeader";
import SEOHead from "@/components/SEOHead";
import { supabase } from "@/integrations/supabase/client";
import { DirectoryCard, gridClassFor } from "@/components/directory/DirectoryCard";
import { directoryVisibilityOr } from "@/lib/aiVisibility";
import {
  DIRECTORY_KINDS,
  KENYA_COUNTIES,
  type DirectoryKind,
  type DirectoryProfile,
} from "@/lib/directory";
import { directoryHubSeo, kindNoun } from "@/lib/seo-keywords";

const PAGE_SIZE = 24;
const MORE = "__more";

interface Props {
  kind: DirectoryKind;
}

const DirectoryPage = ({ kind }: Props) => {
  const config = DIRECTORY_KINDS[kind];
  const [params, setParams] = useSearchParams();
  const county = params.get("county") || "";
  const tag = params.get("tag") || "";
  const q = params.get("q") || "";
  const [searchInput, setSearchInput] = useState(q);
  const [items, setItems] = useState<DirectoryProfile[]>([]);
  const [page, setPage] = useState(0);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [allTags, setAllTags] = useState(false);
  const sentinel = useRef<HTMLDivElement | null>(null);

  useEffect(() => setSearchInput(q), [q]);

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const baseQuery = useCallback(
    (from: number) => {
      let query = (supabase.from("directory_profiles" as any) as any)
        .select("*")
        .eq("kind", kind)
        .eq("is_published", true)
        .or(directoryVisibilityOr())
        .order("is_featured", { ascending: false })
        .order("is_manual", { ascending: false })
        .order("created_at", { ascending: false })
        .range(from, from + PAGE_SIZE - 1);
      if (county) query = query.eq("county", county);
      if (tag) query = query.contains("tags", [tag]);
      if (q) query = query.or(`name.ilike.%${q}%,headline.ilike.%${q}%,organisation.ilike.%${q}%`);
      return query;
    },
    [kind, county, tag, q],
  );

  // reset on filter change
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setDone(false);
    setPage(0);
    (async () => {
      const { data } = await baseQuery(0);
      if (cancelled) return;
      const rows = (data || []) as DirectoryProfile[];
      setItems(rows);
      setDone(rows.length < PAGE_SIZE);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [baseQuery]);

  const loadMore = useCallback(async () => {
    if (loading || done) return;
    setLoading(true);
    const nextPage = page + 1;
    const { data } = await baseQuery(nextPage * PAGE_SIZE);
    const rows = (data || []) as DirectoryProfile[];
    setItems((prev) => [...prev, ...rows]);
    setPage(nextPage);
    if (rows.length < PAGE_SIZE) setDone(true);
    setLoading(false);
  }, [baseQuery, done, loading, page]);

  useEffect(() => {
    const node = sentinel.current;
    if (!node) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore();
      },
      { rootMargin: "600px" },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [loadMore]);

  const { data: total } = useQuery({
    queryKey: ["directory-count", kind],
    queryFn: async () => {
      const { count } = await (supabase.from("directory_profiles" as any) as any)
        .select("id", { count: "exact", head: true })
        .eq("kind", kind)
        .eq("is_published", true);
      return count || 0;
    },
    staleTime: 5 * 60 * 1000,
  });

  const jsonLd = useMemo(
    () => ({
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: [tag, kindNoun(kind).replace(/\b\w/, (c) => c.toUpperCase()), county ? `in ${county}` : "in Kenya"]
        .filter(Boolean)
        .join(" "),
      description: config.seoDescription,
      numberOfItems: items.length,
      itemListElement: items.slice(0, 20).map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: `https://www.kenyaadverts.com${config.path}/${p.slug}`,
        name: p.name,
      })),
    }),
    [items, config, county, tag, kind],
  );

  const seo = useMemo(
    () => directoryHubSeo({ kind, county, tag, q, total: total ?? items.length }),
    [kind, county, tag, q, total, items.length],
  );

  const narrowed = Boolean(county || tag || q);
  const topics = SERVICE_TOPICS.filter((t) => t.kinds.includes(kind)).slice(0, 4);

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title={seo.title}
        description={seo.description}
        keywords={seo.keywords}
        canonical={seo.canonical}
        robots={seo.robots}
        structuredData={jsonLd}
      />
      <Navbar />
      <main className="pb-16 md:pb-0">
        <PageHeader
          title={config.label}
          line={config.tagline}
          crumbs={[{ to: "/services", label: "Services" }]}
          image={DIRECTORY_PHOTOS[config.path]?.(900)}
        >
          <form
              className="flex flex-col gap-2 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                setParam("q", searchInput.trim());
              }}
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  aria-label="Search"
                  placeholder="Name or service"
                  className="h-12 w-full rounded-xl border border-border bg-background pl-10 pr-3 text-[15px] text-foreground outline-none focus:border-primary"
                />
              </div>
              <select
                value={county}
                aria-label="County"
                onChange={(e) => setParam("county", e.target.value)}
                className="h-12 rounded-xl border border-border bg-background px-3 text-[15px] text-foreground outline-none focus:border-primary sm:w-52"
              >
                <option value="">All counties</option>
                {KENYA_COUNTIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <button type="submit" className="h-12 rounded-xl bg-primary px-6 font-bold text-primary-foreground hover:bg-primary/90">
                Search
              </button>
            </form>
        </PageHeader>

        <div className="container-app py-6 md:py-9">
          <div className="mb-7 flex flex-col gap-4 md:flex-row md:items-start md:justify-between md:gap-10">
            <FilterPills
              label={config.tagsLabel}
              options={[
                { key: "", label: "All" },
                ...config.tagOptions.filter((t, n) => allTags || n < 8 || t === tag).map((t) => ({ key: t, label: t })),
                ...(config.tagOptions.length > 8 ? [{ key: MORE, label: allTags ? "Show fewer" : `${config.tagOptions.length - 8} more` }] : []),
              ]}
              value={tag}
              onChange={(key) => (key === MORE ? setAllTags((open) => !open) : setParam("tag", key))}
            />
            {items.length > 0 && (
              <Link to={`${config.path}/new`} className="inline-flex h-11 shrink-0 items-center gap-2 self-start rounded-xl bg-primary px-5 font-bold text-primary-foreground hover:bg-primary/90">
                <Plus className="h-4 w-4" aria-hidden="true" /> {config.ctaPost}
              </Link>
            )}
          </div>

          {items.length === 0 && !loading ? (
            <FirstListing
              title={narrowed ? "Nothing matches yet" : `Be the first in ${config.label}`}
              line={narrowed ? "Try another county or clear the search. Or add yours, and people searching for this will find you." : "People searching for this on Google and on KenyaAdvert will land on this page."}
              action={{ to: `${config.path}/new`, label: config.ctaPost }}
              points={["Free, and takes about two minutes", "Your own page with photos, prices and a map", "People call or WhatsApp you directly"]}
            >
              {narrowed && (
                <button type="button" onClick={() => setParams({}, { replace: true })} className="h-12 rounded-xl border border-border px-6 font-bold text-foreground hover:border-primary hover:text-primary">Clear filters</button>
              )}
            </FirstListing>
          ) : (
            <div className={gridClassFor(kind)}>
              {items.map((p) => <DirectoryCard key={p.id} profile={p} />)}
            </div>
          )}

          <div ref={sentinel} className="h-px" />
          {loading && (
            <div className="flex justify-center py-6">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            </div>
          )}

          {topics.length > 0 && (
            <section className="mt-10 md:mt-12">
              <SectionHeading title="Prices and what to ask first" note="Short guides, with sellers and providers for each one." />
              <ul className={`grid gap-5 ${topics.length > 2 ? "sm:grid-cols-2 lg:grid-cols-4" : "lg:grid-cols-2"}`}>
                {topics.map((t) => (
                  <li key={t.slug}>
                    <Link to={servicePath(t.slug)} className={`group ${topics.length > 2 ? "block" : "grid grid-cols-[2fr_3fr] items-center gap-5"}`}>
                      <span className="block overflow-hidden rounded-2xl bg-muted">
                        <img src={t.image.replace("w=1200", "w=600")} alt="" loading="lazy" width={600} height={400} className="aspect-[3/2] w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                      </span>
                      <span className="block"><span className={`block font-heading text-lg font-bold leading-tight text-foreground group-hover:text-primary ${topics.length > 2 ? "mt-3" : "md:text-xl"}`}>{t.name}</span>
                      <span className="mt-1 line-clamp-3 text-[15px] leading-snug text-muted-foreground">{t.priceGuide}</span></span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <OtherServices except={config.path} />
      </main>
      <Footer />
    </div>
  );
};

export default DirectoryPage;
