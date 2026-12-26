import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, ChevronRight, ExternalLink, Loader2, MapPin, Pencil } from "lucide-react";
import { DirectoryCard, gridClassFor } from "@/components/directory/DirectoryCard";
import BookingEnquiryDialog from "@/components/directory/BookingEnquiryDialog";
import Footer from "@/components/Footer";
import FormattedDescription from "@/components/FormattedDescription";
import Navbar from "@/components/Navbar";
import RevealContact from "@/components/RevealContact";
import SEOHead from "@/components/SEOHead";
import ShareButtons from "@/components/ShareButtons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import {
  DIRECTORY_KINDS, autoMetaDescription, descriptionToText, directoryPath, linkThumbnail, normaliseUrl, prettyHost,
  type DirectoryKind, type DirectoryProfile, type PortfolioLink,
} from "@/lib/directory";
import { safeLink } from "@/lib/events";
import { optimizeImageUrl } from "@/lib/image-utils";
import { EXTRA_FIELDS, intentFor } from "@/lib/intent";
import { listingSchema } from "@/lib/listing-schema";
import { directoryProfileKeywords, directoryProfileTitle } from "@/lib/seo-keywords";

const SITE = "https://www.kenyaadverts.com";
const table = () => supabase.from("directory_profiles" as any) as any;
const day = (value: unknown) => {
  const d = new Date(String(value));
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("en-KE", { day: "numeric", month: "long", year: "numeric" });
};

const DirectoryDetailPage = ({ kind }: { kind: DirectoryKind }) => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const config = DIRECTORY_KINDS[kind] || DIRECTORY_KINDS.wellness;
  const [photo, setPhoto] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  const { data: profile, isLoading } = useQuery({
    queryKey: ["directory-profile", slug],
    enabled: !!slug,
    queryFn: async () => {
      const isId = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(slug!);
      const { data } = await table().select("*").eq(isId ? "id" : "slug", slug).eq("is_published", true).maybeSingle();
      return (data || null) as DirectoryProfile | null;
    },
  });

  // The right listing under the wrong heading goes to its own address.
  useEffect(() => {
    if (profile && (profile.kind !== kind || profile.slug !== slug) && DIRECTORY_KINDS[profile.kind]) navigate(directoryPath(profile.kind, profile.slug), { replace: true });
  }, [profile, kind, slug, navigate]);

  const { data: related = [] } = useQuery({
    queryKey: ["directory-related", kind, profile?.id],
    enabled: !!profile,
    queryFn: async () => {
      const { data } = await table().select("*").eq("kind", kind).eq("is_published", true).neq("id", profile!.id)
        .order("is_featured", { ascending: false }).order("created_at", { ascending: false }).limit(24);
      const all = (data || []) as DirectoryProfile[];
      const near = (p: DirectoryProfile) => (p.county && p.county === profile!.county ? 0 : 1);
      return all.sort((a, b) => near(a) - near(b)).slice(0, 4);
    },
  });

  useEffect(() => {
    setPhoto(0);
    if (profile?.id) (supabase as any).rpc("increment_directory_views", { target_id: profile.id }).then(() => {}, () => {});
  }, [profile?.id]);

  const url = `${SITE}${config.path}/${profile?.slug || slug}`;
  const jsonLd = useMemo(() => (profile ? listingSchema(profile, url) : undefined), [profile, url]);

  if (isLoading || !profile) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <Navbar />
        {isLoading ? (
          <main className="flex flex-1 items-center justify-center" aria-busy="true"><Loader2 className="h-8 w-8 animate-spin text-primary" /></main>
        ) : (
          <main className="container-app flex-1 py-20 text-center">
            <SEOHead title={`${config.singular} not found`} description={config.seoDescription} robots="noindex, follow" />
            <h1 className="font-heading text-[30px] font-bold tracking-tight text-foreground md:text-[44px]">This listing is not here</h1>
            <p className="mt-3 text-muted-foreground">The owner may have removed it, or the link is wrong.</p>
            <Button asChild className="mt-6 h-12 px-6 font-bold"><Link to={config.path}>See {config.label.toLowerCase()}</Link></Button>
          </main>
        )}
        <Footer />
      </div>
    );
  }

  const d = profile.details || {};
  const isJob = profile.kind === "job";
  const isOwner = !!user && profile.user_id === user.id;
  const images = profile.images || [];
  const portfolio: PortfolioLink[] = (Array.isArray(d.portfolio) ? d.portfolio : []).filter((p: PortfolioLink) => p?.url);
  const place = [...new Set([profile.location_name, profile.town, profile.county].filter(Boolean))].join(", ");
  const text = descriptionToText(profile.description);
  const map = safeLink(profile.map_url) || (place && !isJob ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${profile.name}, ${place}, Kenya`)}` : null);
  const closed = isJob && d.deadline && new Date(`${d.deadline}T23:59:59`).getTime() < Date.now();
  const apply = isJob && !closed ? safeLink(d.apply_link) : null;
  const facts = [
    ...(isJob ? [["Type", d.job_type], ["Education", d.education], ["Experience", d.experience], ["Apply by", d.deadline && day(d.deadline)]] : []),
    ...(EXTRA_FIELDS[profile.kind] || []).map((f) => [f.label.replace(/\s*\((optional|if any)\)/i, ""), f.type === "date" ? d[f.key] && day(d[f.key]) : f.type === "number" && /KSh/.test(f.label) && d[f.key] ? Number(d[f.key]).toLocaleString() : d[f.key]]),
  ].filter(([, v]) => v !== undefined && v !== null && v !== "" && v !== false && v !== "Not rated") as [string, string][];
  const message = `Hi, I found "${profile.name}" on KenyaAdvert. ${url}`;
  const heading = "font-heading text-2xl font-bold tracking-tight text-foreground md:text-[28px]";

  const contact = (
    <div className="space-y-3">
      {closed ? <p className="rounded-xl bg-secondary px-4 py-4 font-semibold text-foreground">Applications have closed</p> : (
        <>
          {apply && <a href={apply} target="_blank" rel="noopener noreferrer nofollow" className="flex h-14 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-base font-bold text-primary-foreground hover:bg-primary/90">Apply online <ExternalLink className="h-4 w-4" aria-hidden="true" /></a>}
          {profile.kind === "tour" && <BookingEnquiryDialog listingName={profile.name} email={profile.email} whatsapp={profile.whatsapp} />}
          {(!apply || profile.phone || profile.whatsapp || profile.email) && <RevealContact phone={profile.phone} whatsapp={profile.whatsapp} email={profile.email} message={message} />}
        </>
      )}
      {profile.website && <a href={normaliseUrl(profile.website)} target="_blank" rel="noopener noreferrer nofollow" className="flex h-12 items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 font-semibold text-foreground hover:border-primary"><span>Website</span><span className="flex min-w-0 items-center gap-2 text-sm font-normal text-muted-foreground"><span className="truncate">{prettyHost(profile.website)}</span><ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" /></span></a>}
      {isJob && !closed && <p className="text-sm text-muted-foreground">Never pay anyone to get a job.</p>}
    </div>
  );

  return (
    <div className="min-h-screen overflow-x-clip bg-background">
      <SEOHead
        title={directoryProfileTitle(profile)}
        description={profile.meta_description || autoMetaDescription(profile.description, `${profile.name}, ${profile.headline || config.singular} in ${profile.county || "Kenya"}.`)}
        canonical={url} keywords={directoryProfileKeywords(profile)} ogImage={profile.avatar_url || images[0]} structuredData={jsonLd}
        adLocation={[profile.town, profile.county].filter(Boolean).join(", ")} businessName={profile.organisation || undefined}
      />
      <Navbar />
      <main className="container-app py-5 md:py-8">
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-1 text-sm text-muted-foreground">
            {[["/services", "Services"], [config.path, config.label]].map(([to, label]) => (
              <li key={to} className="flex shrink-0 items-center gap-1"><Link to={to} className="inline-flex min-h-9 items-center hover:text-primary hover:underline">{label}</Link><ChevronRight className="h-3.5 w-3.5 opacity-60" aria-hidden="true" /></li>
            ))}
            <li aria-current="page" className="truncate text-foreground">{profile.name}</li>
          </ol>
        </nav>

        <div className={`mt-3 ${images.length && !isJob ? "grid gap-7 lg:grid-cols-[1.15fr_1fr] lg:gap-14" : "grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-16"}`}>
          {images.length > 0 && !isJob && (
            <div className="min-w-0">
              <button type="button" onClick={() => setZoomed(true)} aria-label="See the full photo" className="block aspect-[4/3] w-full overflow-hidden rounded-2xl bg-secondary">
                <img src={optimizeImageUrl(images[photo] || images[0], 1200)} alt={profile.name} className="h-full w-full object-cover" />
              </button>
              {images.length > 1 && (
                <div className="mt-3 flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
                  {images.map((src, i) => (
                    <button key={src} type="button" onClick={() => setPhoto(i)} aria-label={`Photo ${i + 1}`} aria-pressed={i === photo} className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 ${i === photo ? "border-primary" : "border-transparent"}`}>
                      <img src={optimizeImageUrl(src, 200)} alt="" loading="lazy" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="min-w-0">
            <div className="flex items-start gap-4">
              {isJob && images[0] && <img src={optimizeImageUrl(images[0], 200)} alt="" className="h-16 w-16 shrink-0 rounded-xl bg-muted object-cover" />}
              <h1 className="min-w-0 text-balance break-words font-heading text-[30px] font-bold leading-[1.1] tracking-tight text-foreground md:text-[44px]">{profile.name}</h1>
            </div>
            {profile.headline && <p className="mt-3 text-pretty text-lg leading-snug text-foreground/85">{profile.headline}</p>}
            {profile.organisation && <p className="mt-1 text-base text-muted-foreground">{profile.organisation}</p>}
            {profile.is_verified && <p className="mt-2 flex items-center gap-1.5 text-[15px] font-semibold text-primary"><BadgeCheck className="h-5 w-5" aria-hidden="true" /> Checked by KenyaAdvert</p>}
            {place && <p className="mt-4 flex items-start gap-2 text-base text-foreground"><MapPin className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" /><span>{place}{map && <> <a href={map} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap font-semibold text-primary hover:underline">See map</a></>}</span></p>}
            {(!!profile.price || isJob) && (
              <p className="mt-5 font-heading text-[28px] font-bold leading-tight text-foreground">
                {profile.price ? `KSh ${Number(profile.price).toLocaleString()}` : "Salary not stated"}
                {!!profile.price && <span className="ml-2 font-sans text-base font-normal text-muted-foreground">{profile.price_label || (isJob ? "a month" : profile.kind === "doctor" ? "a consultation" : "and up")}</span>}
              </p>
            )}
            {!isJob && <div className="mt-6">{contact}</div>}
            {isOwner && <Link to={`${config.path}/new?edit=${profile.id}`} className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-4 font-semibold text-foreground hover:border-primary hover:text-primary"><Pencil className="h-4 w-4" aria-hidden="true" /> Edit listing</Link>}
          </div>
          {isJob && <div className="lg:pt-2">{contact}</div>}
        </div>

        <div className="mt-12 grid gap-12 md:mt-16 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-16">
          <div className="min-w-0 space-y-12">
            {text && <section><h2 className={heading}>{isJob ? "The job" : "About"}</h2><FormattedDescription text={text} className="mt-4 text-base leading-relaxed text-foreground/85" /></section>}
            {portfolio.length > 0 && (
              <section>
                <h2 className={heading}>Work</h2>
                <div className="mt-5 grid gap-x-5 gap-y-8 sm:grid-cols-2">
                  {portfolio.map((link) => (
                    <a key={link.url} href={normaliseUrl(link.url)} target="_blank" rel="noopener noreferrer nofollow" className="group block min-w-0">
                      <span className="block aspect-[16/10] overflow-hidden rounded-2xl bg-secondary"><img src={safeLink(link.image) || linkThumbnail(link.url, 800)} alt="" loading="lazy" className="h-full w-full object-cover object-top" /></span>
                      <span className="mt-3 block font-semibold text-foreground group-hover:text-primary">{link.title || prettyHost(link.url)}</span>
                      <span className="block text-[15px] text-muted-foreground">{link.description || prettyHost(link.url)}</span>
                    </a>
                  ))}
                </div>
              </section>
            )}
          </div>
          <div className="min-w-0 space-y-10">
            {facts.length > 0 && (
              <section>
                <h2 className={heading}>Details</h2>
                <dl className="mt-3 divide-y divide-border">
                  {facts.map(([label, value]) => <div key={label} className="py-3.5"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-0.5 break-words text-base font-medium text-foreground">{String(value)}</dd></div>)}
                </dl>
              </section>
            )}
            {!!profile.tags?.length && (
              <section>
                <h2 className={heading}>{config.tagsLabel}</h2>
                <div className="mt-4 flex flex-wrap gap-2">
                  {[...new Set(profile.tags)].map((t) => <Link key={t} to={`${config.path}?tag=${encodeURIComponent(t)}`} className="inline-flex min-h-10 items-center rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground hover:border-primary hover:text-primary">{t}</Link>)}
                </div>
              </section>
            )}
            <section><h2 className={`${heading} mb-4`}>Share</h2><ShareButtons url={url} title={profile.name} /></section>
          </div>
        </div>

        {related.length > 0 && (
          <section className="mt-14 border-t border-border pt-10 md:mt-20">
            <div className="flex items-end justify-between gap-4"><h2 className={heading}>{intentFor(profile.kind).similarLabel}</h2><Link to={config.path} className="inline-flex min-h-11 shrink-0 items-center font-semibold text-primary hover:underline">See all</Link></div>
            <div className={`mt-5 ${gridClassFor(kind)}`}>{related.map((r) => <DirectoryCard key={r.id} profile={r} />)}</div>
          </section>
        )}
      </main>
      <Footer />

      <Dialog open={zoomed} onOpenChange={setZoomed}>
        <DialogContent className="max-w-5xl border-0 bg-transparent p-0 shadow-none">
          <DialogTitle className="sr-only">{profile.name}</DialogTitle>
          <img src={images[photo] || images[0]} alt={profile.name} className="max-h-[88vh] w-full rounded-xl object-contain" />
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DirectoryDetailPage;
