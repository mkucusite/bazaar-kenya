import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import FirstListing from "@/components/FirstListing";
import OtherServices from "@/components/OtherServices";
import FilterPills from "@/components/FilterPills";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import PageHeader from "@/components/PageHeader";
import SEOHead from "@/components/SEOHead";
import { supabase } from "@/integrations/supabase/client";
import { promotedFirst } from "@/lib/promotion";
import { optimizeImageUrl } from "@/lib/image-utils";

type BannerRow = {
  id: string;
  slug: string | null;
  banner_image: string;
  business_name: string;
  description: string | null;
  created_at: string;
  promoted_until: string | null;
  promotion_amount: number | null;
};

const CATEGORIES = [
  { key: "all", label: "All" },
  { key: "business", label: "Business" },
  { key: "event", label: "Events" },
  { key: "ngo", label: "NGOs" },
];

const BannersPage = () => {
  const [banners, setBanners] = useState<BannerRow[]>([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      let q = supabase
        .from("banner_campaigns" as any)
        .select("id,slug,banner_image,business_name,description,created_at,promoted_until,promotion_amount")
        .eq("status", "active")
        .eq("is_listed", true)
        .neq("category", "politician")
        .order("promoted_until", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false })
        .limit(60);
      if (filter !== "all") q = q.eq("category", filter);
      const { data } = await q;
      if (!mounted) return;
      setBanners(promotedFirst(((data as any) || []) as BannerRow[], (a, b) => b.created_at.localeCompare(a.created_at)));
      setLoading(false);
    })();
    return () => { mounted = false; };
  }, [filter]);

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="Banner Adverts in Kenya — Business, Events, NGOs"
        description="Poster and banner adverts from Kenyan businesses, NGOs and event promoters. Post yours and share one link."
        canonical="https://www.kenyaadverts.com/banners"
        keywords="business advertising Kenya, NGO campaigns, ad banners Nairobi"
      />
      <Navbar />
      <PageHeader title="Banner adverts" line="Posters from businesses, NGOs and event promoters. Each one gets its own page and a link to share." action={{ to: "/banners/new", label: "Post a banner" }}>
        <FilterPills label="Kind of banner" options={CATEGORIES} value={filter} onChange={setFilter} />
      </PageHeader>

      <main className="container-app py-8 md:py-12">
        {loading ? (
          <div className="columns-2 gap-5 md:columns-3 xl:columns-4">
            {["h-80", "h-56", "h-64", "h-72"].map((h) => <div key={h} className={`mb-5 break-inside-avoid animate-pulse rounded-2xl bg-muted ${h}`} />)}
          </div>
        ) : banners.length === 0 ? (
          <FirstListing title="No banners here yet" line="Have a poster for your shop, launch or cause? Upload it and share it anywhere with one link." action={{ to: "/banners/new", label: "Post a banner" }} points={["Your first business banner is free","The whole poster shows, never cropped","One link to share on WhatsApp and Facebook"]} />
        ) : (
          <div className="columns-2 gap-5 md:columns-3 xl:columns-4">
            {banners.map((b) => (
              <Link key={b.id} to={`/banners/${b.slug || b.id}`} className="group mb-7 block break-inside-avoid">
                {/* The whole poster is shown, never cropped */}
                <img src={optimizeImageUrl(b.banner_image, 900)} alt="" loading="lazy" className="w-full rounded-2xl bg-secondary" />
                <h2 className="mt-2.5 line-clamp-2 font-heading text-base font-semibold leading-snug text-foreground group-hover:text-primary">{b.business_name}</h2>
                {b.description && <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{b.description}</p>}
              </Link>
            ))}
          </div>
        )}
        <p className="mt-12 text-[15px] text-muted-foreground">
          Want your banner on the homepage or beside search results? <Link to="/advertise" className="font-bold text-primary hover:underline">See paid placements</Link>. Running for office? <Link to="/politics" className="font-bold text-primary hover:underline">Campaign banners are under Politics</Link>.
        </p>
      </main>
      <OtherServices title="More on KenyaAdvert" />
      <Footer />
    </div>
  );
};

export default BannersPage;
