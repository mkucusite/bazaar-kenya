import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import EmptyState from "@/components/EmptyState";
import PageHeader from "@/components/PageHeader";
import PoliticianPortrait from "@/components/politics/PoliticianPortrait";
import NotFound from "@/pages/NotFound";
import { supabase } from "@/integrations/supabase/client";
import {
  POSITION_LABEL, ALL_POSITIONS,
  Position, slugify, countyFromSlug, getAspirants, countySeo,
} from "@/data/elections2027";
import { ArrowRight } from "lucide-react";

const SITE = "https://www.kenyaadverts.com";

type RegisteredAspirant = {
  id: string;
  slug: string | null;
  business_name: string;
  party_name: string | null;
  party_color: string | null;
  county: string | null;
  running_position: string | null;
  banner_image: string | null;
  slogan: string | null;
};

const POSITION_MAP_FROM_DB: Record<string, Position> = {
  "governor": "governor",
  "senator": "senator",
  "woman representative": "women-rep",
  "women representative": "women-rep",
  "women rep": "women-rep",
  "member of parliament": "mp",
  "mp": "mp",
  "member of county assembly (mca)": "mca",
  "member of county assembly": "mca",
  "ward representative": "mca",
  "mca": "mca",
};

const POLITICS = { to: "/politics", label: "Politics" };

/** One person in a seat: photo or initials, name, party. */
const PersonRow = ({ to, name, photo, line, note }: { to: string; name: string; photo?: string | null; line: string; note?: string | null }) => (
  <li>
    <Link to={to} className="group flex min-h-20 items-center gap-4 border-b border-border/70 py-4">
      <span className="h-14 w-14 shrink-0 overflow-hidden rounded-xl [&_span]:!text-lg"><PoliticianPortrait name={name} photo={photo} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] font-semibold leading-snug text-foreground group-hover:text-primary">{name}</span>
        <span className="block text-[15px] text-muted-foreground">{line}</span>
        {note && <span className="mt-0.5 line-clamp-2 block text-sm text-muted-foreground">{note}</span>}
      </span>
    </Link>
  </li>
);

const normalizePos = (v?: string | null): Position | null => {
  if (!v) return null;
  return POSITION_MAP_FROM_DB[v.toLowerCase().trim()] || null;
};

export const useRegisteredAspirants = (county?: string, position?: Position) => {
  const [rows, setRows] = useState<RegisteredAspirant[]>([]);
  useEffect(() => {
    let active = true;
    (async () => {
      let q = supabase
        .from("banner_campaigns")
        .select("id, slug, business_name, party_name, party_color, county, running_position, banner_image, slogan")
        .eq("category", "politician")
        .eq("status", "active")
        .eq("is_hidden_by_report", false)
        .limit(2000);
      if (county) q = q.ilike("county", county);
      const { data } = await q;
      if (!active) return;
      const filtered = (data || []).filter((r: any) => !position || normalizePos(r.running_position) === position);
      setRows(filtered as RegisteredAspirant[]);
    })();
    return () => { active = false; };
  }, [county, position]);
  return rows;
};

const breadcrumbSchema = (items: Array<{ name: string; item: string }>) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((it, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: it.name,
    item: it.item,
  })),
});

const OtherSeats = ({ county, except }: { county: string; except?: Position }) => (
  <nav aria-label={`Other seats in ${county}`} className="mt-12 border-t border-border/70 pt-7">
    <h2 className="font-heading text-xl font-bold text-foreground">Other seats in {county}</h2>
    <div className="mt-3 flex flex-wrap gap-2">
      {ALL_POSITIONS.filter((p) => p !== except).map((p) => (
        <Link key={p} to={`/seats/${slugify(county)}/${p}`} className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-5 text-sm font-semibold text-foreground hover:border-primary">{POSITION_LABEL[p]}</Link>
      ))}
    </div>
  </nav>
);

// ---------------- Seat page ----------------
export const SeatPage = () => {
  const { county: countySlug, position } = useParams<{ county: string; position: Position }>();
  const county = countySlug ? countyFromSlug(countySlug) : null;
  const pos = position && (ALL_POSITIONS as string[]).includes(position) ? (position as Position) : null;
  const registered = useRegisteredAspirants(county || undefined, pos || undefined);

  if (!county || !pos) return <NotFound />;

  const seeded = getAspirants(county, pos);
  const label = POSITION_LABEL[pos];
  const allCandidates = [
    ...seeded.map((a) => ({ name: a.name, url: `${SITE}/candidates/${slugify(county)}/${pos}/${slugify(a.name)}` })),
    ...registered.map((r) => ({ name: r.business_name, url: `${SITE}/politics/${r.slug || r.id}` })),
  ];
  const allNames = allCandidates.map((c) => c.name);
  const canonical = typeof window !== "undefined" ? window.location.href : `${SITE}/seats/${slugify(county)}/${pos}`;
  const title = `${county} ${label} Candidates 2027 | KenyaAdvert`;
  const desc = `All declared ${county} ${label.toLowerCase()} candidates for Kenya's 2027 elections${allNames.length ? `: ${allNames.slice(0, 5).join(", ")}` : ""}. Explore profiles, parties, and campaign adverts for ${county} ${label} on KenyaAdvert.`;
  const seoParagraph = countySeo(county, pos, allNames);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ItemList",
        name: `${county} ${label} Candidates 2027`,
        description: `All candidates vying for ${county} ${label.toLowerCase()} in Kenya 2027 elections`,
        url: canonical,
        numberOfItems: allCandidates.length,
        itemListElement: allCandidates.map((c, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: c.name,
          url: c.url,
        })),
      },
      breadcrumbSchema([
        { name: "Home", item: SITE },
        { name: "Politics", item: `${SITE}/politics` },
        { name: county, item: `${SITE}/counties/${slugify(county)}` },
        { name: label, item: canonical },
      ]),
    ],
  };

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title={title} description={desc} canonical={canonical} structuredData={structuredData} keywords={`${county} ${label} 2027, ${county} ${label} candidates, ${county} ${label} aspirants, ${label} ${county} 2027`} />
      <Navbar />
      <PageHeader
        title={`${county} ${label} race 2027`}
        here={label}
        line={seoParagraph}
        crumbs={[POLITICS, { to: `/counties/${slugify(county)}`, label: county }]}
        action={{ to: "/politics/new", label: "Post your campaign" }}
      />
      <main className="container-app py-8 md:py-12">
        {allNames.length === 0 ? (
          <EmptyState title="Nobody listed for this seat yet" line={`Running for ${county} ${label}? Be the first name voters see here.`} action={{ to: "/politics/new", label: "Post your campaign" }} />
        ) : (
          <ul className="grid gap-x-12 md:grid-cols-2">
            {registered.map((r) => (
              <PersonRow key={r.id} to={`/politics/${r.slug || r.id}`} name={r.business_name} photo={r.banner_image} line={r.party_name || "Independent"} note={r.slogan} />
            ))}
            {seeded.map((a) => (
              <PersonRow key={a.name} to={`/candidates/${slugify(county)}/${pos}/${slugify(a.name)}`} name={a.name} line={`${a.party}${a.incumbent ? ", current holder" : ""}`} note={a.note || a.bio} />
            ))}
          </ul>
        )}
        <OtherSeats county={county} except={pos} />
      </main>
      <Footer />
    </div>
  );
};

// ---------------- Candidate page ----------------
export const CandidatePage = () => {
  const { county: countySlug, position, slug } = useParams<{ county: string; position: Position; slug: string }>();
  const county = countySlug ? countyFromSlug(countySlug) : null;
  const pos = position && (ALL_POSITIONS as string[]).includes(position) ? (position as Position) : null;
  if (!county || !pos || !slug) return <NotFound />;
  const aspirant = getAspirants(county, pos).find((a) => slugify(a.name) === slug);
  const label = POSITION_LABEL[pos];
  const name = aspirant?.name || slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const canonical = typeof window !== "undefined" ? window.location.href : `${SITE}/candidates/${slugify(county)}/${pos}/${slug}`;
  const title = `${name} — ${label} Candidate ${county} 2027 | KenyaAdvert`;
  const desc = `${name} is vying for ${county} ${label.toLowerCase()} in Kenya's 2027 general elections. View their campaign advert, party, and manifesto on KenyaAdvert.`;

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        name,
        url: canonical,
        affiliation: aspirant?.party ? { "@type": "Organization", name: aspirant.party } : undefined,
        description: aspirant?.bio || desc,
      },
      breadcrumbSchema([
        { name: "Home", item: SITE },
        { name: "Politics", item: `${SITE}/politics` },
        { name: county, item: `${SITE}/counties/${slugify(county)}` },
        { name: label, item: `${SITE}/seats/${slugify(county)}/${pos}` },
        { name, item: canonical },
      ]),
    ],
  };

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title={title} description={desc} canonical={canonical} structuredData={structuredData} keywords={`${name} ${county} 2027, ${name} ${label}, ${name} vying ${county}, ${name} ${aspirant?.party || ""} 2027`} />
      <Navbar />
      <PageHeader
        title={name}
        line={`${label}, ${county} County. ${aspirant?.party || "Independent"}${aspirant?.incumbent ? ", current holder of the seat" : ""}.`}
        crumbs={[POLITICS, { to: `/counties/${slugify(county)}`, label: county }, { to: `/seats/${slugify(county)}/${pos}`, label }]}
      />
      <main className="container-app py-8 md:py-12">
        <div className="max-w-2xl">
          {aspirant?.bio && <p className="text-[17px] leading-relaxed text-foreground">{aspirant.bio}</p>}
          <div className="mt-8 rounded-2xl bg-secondary p-6">
            <h2 className="font-heading text-xl font-bold text-foreground">Is this you, or your candidate?</h2>
            <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">Post a campaign page with a photo, promises and contacts.</p>
            <Link to="/politics/new" className="mt-4 inline-flex h-12 items-center rounded-xl bg-primary px-6 font-bold text-primary-foreground hover:bg-primary/90">Post your campaign</Link>
          </div>
        </div>
        <OtherSeats county={county} />
      </main>
      <Footer />
    </div>
  );
};

// ---------------- County hub ----------------
export const CountyHubPage = () => {
  const { county: countySlug } = useParams<{ county: string }>();
  const county = countySlug ? countyFromSlug(countySlug) : null;
  const registered = useRegisteredAspirants(county || undefined);

  if (!county) return <NotFound />;

  const canonical = typeof window !== "undefined" ? window.location.href : `${SITE}/counties/${slugify(county)}`;
  const title = `Ads in ${county} County | KenyaAdvert`;
  const desc = `Browse all ads, services, and 2027 election candidates in ${county} County. View campaign adverts and local marketplace deals on KenyaAdvert.`;

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: `${county} County Election Candidates 2027`,
        description: `All ${county} candidates for the 2027 Kenya general elections`,
        url: canonical,
      },
      breadcrumbSchema([
        { name: "Home", item: SITE },
        { name: "Politics", item: `${SITE}/politics` },
        { name: county, item: canonical },
      ]),
    ],
  };

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title={title} description={desc} canonical={canonical} structuredData={structuredData} keywords={`${county} 2027 elections, ${county} aspirants, ${county} governor candidates, ${county} MCA candidates`} />
      <Navbar />
      <PageHeader
        title={`${county} County`}
        line={`Who is in the 2027 race in ${county}, seat by seat.`}
        crumbs={[POLITICS]}
        action={{ to: "/politics/new", label: "Post your campaign" }}
      />
      <main className="container-app py-8 md:py-12">
        <ul className="border-t border-border/70">
          {ALL_POSITIONS.map((p) => {
            const names = [
              ...registered.filter((r) => normalizePos(r.running_position) === p).map((r) => r.business_name),
              ...getAspirants(county, p).map((s) => s.name),
            ];
            return (
              <li key={p}>
                <Link to={`/seats/${slugify(county)}/${p}`} className="group flex min-h-20 items-center gap-4 border-b border-border/70 py-4 hover:text-primary">
                  <span className="min-w-0 flex-1 md:grid md:grid-cols-[280px_1fr] md:items-center md:gap-8">
                    <span className="block font-heading text-xl font-semibold md:text-2xl">{POSITION_LABEL[p]}</span>
                    <span className="mt-0.5 line-clamp-2 block text-[15px] text-muted-foreground md:mt-0">{names.length ? names.join(", ") : "Nobody listed yet"}</span>
                  </span>
                  <ArrowRight className="h-5 w-5 shrink-0 opacity-50" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to={`/politicians?county=${encodeURIComponent(county)}`} className="inline-flex h-12 items-center rounded-xl border border-border bg-card px-5 font-bold text-foreground hover:border-primary">All {county} politicians</Link>
          <Link to={`/search?county=${encodeURIComponent(county)}`} className="inline-flex h-12 items-center rounded-xl border border-border bg-card px-5 font-bold text-foreground hover:border-primary">Ads in {county}</Link>
        </div>
      </main>
      <Footer />
    </div>
  );
};
