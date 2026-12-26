import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";
import FirstListing from "@/components/FirstListing";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import PageHeader from "@/components/PageHeader";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { COUNTIES, slugify } from "@/data/elections2027";
import politicians from "@/data/politicians.json";
import { supabase } from "@/integrations/supabase/client";
import { promotedFirst } from "@/lib/promotion";
import { optimizeImageUrl } from "@/lib/image-utils";
import { SEATS, normalisePosition } from "@/lib/politician-profile";

type Party = {
  id: string;
  name: string;
  slug: string;
  abbreviation: string | null;
  color: string | null;
  logo_url: string | null;
  description: string | null;
  website: string | null;
  is_verified: boolean;
};

type Candidate = {
  id: string;
  slug: string | null;
  business_name: string;
  banner_image: string;
  running_position: string | null;
  party_name: string | null;
  party_color: string | null;
  candidate_number: string | null;
  slogan: string | null;
  description?: string | null;
  manifesto_points?: string[] | null;
  likes_count?: number;
  votes_count?: number;
  promoted_until?: string | null;
  promotion_amount?: number | null;
  country?: string | null;
  county?: string | null;
};

const SEAT_LABELS: Record<string, string> = {
  President: "President", Governor: "Governors", Senator: "Senators", "Woman Rep": "Woman reps", MP: "MPs", MCA: "MCAs",
};

const seatCount = (politicians as { position?: string }[]).reduce<Record<string, number>>((acc, p) => {
  const seat = normalisePosition(p.position);
  acc[seat] = (acc[seat] || 0) + 1;
  return acc;
}, {});

const H2 = "font-heading text-[24px] font-bold tracking-tight text-foreground md:text-[32px]";

const PoliticsPage = () => {
  const { user } = useAuth();
  const [parties, setParties] = useState<Party[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [registerOpen, setRegisterOpen] = useState(false);

  useEffect(() => {
    (async () => {
      const [{ data: pData }, { data: cData }] = await Promise.all([
        supabase.from("political_parties" as any).select("*").order("name"),
        supabase
          .from("banner_campaigns" as any)
          .select("id, slug, business_name, banner_image, description, running_position, party_name, party_color, candidate_number, slogan, manifesto_points, likes_count, votes_count, promoted_until, promotion_amount, country, county")
          .eq("category", "politician")
          .eq("status", "active")
          .order("promoted_until", { ascending: false, nullsFirst: false })
          .order("likes_count", { ascending: false })
          .limit(60),
      ]);
      setParties((pData as any) || []);
      setCandidates(promotedFirst(((cData as any) || []) as Candidate[], (a, b) => (b.likes_count || 0) - (a.likes_count || 0)));
      setLoading(false);
    })();
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="Politics Kenya — Aspirants, Parties & Campaigns"
        description={`Politics in Kenya: 2027 seats by county, ${parties.length} political parties, campaign banners and leader profiles across all 47 counties.`}
        canonical="https://www.kenyaadverts.com/politics"
        structuredData={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "CollectionPage",
              name: "Politics Kenya",
              description: "Kenyan political parties and aspirants directory",
              url: "https://www.kenyaadverts.com/politics",
            },
            {
              "@type": "ItemList",
              name: "Registered Political Parties",
              numberOfItems: parties.length,
              itemListElement: parties.slice(0, 50).map((p, i) => ({
                "@type": "ListItem",
                position: i + 1,
                item: {
                  "@type": "Organization",
                  name: p.name,
                  alternateName: p.abbreviation || undefined,
                  url: `https://www.kenyaadverts.com/politics#${p.slug}`,
                  logo: p.logo_url || undefined,
                  description: p.description || undefined,
                  sameAs: p.website ? [p.website] : undefined,
                },
              })),
            },
          ],
        }}
      />
      <Navbar />
      <PageHeader
        title="Politics in Kenya"
        here="Politics"
        line="The 2027 race: who is running, for which seat, and for which party."
        action={{ to: "/politics/new", label: "Post your campaign" }}
      />

      <main>
        <section className="bg-brand-deep text-white">
          <div className="container-app py-10 md:py-14">
            <h2 className="font-heading text-[24px] font-bold tracking-tight md:text-[32px]">Pick a seat</h2>
            <ul className="mt-5 grid grid-cols-2 gap-x-8 border-t border-white/15 md:grid-cols-3">
              {SEATS.map((seat) => (
                <li key={seat}>
                  <Link to={`/politicians?position=${encodeURIComponent(seat)}`} className="group flex min-h-16 items-center justify-between border-b border-white/15 py-3 hover:text-gold">
                    <span className="font-heading text-lg font-semibold md:text-2xl">{SEAT_LABELS[seat]}</span>
                    <span className="text-[15px] text-white/70">{seatCount[seat] || 0}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link to="/politicians" className="mt-6 inline-flex min-h-11 items-center gap-2 font-bold hover:text-gold">
              Search all {politicians.length.toLocaleString()} profiles <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="container-app py-10 md:py-16">
          <h2 className={H2}>Campaign banners</h2>
          <div className="mt-6">
            {loading ? (
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
            ) : candidates.length === 0 ? (
              <FirstListing title="Running in 2027?" line="Put up your poster, your promises and your contacts on one page that supporters can share." action={{ to: "/politics/new", label: "Post your campaign" }} points={["Your own page with photos and a slogan","Your promises, listed clearly","Contacts supporters can call"]} />
            ) : (
              <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:gap-x-5 lg:grid-cols-4">
                {candidates.map((c) => <CandidateCard key={c.id} c={c} />)}
              </div>
            )}
          </div>
        </section>

        <section className="border-t border-border/70 bg-card">
          <div className="container-app py-10 md:py-16">
            <h2 className={H2}>Your county</h2>
            <ul className="mt-5 columns-2 gap-x-8 sm:columns-3 lg:columns-5">
              {[...COUNTIES].sort().map((c) => (
                <li key={c} className="break-inside-avoid"><Link to={`/counties/${slugify(c)}`} className="flex min-h-11 items-center text-[15px] font-medium text-foreground hover:text-primary hover:underline">{c}</Link></li>
              ))}
            </ul>
          </div>
        </section>

        <section className="container-app py-10 md:py-16">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className={H2}>Political parties</h2>
            {user ? (
              <button type="button" onClick={() => setRegisterOpen(true)} className="inline-flex min-h-11 items-center font-bold text-primary hover:underline">Add a party</button>
            ) : (
              <Link to="/login?redirect=%2Fpolitics" className="inline-flex min-h-11 items-center font-bold text-primary hover:underline">Sign in to add a party</Link>
            )}
          </div>
          <ul className="mt-5 grid gap-x-10 md:grid-cols-2 lg:grid-cols-3">
            {parties.map((party) => <PartyRow key={party.id} party={party} />)}
          </ul>
        </section>
      </main>

      <RegisterPartyDialog open={registerOpen} onOpenChange={setRegisterOpen} onCreated={(p) => setParties((prev) => [...prev, p])} />
      <Footer />
    </div>
  );
};

const CandidateCard = ({ c }: { c: Candidate }) => (
  <Link to={`/politics/${c.slug || c.id}`} className="group block">
    <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-secondary">
      <img src={optimizeImageUrl(c.banner_image, 700)} alt="" loading="lazy" className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]" />
    </div>
    <h3 className="mt-3 line-clamp-2 font-heading text-lg font-semibold leading-snug text-foreground group-hover:text-primary">{c.business_name}</h3>
    <p className="line-clamp-1 text-[15px] text-foreground/80">{[c.running_position, c.county].filter(Boolean).join(", ")}</p>
    <p className="line-clamp-1 text-sm text-muted-foreground">{c.party_name || "Independent"}</p>
  </Link>
);

const PartyRow = ({ party }: { party: Party }) => (
  <li id={party.slug} className="flex min-h-[72px] items-center gap-3 border-b border-border/70 py-3">
    <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl text-sm font-bold text-white" style={{ background: party.color || "hsl(var(--primary))" }}>
      {party.logo_url ? <img src={party.logo_url} alt="" className="h-full w-full object-cover" loading="lazy" /> : (party.abbreviation || party.name).slice(0, 3).toUpperCase()}
    </span>
    <span className="min-w-0 flex-1">
      <span className="line-clamp-2 text-[15px] font-semibold leading-snug text-foreground">{party.name}</span>
      {party.abbreviation && <span className="block text-sm text-muted-foreground">{party.abbreviation}</span>}
    </span>
    {party.website && (
      <a href={party.website} target="_blank" rel="noopener noreferrer nofollow" aria-label={`${party.name} website`} className="flex h-11 w-11 shrink-0 items-center justify-center text-muted-foreground hover:text-primary"><ExternalLink className="h-4 w-4" /></a>
    )}
  </li>
);

const RegisterPartyDialog = ({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (v: boolean) => void; onCreated: (p: Party) => void }) => {
  const [form, setForm] = useState({
    name: "",
    abbreviation: "",
    color: "#1B5E20",
    description: "",
    website: "",
    headquarters: "",
    founded_year: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (!form.name.trim()) { toast.error("Party name is required"); return; }
    setSubmitting(true);
    const { data: auth } = await supabase.auth.getUser();
    const payload: any = {
      name: form.name.trim(),
      abbreviation: form.abbreviation.trim() || null,
      color: form.color,
      description: form.description.trim() || null,
      website: form.website.trim() || null,
      headquarters: form.headquarters.trim() || null,
      founded_year: form.founded_year ? Number(form.founded_year) : null,
      created_by: auth?.user?.id ?? null,
    };
    const { data, error } = await supabase.from("political_parties" as any).insert(payload).select().single();
    setSubmitting(false);
    if (error) {
      if (error.code === "23505") toast.error("A party with this name already exists");
      else toast.error(error.message || "Could not register party");
      return;
    }
    toast.success("Party registered!");
    onCreated(data as any);
    setForm({ name: "", abbreviation: "", color: "#1B5E20", description: "", website: "", headquarters: "", founded_year: "" });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Register your political party</DialogTitle>
          <DialogDescription>Free listing. Verified parties get a badge after admin review.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Party name *</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Wakenya United" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Abbreviation</Label>
              <Input value={form.abbreviation} onChange={(e) => setForm({ ...form, abbreviation: e.target.value })} placeholder="WU" />
            </div>
            <div>
              <Label>Party color</Label>
              <div className="flex items-center gap-2">
                <input type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} className="h-10 w-14 rounded border border-input cursor-pointer" />
                <Input value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} className="flex-1 font-mono text-xs" />
              </div>
            </div>
          </div>
          <div>
            <Label>Description</Label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What does your party stand for?" rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Website</Label>
              <Input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://..." />
            </div>
            <div>
              <Label>Founded year</Label>
              <Input type="number" value={form.founded_year} onChange={(e) => setForm({ ...form, founded_year: e.target.value })} placeholder="2020" />
            </div>
          </div>
          <div>
            <Label>Headquarters</Label>
            <Input value={form.headquarters} onChange={(e) => setForm({ ...form, headquarters: e.target.value })} placeholder="Nairobi" />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={submitting}>Cancel</Button>
          <Button onClick={submit} disabled={submitting}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Register party"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PoliticsPage;
