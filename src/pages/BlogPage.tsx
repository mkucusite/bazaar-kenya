import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import EmptyState from "@/components/EmptyState";
import FilterPills from "@/components/FilterPills";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import PageHeader from "@/components/PageHeader";
import SEOHead from "@/components/SEOHead";
import { supabase } from "@/integrations/supabase/client";

type BlogPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  image: string | null;
  category: string | null;
  author: string | null;
  read_time: string | null;
  created_at: string | null;
};

const FALLBACK_IMAGE = "/og/og-blog.png";
const usePlainImage = (e: React.SyntheticEvent<HTMLImageElement>) => {
  if (!e.currentTarget.src.endsWith(FALLBACK_IMAGE)) e.currentTarget.src = FALLBACK_IMAGE;
};
const meta = (p: BlogPost) =>
  [p.category, p.created_at && new Date(p.created_at).toLocaleDateString("en-KE", { year: "numeric", month: "short", day: "numeric" }), p.read_time].filter(Boolean).join(", ");

const BlogPage = () => {
  const [params, setParams] = useSearchParams();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const active = params.get("category") || "All";

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("blog_posts")
        .select("id,slug,title,excerpt,image,category,author,read_time,created_at")
        .eq("is_published", true)
        .order("created_at", { ascending: false })
        .limit(50);
      setPosts(data || []);
      setLoading(false);
    })();
  }, []);

  const categories = ["All", ...Array.from(new Set(posts.map((p) => p.category).filter(Boolean) as string[]))].map((c) => ({ key: c, label: c }));
  const [lead, ...rest] = active === "All" ? posts : posts.filter((p) => p.category === active);

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title="Blog — Tips & Guides for Buyers & Sellers" description="Read expert tips on buying and selling in Kenya. Guides on electronics, vehicles, property and more on KenyaAdvert." canonical="https://www.kenyaadverts.com/blog" ogImage="https://www.kenyaadverts.com/og/og-blog.png" keywords="Kenya buying tips, selling guide Kenya, classifieds blog, KenyaAdvert blog, how to sell online Kenya, buying guide Nairobi, marketplace tips, online shopping advice Kenya, avoid scams Kenya, M-Pesa safety tips, best deals blog, classifieds news Kenya, Kenya trade articles, ecommerce Kenya blog, digital marketplace tips" />
      <Navbar />
      <PageHeader title="Guides and tips" here="Blog" line="Help with buying, selling, renting and getting noticed in Kenya.">
        {categories.length > 2 && <FilterPills label="Topic" options={categories} value={active} onChange={(c) => setParams(c === "All" ? {} : { category: c }, { replace: true })} />}
      </PageHeader>
      <main className="container-app py-8 md:py-14">
        {loading ? (
          <div className="h-80 animate-pulse rounded-2xl bg-muted" />
        ) : !lead ? (
          <EmptyState title="Nothing here yet" line="Try another topic." action={{ to: "/blog", label: "See all guides" }} />
        ) : (
          <>
            <Link to={`/blog/${lead.slug}`} className="group grid items-center gap-5 md:grid-cols-2 md:gap-12">
              <img src={lead.image || FALLBACK_IMAGE} alt="" onError={usePlainImage} className="aspect-[16/10] w-full rounded-2xl bg-secondary object-cover" />
              <div>
                <h2 className="text-balance font-heading text-[26px] font-bold leading-tight tracking-tight text-foreground group-hover:text-primary md:text-[36px]">{lead.title}</h2>
                {lead.excerpt && <p className="mt-3 line-clamp-3 text-base leading-relaxed text-muted-foreground md:text-lg">{lead.excerpt}</p>}
                <p className="mt-4 text-sm text-muted-foreground">{meta(lead)}</p>
              </div>
            </Link>
            {rest.length > 0 && (
              <div className="mt-10 grid gap-x-6 gap-y-10 border-t border-border/70 pt-10 sm:grid-cols-2 lg:grid-cols-4">
                {rest.map((p) => (
                  <Link key={p.id} to={`/blog/${p.slug}`} className="group block">
                    <img src={p.image || FALLBACK_IMAGE} alt="" loading="lazy" onError={usePlainImage} className="aspect-[16/10] w-full rounded-2xl bg-secondary object-cover" />
                    <h2 className="mt-3 line-clamp-3 font-heading text-lg font-semibold leading-snug text-foreground group-hover:text-primary">{p.title}</h2>
                    <p className="mt-1.5 text-sm text-muted-foreground">{meta(p)}</p>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default BlogPage;
