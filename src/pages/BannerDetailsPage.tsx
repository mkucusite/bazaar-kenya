import { useEffect, useState } from "react";
import { useParams, Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import EmptyState from "@/components/EmptyState";
import ShareButtons from "@/components/ShareButtons";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ExternalLink, Flag, Heart, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { optimizeImageUrl } from "@/lib/image-utils";
import ReportDialog from "@/components/ReportDialog";
import BoostBannerDialog from "@/components/BoostBannerDialog";
import { RichText } from "@/components/ui/rich-text";

type BannerRow = {
  id: string;
  slug: string | null;
  banner_image: string;
  business_name: string;
  description: string | null;
  category: string | null;
  target_url: string;
  votes_count: number;
  is_voting_enabled: boolean;
  clicks: number;
  impressions: number;
  likes_count?: number;
  gallery_images?: string[] | null;
  running_position?: string | null;
  party_name?: string | null;
  party_color?: string | null;
  candidate_number?: string | null;
  slogan?: string | null;
  manifesto_points?: string[] | null;
  user_id?: string | null;
  status?: string | null;
  county?: string | null;
};

function getVoterId(): string {
  const k = "ka_voter_id";
  let v = localStorage.getItem(k);
  if (!v) { v = crypto.randomUUID(); localStorage.setItem(k, v); }
  return v;
}

const BannerDetailsPage = () => {
  const { slug } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [banner, setBanner] = useState<BannerRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [liked, setLiked] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [reportOpen, setReportOpen] = useState(false);
  const [boostOpen, setBoostOpen] = useState(false);

  const toggleLike = async () => {
    if (!banner) return;
    const liker = getVoterId();
    const { data, error } = await supabase.rpc("toggle_banner_like", { target_banner_id: banner.id, liker } as any);
    if (error) { toast.error("Could not like"); return; }
    const r = data as any;
    setLiked(!!r?.liked);
    setBanner({ ...banner, likes_count: r?.count ?? banner.likes_count });
  };

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      let { data } = await supabase.from("banner_campaigns" as any).select("*").eq("slug", slug).maybeSingle();
      if (!data) { const r = await supabase.from("banner_campaigns" as any).select("*").eq("id", slug).maybeSingle(); data = r.data; }
      if (mounted) {
        setBanner(data as any);
        setLoading(false);
        if (data) {
          const isPol = (data as any).category === "politician";
          const onBannersPath = location.pathname.startsWith("/banners/");
          const onPoliticsPath = location.pathname.startsWith("/politics/");
          if (isPol && onBannersPath) { navigate(`/politics/${(data as any).slug || (data as any).id}`, { replace: true }); return; }
          if (!isPol && onPoliticsPath) { navigate(`/banners/${(data as any).slug || (data as any).id}`, { replace: true }); return; }
          supabase.rpc("increment_banner_impressions", { campaign_id: (data as any).id } as any);
          supabase.rpc("bump_banner_engagement" as any, { target_banner_id: (data as any).id } as any);
          const voterId = getVoterId();
          const { data: existingLike } = await supabase.from("banner_likes" as any).select("id").eq("banner_id", (data as any).id).eq("liker_identifier", voterId).maybeSingle();
          if (existingLike) setLiked(true);
        }
      }
    };
    load();
    return () => { mounted = false; };
  }, [slug]);

  const handleClick = () => { if (banner) supabase.rpc("increment_banner_clicks", { campaign_id: banner.id } as any); };

  if (loading) return <div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (!banner) return (
    <div className="min-h-screen bg-background"><Navbar />
      <main className="container-app py-16"><EmptyState title="This banner is no longer up" line="It may have ended or been taken down." action={{ to: "/banners", label: "See other banners" }} /></main><Footer /></div>
  );

  const meta = CATEGORY_META[banner.category || "business"] ?? CATEGORY_META.business;
  const isPolitician = banner.category === "politician";
  const bannerImages = (banner.gallery_images && banner.gallery_images.length > 0) ? banner.gallery_images : [banner.banner_image];
  const activeImage = bannerImages[currentImageIndex] || bannerImages[0] || banner.banner_image;
  const manifesto: string[] = Array.isArray(banner.manifesto_points) ? banner.manifesto_points : [];
  const hasExternalLink = !!banner.target_url && !/kenyaadverts\.com\/?(banners|politics)?\/?$/.test(banner.target_url);
  const urlPath = isPolitician ? "politics" : "banners";
  const detailUrl = `https://www.kenyaadverts.com/${urlPath}/${banner.slug || banner.id}`;

  const jsonLd: any = {
    "@context": "https://schema.org",
    "@type": isPolitician ? "Person" : "Organization",
    name: banner.business_name,
    description: banner.description || `${banner.business_name} on KenyaAdvert`,
    image: banner.banner_image,
    url: detailUrl,
  };
  if (isPolitician) {
    if (banner.running_position) jsonLd.jobTitle = `Aspirant — ${banner.running_position}`;
    if (banner.party_name) jsonLd.affiliation = { "@type": "Organization", name: banner.party_name };
    jsonLd.nationality = "Kenyan";
  }

  const seoTitle = isPolitician
    ? `${banner.business_name}${banner.running_position ? ` — ${banner.running_position}` : ""}${banner.county ? `, ${banner.county}` : ""}${banner.party_name ? ` (${banner.party_name})` : ""}`
    : `${banner.business_name} — ${meta.label}${banner.county ? ` in ${banner.county}` : ""}`;
  const buildPoliticianDesc = () => {
    const parts: string[] = [];
    parts.push(`${banner.business_name}`);
    if (banner.running_position) parts.push(`is running for ${banner.running_position}`);
    if (banner.county) parts.push(`in ${banner.county} County, Kenya`);
    if (banner.party_name) parts.push(`on the ${banner.party_name} party ticket`);
    let lead = parts.join(" ").replace(/\s+/g, " ").trim() + ".";
    if (banner.slogan) lead += ` Slogan: "${banner.slogan}".`;
    const manifesto = Array.isArray(banner.manifesto_points) && banner.manifesto_points.length
      ? ` Key pledges: ${banner.manifesto_points.slice(0, 3).join("; ")}.`
      : "";
    const tail = banner.description ? ` ${String(banner.description).replace(/<[^>]*>/g, " ").trim()}` : "";
    return `${lead}${manifesto}${tail} View and share on KenyaAdvert.`.replace(/\s+/g, " ").trim();
  };
  const buildBusinessDesc = () => {
    const loc = banner.county ? ` in ${banner.county}, Kenya` : " in Kenya";
    const base = banner.description
      ? String(banner.description).replace(/<[^>]*>/g, " ").trim()
      : `${banner.business_name} — ${meta.label.toLowerCase()}${loc}. Discover services, browse the gallery, contact directly or visit the website.`;
    return `${base} See it on KenyaAdvert.`.replace(/\s+/g, " ").trim();
  };
  const seoDesc = (isPolitician ? buildPoliticianDesc() : buildBusinessDesc()).slice(0, 300);

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title={seoTitle} description={seoDesc} canonical={detailUrl} ogImage={banner.banner_image} structuredData={jsonLd} />
      <Navbar />

      <main className="container-app py-5 md:py-10">
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
          <Link to={isPolitician ? "/politics" : "/banners"} className="inline-flex min-h-9 items-center hover:text-primary hover:underline">{isPolitician ? "Politics" : "Banner adverts"}</Link>
        </nav>
        <div className="mt-2 grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          <div className="min-w-0 lg:sticky lg:top-32 lg:self-start">
            <button type="button" onClick={() => setLightboxOpen(true)} aria-label="Open the full picture" className="block w-full overflow-hidden rounded-2xl bg-secondary">
              <img src={optimizeImageUrl(activeImage, 1400)} alt={banner.business_name} className="mx-auto max-h-[78vh] w-full object-contain" />
            </button>
            {bannerImages.length > 1 && (
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                {bannerImages.map((src, i) => (
                  <button key={src} type="button" onClick={() => setCurrentImageIndex(i)} aria-label={`Picture ${i + 1}`} aria-current={i === currentImageIndex} className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 ${i === currentImageIndex ? "border-primary" : "border-transparent"}`}>
                    <img src={optimizeImageUrl(src, 200)} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="min-w-0">
            <h1 className="text-balance font-heading text-[30px] font-bold leading-[1.1] tracking-tight text-foreground md:text-[44px]">{banner.business_name}</h1>
            {isPolitician ? (
              <>
                {banner.running_position && <p className="mt-3 text-lg text-foreground/85">For {[banner.running_position, banner.county].filter(Boolean).join(", ")}</p>}
                <p className="flex items-center gap-2 text-lg text-muted-foreground">
                  <span className="h-3 w-3 rounded-full" style={{ background: banner.party_color || "hsl(var(--primary))" }} aria-hidden="true" />
                  {banner.party_name || "Independent"}{banner.candidate_number ? `, number ${banner.candidate_number}` : ""}
                </p>
                {banner.slogan && <p className="mt-5 text-balance font-heading text-2xl font-semibold leading-snug text-foreground">“{banner.slogan}”</p>}
              </>
            ) : (
              <p className="mt-3 text-lg text-muted-foreground">{[meta.label, banner.county].filter(Boolean).join(", ")}</p>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              {hasExternalLink && (
                <a href={banner.target_url} target="_blank" rel="noopener noreferrer nofollow" onClick={handleClick} className="inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-6 font-bold text-primary-foreground hover:bg-primary/90">
                  {isPolitician ? "Campaign website" : "Visit website"} <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
              <button type="button" onClick={toggleLike} aria-pressed={liked} className="inline-flex h-12 items-center gap-2 rounded-xl border border-border bg-card px-6 font-bold text-foreground hover:border-primary">
                <Heart className={`h-5 w-5 ${liked ? "fill-red-500 text-red-500" : ""}`} aria-hidden="true" /> {(banner.likes_count || 0).toLocaleString()} {banner.likes_count === 1 ? "like" : "likes"}
              </button>
            </div>

            {manifesto.length > 0 && (
              <section className="mt-9">
                <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">Promises</h2>
                <ol className="mt-2">
                  {manifesto.map((point, i) => (
                    <li key={point} className="flex gap-4 border-b border-border/70 py-4 text-[17px] leading-snug text-foreground">
                      <span className="font-heading font-bold text-primary">{i + 1}</span> {point}
                    </li>
                  ))}
                </ol>
              </section>
            )}
            {banner.description && <RichText text={banner.description} className="mt-8 max-w-prose text-[17px] leading-relaxed text-foreground/85" />}

            <div className="mt-9 border-t border-border/70 pt-6">
              <h2 className="mb-3 font-heading text-lg font-bold text-foreground">Share</h2>
              <ShareButtons url={detailUrl} title={banner.business_name} />
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-secondary p-5">
              <p className="text-[15px] text-foreground/85">Want more people to see this?</p>
              <button type="button" onClick={() => setBoostOpen(true)} className="h-11 rounded-xl border border-border bg-card px-5 font-bold text-foreground hover:border-primary">Promote it</button>
            </div>
            <button type="button" onClick={() => setReportOpen(true)} className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-destructive"><Flag className="h-4 w-4" aria-hidden="true" /> Report this</button>
          </div>
        </div>
      </main>

      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-5xl border-0 bg-transparent p-0 shadow-none">
          <DialogTitle className="sr-only">{banner.business_name}</DialogTitle>
          <img src={activeImage} alt={banner.business_name} className="h-auto max-h-[85vh] w-full rounded-xl object-contain" />
        </DialogContent>
      </Dialog>
      <ReportDialog open={reportOpen} onOpenChange={setReportOpen} kind="banner" targetId={banner.id} targetName={banner.business_name} />
      <BoostBannerDialog open={boostOpen} onOpenChange={setBoostOpen} banner={{ id: banner.id, title: banner.business_name, isPolitician }} />
      <Footer />
    </div>
  );
};

const CATEGORY_META: Record<string, { label: string }> = {
  politician: { label: "Politician" },
  business: { label: "Business" },
  event: { label: "Event" },
  ngo: { label: "NGO" },
  other: { label: "Promotion" },
};

export default BannerDetailsPage;
