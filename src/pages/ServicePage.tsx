import { useMemo } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Phone, ShieldCheck } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import EmptyState from "@/components/EmptyState";
import OtherServices from "@/components/OtherServices";
import PageHeader from "@/components/PageHeader";
import { optimizeImageUrl } from "@/lib/image-utils";
import SEOHead from "@/components/SEOHead";
import AdCard from "@/components/AdCard";
import { DirectoryCard } from "@/components/directory/DirectoryCard";
import NotFound from "@/pages/NotFound";
import { supabase } from "@/integrations/supabase/client";
import { mapDbAdToCard, type DbAd } from "@/lib/ad-mappers";
import { DIRECTORY_KINDS, KENYA_COUNTIES, directoryPath, type DirectoryProfile } from "@/lib/directory";
import { SERVICE_BY_SLUG, SERVICE_TOPICS, type ServiceTopic } from "@/lib/services";
import { adVisibilityOr } from "@/lib/aiVisibility";
import { directoryVisibilityOr } from "@/lib/aiVisibility";

const TOP_COUNTIES = ["Nairobi", "Mombasa", "Kisumu", "Nakuru", "Uasin Gishu", "Kiambu", "Machakos", "Kilifi"];

const useServiceAds = (topic: ServiceTopic, county: string) =>
  useQuery({
    queryKey: ["service-ads", topic.slug, county],
    queryFn: async () => {
      const filter = topic.keywords.map((k) => `title.ilike.%${k}%`).join(",");
      let q = supabase
        .from("ads")
        .select("*")
        .eq("status", "active")
        .or(adVisibilityOr())
        .eq("is_listed", true)
        .or(filter)
        .order("created_at", { ascending: false })
        .limit(24);
      if (county) q = q.eq("county", county);
      const { data } = await q;
      return ((data || []) as DbAd[]).map(mapDbAdToCard);
    },
    staleTime: 5 * 60 * 1000,
  });

const useServiceProfiles = (topic: ServiceTopic, county: string) =>
  useQuery({
    queryKey: ["service-profiles", topic.slug, county],
    queryFn: async () => {
      let q = (supabase.from("directory_profiles" as any) as any)
        .select("*")
        .in("kind", topic.kinds)
        .eq("is_published", true)
        .or(directoryVisibilityOr())
        .order("is_featured", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(18);
      if (county) q = q.eq("county", county);
      const { data } = await q;
      return (data || []) as DirectoryProfile[];
    },
    staleTime: 5 * 60 * 1000,
  });

const ServicePage = () => {
  const { slug = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const county = params.get("county") || "";
  const topic = SERVICE_BY_SLUG[slug];

  const { data: ads = [] } = useServiceAds(topic || SERVICE_TOPICS[0], county);
  const { data: profiles = [] } = useServiceProfiles(topic || SERVICE_TOPICS[0], county);

  const related = useMemo(
    () => (topic ? SERVICE_TOPICS.filter((s) => s.slug !== topic.slug && s.group === topic.group).slice(0, 6) : []),
    [topic],
  );

  if (!topic) return <NotFound />;

  const shortName = topic.name.split("(")[0].trim();

  const where = county ? ` in ${county}` : " in Kenya";
  const title = `${topic.name}${where} — Prices & Contacts`;
  const description = `${topic.name}${where}: compare providers, prices and photos, then call or WhatsApp directly. ${topic.priceGuide}`;
  const canonical = `https://www.kenyaadverts.com/services/${topic.slug}`;

  const setCounty = (value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set("county", value);
    else next.delete("county");
    setParams(next, { replace: true });
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-background">
      <SEOHead
        title={title.slice(0, 60)}
        description={description.slice(0, 158)}
        canonical={canonical}
        keywords={topic.keywords.join(", ")}
        ogImage={topic.image}
        structuredData={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: topic.name,
          serviceType: topic.group,
          areaServed: { "@type": "Country", name: "Kenya" },
          provider: { "@type": "Organization", name: "KenyaAdvert" },
          description: topic.intro.slice(0, 300),
          mainEntity: {
            "@type": "FAQPage",
            mainEntity: topic.faqs.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          },
        }}
      />
      <Navbar />

      <main className="pb-16 md:pb-0">
        <PageHeader
          title={`${shortName} in ${county || "Kenya"}`}
          here={shortName}
          line={topic.intro}
          crumbs={[{ to: "/services", label: "Services" }]}
          image={optimizeImageUrl(topic.image, 900, 675)}
        >
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setCounty("")}
                className={`rounded-full border px-4 py-2.5 text-sm font-semibold transition-colors ${
                  !county ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:border-primary/50"
                }`}
              >
                All Kenya
              </button>
              {TOP_COUNTIES.map((c) => (
                <button
                  key={c}
                  onClick={() => setCounty(c)}
                  className={`rounded-full border px-4 py-2.5 text-sm font-semibold transition-colors ${
                    county === c ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:border-primary/50"
                  }`}
                >
                  {c}
                </button>
              ))}
              <select
                aria-label="County"
                value={KENYA_COUNTIES.includes(county) ? county : ""}
                onChange={(e) => setCounty(e.target.value)}
                className="rounded-full border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground"
              >
                <option value="">More counties…</option>
                {KENYA_COUNTIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
        </PageHeader>

        {/* Providers from the directories */}
        <section className="container-app py-8 md:py-12">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <h2 className="font-heading text-[22px] font-bold tracking-tight text-foreground md:text-[28px]">Who offers this</h2>
            </div>
            <Link to={directoryPath(topic.kinds[0])} className="shrink-0 text-sm font-bold text-primary hover:underline">
              See directory
            </Link>
          </div>

          {profiles.length === 0 ? (
            <EmptyState
              title={`Nobody listed${county ? ` in ${county}` : ""} yet`}
              line="Offer this service? List yourself free and clients will call or WhatsApp you directly."
              action={{ to: `${DIRECTORY_KINDS[topic.kinds[0]].path}/new`, label: DIRECTORY_KINDS[topic.kinds[0]].ctaPost }}
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {profiles.map((p) => (
                <DirectoryCard key={p.id} profile={p} />
              ))}
            </div>
          )}
        </section>

        {/* Live classified ads for the same service */}
        {ads.length > 0 && (
          <section className="border-y border-border/60 bg-secondary/30 py-7">
            <div className="container-app">
              <h2 className="mb-5 font-heading text-[22px] font-bold tracking-tight text-foreground md:text-[28px]">Latest {shortName} adverts</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {ads.map((ad) => (
                  <AdCard key={ad.id} ad={ad} />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Price guide + FAQ */}
        <section className="container-app grid gap-6 py-8 lg:grid-cols-3">
          <div className="rounded-2xl border border-border bg-card p-5 lg:col-span-1">
            <h2 className="font-heading text-xl font-bold text-foreground">What it costs</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{topic.priceGuide}</p>
            <div className="mt-4 space-y-3 text-[15px] text-muted-foreground">
              <p className="flex items-start gap-2"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" /> Agree the price before the provider travels.</p>
              <p className="flex items-start gap-2"><Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /> Call first — a working phone number is the best trust signal.</p>
              <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /> Meet in a public or receptioned location where possible.</p>
            </div>
          </div>

          <div className="lg:col-span-2">
            <h2 className="font-heading text-[22px] font-bold tracking-tight text-foreground md:text-[28px]">Frequently asked questions</h2>
            <div className="mt-3 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
              {topic.faqs.map((f) => (
                <details key={f.q} className="group p-4">
                  <summary className="cursor-pointer list-none text-base font-semibold text-foreground">{f.q}</summary>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Related services */}
        {related.length > 0 && (
          <section className="container-app pb-10">
            <h2 className="mb-3 font-heading text-[22px] font-bold tracking-tight text-foreground md:text-[28px]">Related services</h2>
            <div className="flex flex-wrap gap-2">
              {related.map((s) => (
                <Link
                  key={s.slug}
                  to={`/services/${s.slug}`}
                  className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:border-primary/50 hover:text-primary"
                >
                  {s.name}
                </Link>
              ))}
            </div>
          </section>
        )}
        <OtherServices except={DIRECTORY_KINDS[topic.kinds[0]].path} title="More directories" />
      </main>
      <Footer />
    </div>
  );
};

export default ServicePage;
