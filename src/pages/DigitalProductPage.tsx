import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import PayDialog from "@/components/PayDialog";
import ShareButtons from "@/components/ShareButtons";
import { Button } from "@/components/ui/button";
import { BadgeCheck, CheckCircle2, ChevronRight, Loader2 } from "lucide-react";
import FormattedDescription from "@/components/FormattedDescription";
import { toast } from "@/hooks/use-toast";
import { optimizeImageUrl } from "@/lib/image-utils";

type DP = {
  id: string;
  slug: string;
  title: string;
  short_description: string | null;
  description: string | null;
  price: number | null;
  category: string | null;
  images: string[] | null;
  delivery_type: "link" | "file" | "email";
  access_mode: "public" | "restricted";
  seo_title: string | null;
  seo_description: string | null;
  is_published: boolean;
  is_verified_seller: boolean;
  seller_name: string | null;
  seller_contact: string | null;
  created_by: string | null;
};

const baseUrl = "https://www.kenyaadverts.com";
const stripBrandSuffix = (value: string) =>
  (value || "")
    .replace(/\s*[|—\-–·•:]\s*Kenya\s*Advert(?:s)?(?:\.com)?\s*$/i, "")
    .replace(/\s*[|—\-–·•:]\s*KenyaAdvert(?:s)?(?:\.com)?\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();

const DigitalProductPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [product, setProduct] = useState<DP | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);
  const [buyOpen, setBuyOpen] = useState(false);
  const [paid, setPaid] = useState(false);
  /** Only sent by the database to people who may have it. */
  const [delivery, setDelivery] = useState<string | null>(null);
  const [showText, setShowText] = useState(false);

  useEffect(() => {
    if (!slug) return;
    (async () => {
      setLoading(true);
      const { data } = await (supabase as any)
        .from("digital_products")
        .select("id,slug,title,short_description,description,price,category,images,delivery_type,access_mode,seo_title,seo_description,is_published,is_verified_seller,seller_name,seller_contact,created_by")
        .eq("slug", slug)
        .eq("is_published", true)
        .eq("approval_status", "approved")
        .maybeSingle();
      setProduct(data as DP | null);
      setLoading(false);
    })();
  }, [slug]);

  // Free, or already paid: the link is here straight away.
  useEffect(() => {
    if (!product?.id) return;
    supabase.rpc("product_delivery" as any, { p_product: product.id } as any).then(({ data }) => {
      const link = data as unknown as string | null;
      setDelivery(link);
      if (link && Number(product.price) > 0) setPaid(true);
    });
  }, [product?.id, product?.price, user?.id, paid]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container-app py-20 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-primary" />
        </div>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container-app py-20 text-center">
          <h1 className="font-heading text-[28px] font-bold leading-tight tracking-tight text-foreground md:text-[38px] mb-2">Product not found</h1>
          <Link to="/digital-store" className="text-primary text-sm">Back to Digital Store</Link>
        </div>
        <Footer />
      </div>
    );
  }

  const hasAccess = product.access_mode === "public" || Boolean(delivery);

  const images = product.images || [];
  const canonical = `${baseUrl}/digital-store/${product.slug}`;

  const isPaidProduct = Number(product.price) > 0;
  const link = delivery || "";
  const isSeller = !!user && user.id === product.created_by;
  const linkKind = /wa\.me|whatsapp/i.test(link)
    ? "whatsapp"
    : /instagram\.com/i.test(link)
    ? "instagram"
    : product.delivery_type === "file"
    ? "file"
    : product.delivery_type === "email"
    ? "email"
    : "website";
  const ctaLabel = isPaidProduct && !paid
    ? `Buy for KSh ${Number(product.price).toLocaleString()}`
    : linkKind === "whatsapp"
    ? "Chat on WhatsApp"
    : linkKind === "instagram"
    ? "Open on Instagram"
    : linkKind === "file"
    ? "Download now"
    : linkKind === "email"
    ? "See how to get it"
    : "Open link";

  const handleGet = () => {
    if (!hasAccess) {
      if (!user) {
        toast({ title: "Sign in required", description: "Please sign in to access this product." });
        navigate(`/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`);
        return;
      }
      toast({
        title: "Access restricted",
        description: "Your email is not on the allowed list. Contact the seller.",
        variant: "destructive",
      });
      return;
    }
    if (isPaidProduct && !paid) {
      if (!user) {
        toast({ title: "Sign in to buy", description: "Create a free account so we can keep your purchase." });
        navigate(`/login?redirect=${encodeURIComponent(`/digital-store/${product.slug}`)}`);
        return;
      }
      setBuyOpen(true);
      return;
    }
    const target = delivery;
    if (!target) {
      toast({ title: "No delivery details yet — contact the seller", variant: "destructive" });
      return;
    }
    if (!/^https?:\/\//i.test(target)) {
      setShowText(true);
      return;
    }
    window.open(target, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title={stripBrandSuffix(product.seo_title || product.title)}
        description={
          product.seo_description ||
          product.short_description ||
          (product.description ? product.description.slice(0, 155) : `Buy ${product.title} on KenyaAdvert Digital Store.`)
        }
        canonical={canonical}
        ogImage={images[0] || undefined}
        structuredData={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.title,
          description: product.short_description || product.description?.slice(0, 200) || "",
          image: images.length ? images : undefined,
          category: product.category || "Digital Product",
          sku: product.id,
          brand: {
            "@type": "Brand",
            name: product.seller_name || "KenyaAdvert",
          },
          offers: {
            "@type": "Offer",
            price: Number(product.price) || 0,
            priceCurrency: "KES",
            availability: "https://schema.org/InStock",
            url: canonical,
            hasMerchantReturnPolicy: {
              "@type": "MerchantReturnPolicy",
              applicableCountry: "KE",
              returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
            },
            shippingDetails: {
              "@type": "OfferShippingDetails",
              shippingRate: { "@type": "MonetaryAmount", value: "0", currency: "KES" },
              shippingDestination: { "@type": "DefinedRegion", addressCountry: "KE" },
              deliveryTime: {
                "@type": "ShippingDeliveryTime",
                handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 0, unitCode: "DAY" },
                transitTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 0, unitCode: "DAY" },
              },
            },
          },
        }}
      />
      <Navbar />
      <main className="container-app py-5 md:py-8">
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-1 text-sm text-muted-foreground">
            {[["/", "Home"], ["/digital-store", "Digital store"]].map(([to, label]) => (
              <li key={to} className="flex shrink-0 items-center gap-1"><Link to={to} className="inline-flex min-h-9 items-center hover:text-primary hover:underline">{label}</Link><ChevronRight className="h-3.5 w-3.5 opacity-60" aria-hidden="true" /></li>
            ))}
            <li aria-current="page" className="truncate text-foreground">{product.title}</li>
          </ol>
        </nav>

        <div className="mt-3 grid gap-7 lg:grid-cols-2 lg:gap-14">
          {images.length > 0 && (
            <div className="min-w-0">
              <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-secondary"><img src={optimizeImageUrl(images[activeImg] || images[0], 1200)} alt={product.title} className="h-full w-full object-contain" /></div>
              {images.length > 1 && (
                <div className="mt-3 flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
                  {images.map((img, i) => (
                    <button key={img} type="button" onClick={() => setActiveImg(i)} aria-label={`Picture ${i + 1}`} aria-pressed={activeImg === i} className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 ${activeImg === i ? "border-primary" : "border-transparent"}`}><img src={optimizeImageUrl(img, 200)} alt="" loading="lazy" className="h-full w-full object-cover" /></button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="min-w-0">
            {product.category && <p className="text-[15px] font-semibold text-primary">{product.category}</p>}
            <h1 className="mt-1.5 text-balance break-words font-heading text-[30px] font-bold leading-[1.1] tracking-tight text-foreground md:text-[44px]">{product.title}</h1>
            {product.short_description && <p className="mt-3 text-pretty text-lg leading-snug text-foreground/85">{product.short_description}</p>}
            <p className="mt-6 font-heading text-[28px] font-bold leading-tight text-foreground">{isPaidProduct ? `KSh ${Number(product.price).toLocaleString()}` : "Free"}</p>
            <Button onClick={handleGet} className="mt-4 h-14 w-full text-base font-bold">{hasAccess ? ctaLabel : "Get access"}</Button>
            {showText && delivery && <p className="mt-3 whitespace-pre-line break-words rounded-xl bg-secondary p-4 text-base text-foreground">{delivery}</p>}
            <p className="mt-3 flex items-center gap-2 text-[15px] text-muted-foreground">
              {isSeller ? "This is your product. Buyers see a Buy button here."
                : !hasAccess ? "Only for emails the seller has approved. Sign in with that email."
                  : paid ? <><CheckCircle2 className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" /> You have this. Open it here any time.</>
                    : isPaidProduct ? "Pay once by M-Pesa, then open it from this account any time." : "No payment needed."}
            </p>

            {(product.seller_name || product.seller_contact) && (
              <div className="mt-7 border-y border-border py-4">
                <p className="text-sm text-muted-foreground">Sold by</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-base font-semibold text-foreground">{product.seller_name || "KenyaAdvert"}{product.is_verified_seller && <BadgeCheck className="h-5 w-5 text-primary" aria-label="Checked by KenyaAdvert" />}</p>
                {product.seller_contact && <a href={product.seller_contact.includes("@") ? `mailto:${product.seller_contact}` : `tel:${product.seller_contact.replace(/[^+\d]/g, "")}`} className="inline-flex min-h-9 items-center break-all text-[15px] font-semibold text-primary hover:underline">{product.seller_contact}</a>}
              </div>
            )}
          </div>
        </div>

        <div className="mt-12 grid gap-12 md:mt-16 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-16">
          {product.description && (
            <section className="min-w-0">
              <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground md:text-[28px]">What you get</h2>
              <FormattedDescription text={product.description} className="mt-4 text-base leading-relaxed text-foreground/85" />
            </section>
          )}
          <section><h2 className="mb-4 font-heading text-2xl font-bold tracking-tight text-foreground md:text-[28px]">Share</h2><ShareButtons url={canonical} title={product.title} /></section>
        </div>
      </main>
      {isPaidProduct && (
        <PayDialog open={buyOpen} onOpenChange={setBuyOpen} title="Buy this" item={product.title}
          options={[{ amount: Number(product.price), text: "Yours to open from this account any time." }]}
          purchase={{ package_type: "digital_product", product_id: product.id }} done="Paid. You can open it now." onPaid={() => setPaid(true)} />
      )}
      <Footer />
    </div>
  );
};

export default DigitalProductPage;
