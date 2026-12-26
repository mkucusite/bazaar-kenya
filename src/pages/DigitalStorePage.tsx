import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Download, Search } from "lucide-react";
import FirstListing from "@/components/FirstListing";
import OtherServices from "@/components/OtherServices";
import FilterPills from "@/components/FilterPills";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import OptimizedImage from "@/components/OptimizedImage";
import PageHeader from "@/components/PageHeader";
import SEOHead from "@/components/SEOHead";
import { supabase } from "@/integrations/supabase/client";

type DP = {
  id: string;
  slug: string;
  title: string;
  short_description: string | null;
  price: number | null;
  category: string | null;
  images: string[] | null;
  access_mode: "public" | "restricted";
  is_verified_seller: boolean;
  seller_name: string | null;
};

const CATEGORIES = ["All", "Software", "Operating Systems", "E-books", "Courses", "Templates", "Music", "Other"].map((c) => ({ key: c, label: c }));

const DigitalStorePage = () => {
  const [products, setProducts] = useState<DP[]>([]);
  const [loading, setLoading] = useState(true);
  const [cat, setCat] = useState("All");
  const [q, setQ] = useState("");

  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data } = await (supabase as any)
        .from("digital_products")
        .select("id,slug,title,short_description,price,category,images,access_mode,is_verified_seller,seller_name")
        .eq("is_published", true)
        .eq("approval_status", "approved")
        .order("is_featured", { ascending: false })
        .order("created_at", { ascending: false });
      setProducts((data || []) as DP[]);
      setLoading(false);
    })();
  }, []);

  const filtered = products
    .filter((p) => cat === "All" || p.category === cat)
    .filter((p) => !q.trim() || p.title.toLowerCase().includes(q.toLowerCase()) || (p.short_description || "").toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="Digital Store — Software, E-books & Courses | KenyaAdvert"
        description="Digital products from Kenyan sellers: Windows licenses, Microsoft Office, e-books, online courses, design templates, music and more."
        canonical="https://www.kenyaadverts.com/digital-store"
        keywords="digital products Kenya, buy Windows 10 Kenya, Microsoft Office Kenya, e-books Kenya, online courses Kenya, digital downloads Kenya, software keys Kenya"
      />
      <Navbar />
      <PageHeader title="Digital store" line="Software, e-books, courses and templates you can download." action={{ to: "/digital-store/new", label: "Sell a digital product" }}>
        {products.length > 0 && (
          <div className="space-y-4">
            <div className="relative max-w-xl">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search the digital store" placeholder="Search the store" className="h-12 w-full rounded-xl border border-border bg-background pl-12 pr-4 text-base text-foreground outline-none focus:border-primary" />
            </div>
            <FilterPills label="Kind of product" options={CATEGORIES} value={cat} onChange={setCat} />
          </div>
        )}
      </PageHeader>

      <main className="container-app py-8 md:py-12">
        {loading ? (
          <div className="grid grid-cols-2 gap-5 md:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="aspect-square animate-pulse rounded-2xl bg-muted" />)}
          </div>
        ) : filtered.length === 0 ? (
          <FirstListing
            title={products.length ? "Nothing matches that" : "The store is open for its first product"}
            line={products.length ? "Try another word or category." : "Upload a file once and sell it again and again. Buyers pay with M-Pesa."}
            action={{ to: "/digital-store/new", label: "Sell a digital product" }} points={["Sell software, e-books, courses or templates","Buyers pay with M-Pesa","We check each product before it goes up"]} />
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-5 xl:grid-cols-4">
            {filtered.map((p) => (
              <Link key={p.id} to={`/digital-store/${p.slug}`} className="group block">
                <div className="aspect-square overflow-hidden rounded-2xl bg-secondary">
                  {p.images?.[0] ? (
                    <OptimizedImage src={p.images[0]} alt="" width={500} height={500} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                  ) : (
                    <div className="flex h-full items-center justify-center"><Download className="h-12 w-12 text-primary/40" aria-hidden="true" /></div>
                  )}
                </div>
                <p className="mt-3 font-heading text-lg font-bold text-foreground">{Number(p.price) > 0 ? `KSh ${Number(p.price).toLocaleString()}` : "Free"}</p>
                <h2 className="line-clamp-2 text-[15px] leading-snug text-foreground group-hover:text-primary">{p.title}</h2>
                <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{[p.category, p.seller_name].filter(Boolean).join(", ")}</p>
              </Link>
            ))}
          </div>
        )}
      </main>
      <OtherServices title="More on KenyaAdvert" />
      <Footer />
    </div>
  );
};

export default DigitalStorePage;
