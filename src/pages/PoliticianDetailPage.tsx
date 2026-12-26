import { useEffect, useMemo, useState } from "react";
import { useParams, Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import ShareButtons from "@/components/ShareButtons";
import { countyFromSlug, slugify } from "@/data/elections2027";
import politicians from "@/data/politicians.json";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import BoostPoliticianDialog from "@/components/politics/BoostPoliticianDialog";
import ClaimPoliticianDialog from "@/components/politics/ClaimPoliticianDialog";
import { buildPoliticianCampaignKeywords } from "@/lib/politician-seo";
import PoliticianPortrait from "@/components/politics/PoliticianPortrait";
import PoliticianContactCard from "@/components/politics/PoliticianContactCard";
import { getAccuratePoliticianProfile, politicianRoleLabel } from "@/lib/politician-profile";

const H2 = "font-heading text-[24px] font-bold tracking-tight text-foreground md:text-[30px]";
const allProfiles = (politicians as any[]).map(getAccuratePoliticianProfile);

const Timeline = ({ title, items }: { title: string; items: { head: string; sub: string; text?: string }[] }) => (
  <section>
    <h2 className={H2}>{title}</h2>
    <ul className="mt-2 max-w-2xl">
      {items.slice(0, 6).map((x, i) => (
        <li key={`${x.head}-${i}`} className="border-b border-border/70 py-4 last:border-b-0">
          <p className="font-semibold text-foreground">{x.head}</p>
          {x.sub && <p className="text-[15px] text-muted-foreground">{x.sub}</p>}
          {x.text && <p className="mt-1 text-[15px] text-muted-foreground">{x.text}</p>}
        </li>
      ))}
    </ul>
  </section>
);

const PoliticianDetailPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const [boostOpen, setBoostOpen] = useState(false);
  const [claimOpen, setClaimOpen] = useState(false);
  const [boostedUntil, setBoostedUntil] = useState<string | null>(null);

  const p = useMemo(() => allProfiles.find((x) => x.slug === slug) || null, [slug]);
  const county = p ? countyFromSlug(slugify(p.county || p.region || "")) : null;
  const profilePath = p ? `/politicians/${p.slug}` : "/politicians";
  const profileUrl = `https://www.kenyaadverts.com${profilePath}`;
  const isCurrentlyBoosted = boostedUntil && new Date(boostedUntil) > new Date();

  useEffect(() => {
    const loadBoostStatus = async () => {
      if (!p) return;
      const { data } = await supabase
        .from("banner_campaigns" as any)
        .select("promoted_until")
        .eq("category", "politician")
        .eq("target_url", profileUrl)
        .eq("status", "active")
        .order("promoted_until", { ascending: false, nullsFirst: false })
        .limit(1)
        .maybeSingle();
      setBoostedUntil((data as any)?.promoted_until || null);
    };
    loadBoostStatus();
  }, [p, profileUrl]);

  // Auto-open the dialog the user originally clicked, after they return from login.
  useEffect(() => {
    const action = searchParams.get("action");
    if (!action) return;
    if (action === "boost") setBoostOpen(true);
    if (action === "claim" && user) setClaimOpen(true);
    // Strip the param so refresh doesn't re-open.
    const next = new URLSearchParams(searchParams);
    next.delete("action");
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (!p) return <Navigate to="/politicians" replace />;

  const positionLabel = politicianRoleLabel(p);
  const title = `${p.name} — ${positionLabel}${p.region ? `, ${p.region}` : ""} | KenyaAdverts`;
  const desc = `${p.name} political profile: ${positionLabel}${p.region ? `, ${p.region}` : ""}. Background, party and campaign updates.`.slice(0, 158);
  const canonical = `https://www.kenyaadverts.com/politicians/${p.slug}`;
  const campaignKeywords = buildPoliticianCampaignKeywords(p, 32);

  // Same place first, then same seat.
  const related = allProfiles
    .filter((x) => x.slug !== p.slug && (p.region ? x.region === p.region : x.position === p.position))
    .slice(0, 6);

  const openBoost = () => {
    // Boosting does NOT require login — the dialog handles guest payment via M-Pesa.
    setBoostOpen(true);
  };

  const openClaim = () => {
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent(`${profilePath}?action=claim`)}`);
      return;
    }
    setClaimOpen(true);
  };

  const handlePostCampaign = () => {
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent(`/politics/new?candidate=${p.slug}`)}`);
      return;
    }
    navigate(`/politics/new?candidate=${encodeURIComponent(p.slug)}&name=${encodeURIComponent(p.name)}&county=${encodeURIComponent(p.county || p.region || "")}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title={title}
        description={desc}
        canonical={canonical}
        keywords={campaignKeywords.join(", ")}
        structuredData={{
          "@context": "https://schema.org",
          "@type": "Person",
          name: p.name,
          jobTitle: p.position,
          affiliation: p.party_name,
          address: p.region ? { "@type": "PostalAddress", addressRegion: p.region, addressCountry: "KE" } : undefined,
          image: p.photo || undefined,
          url: canonical,
          description: desc,
        }}
      />
      <Navbar />

      <header className="border-b border-border/70 bg-card">
        <div className="container-app grid gap-6 py-6 md:grid-cols-[280px_1fr] md:gap-12 md:py-10">
          <div className="aspect-square w-40 overflow-hidden rounded-2xl bg-secondary md:aspect-[4/5] md:w-full">
            <PoliticianPortrait name={p.name} photo={p.photo} imageClassName="h-full w-full object-cover object-top" />
          </div>
          <div className="min-w-0 md:self-center">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
              <Link to="/politics" className="inline-flex min-h-9 items-center hover:text-primary hover:underline">Politics</Link>
              <span aria-hidden="true">/</span>
              <Link to={p.position ? `/politicians?position=${encodeURIComponent(p.position)}` : "/politicians"} className="inline-flex min-h-9 items-center hover:text-primary hover:underline">{p.position || "Politicians"}</Link>
            </nav>
            <h1 className="mt-1 text-balance font-heading text-[32px] font-bold leading-[1.08] tracking-tight text-foreground md:text-[52px]">{p.name}</h1>
            <p className="mt-3 text-lg text-foreground/85">{[p.position, p.region].filter(Boolean).join(", ")}</p>
            {p.party_name && <p className="text-lg text-muted-foreground">{p.party_name}</p>}
            {isCurrentlyBoosted && <p className="mt-2 text-sm font-semibold text-muted-foreground">Promoted</p>}
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" onClick={openClaim} className="h-12 rounded-xl bg-primary px-6 font-bold text-primary-foreground hover:bg-primary/90">This is me</button>
              <button type="button" onClick={handlePostCampaign} className="h-12 rounded-xl border border-border bg-card px-6 font-bold text-foreground hover:border-primary">Post a campaign</button>
              <button type="button" onClick={openBoost} className="h-12 rounded-xl border border-border bg-card px-6 font-bold text-foreground hover:border-primary">Promote this page</button>
            </div>
          </div>
        </div>
      </header>

      <main className="container-app py-8 md:py-14">
        <div className="grid gap-10 lg:grid-cols-[1fr_380px] lg:gap-16">
          <div className="min-w-0 space-y-10">
            {p.bio && (
              <section>
                <h2 className={H2}>About</h2>
                <p className="mt-3 max-w-2xl whitespace-pre-line text-[17px] leading-relaxed text-foreground/85">{p.bio}</p>
              </section>
            )}
            {p.experience?.length > 0 && <Timeline title="Work and public service" items={p.experience.map((x: any) => ({ head: x.position, sub: [x.organization, x.years].filter(Boolean).join(", "), text: x.description }))} />}
            {p.education?.length > 0 && <Timeline title="Education" items={p.education.map((x: any) => ({ head: x.degree || x.institution, sub: [x.degree && x.institution, x.years].filter(Boolean).join(", "), text: x.description }))} />}
            <section>
              <h2 className="mb-3 font-heading text-lg font-bold text-foreground">Share this profile</h2>
              <ShareButtons url={profileUrl} title={p.name} />
            </section>
          </div>
          <aside className="min-w-0 space-y-6">
            <div className="overflow-hidden rounded-2xl border border-border/70 bg-card"><PoliticianContactCard politicianName={p.name} politicianWebsite={p.website || null} /></div>
            {county && (
              <ul className="rounded-2xl border border-border/70 bg-card px-5">
                {[
                  { to: `/counties/${slugify(county)}`, label: `2027 seats in ${county}` },
                  { to: `/politicians?county=${encodeURIComponent(county)}`, label: `Politicians in ${county}` },
                  { to: `/search?county=${encodeURIComponent(county)}`, label: `Ads in ${county}` },
                ].map((l) => <li key={l.to} className="border-b border-border/70 last:border-b-0"><Link to={l.to} className="flex min-h-14 items-center font-semibold text-foreground hover:text-primary">{l.label}</Link></li>)}
              </ul>
            )}
          </aside>
        </div>

        {related.length > 0 && (
          <section className="mt-12 border-t border-border/70 pt-10 md:mt-16">
            <h2 className={H2}>{p.region ? `More from ${p.region}` : "More politicians"}</h2>
            <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-6">
              {related.map((r) => (
                <Link key={r.slug} to={`/politicians/${r.slug}`} className="group block">
                  <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-secondary"><PoliticianPortrait name={r.name} photo={r.photo} imageClassName="h-full w-full object-cover object-top" /></div>
                  <h3 className="mt-2.5 line-clamp-2 text-[15px] font-semibold leading-snug text-foreground group-hover:text-primary">{r.name}</h3>
                  <p className="line-clamp-1 text-sm text-muted-foreground">{[r.position, r.region].filter(Boolean).join(", ")}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <BoostPoliticianDialog
        open={boostOpen}
        onOpenChange={setBoostOpen}
        politician={p}
        onBoosted={(until) => setBoostedUntil(until)}
      />

      <ClaimPoliticianDialog
        open={claimOpen}
        onOpenChange={setClaimOpen}
        politician={p}
      />

      <Footer />
    </div>
  );
};

export default PoliticianDetailPage;
