import { useState, useEffect } from "react";
import SEOHead from "@/components/SEOHead";
import { businessDescription, businessSchema, businessTitle } from "@/lib/item-seo";
import { useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import AccountLayout from "@/components/account/AccountLayout";
import Loading from "@/components/account/Loading";
import FirstListing from "@/components/FirstListing";
import ListingCard from "@/components/home/ListingCard";
import { Building2, Edit, Globe, Loader2, MessageCircle, Phone, Share2, ShieldCheck } from "lucide-react";
import type { HomeAdRow } from "@/lib/distinct-ads";
import { uploadFile } from "@/services/uploadService";
import { toast } from "@/hooks/use-toast";
import type { Tables } from "@/integrations/supabase/types";

type BusinessProfile = Tables<"business_profiles">;
const AD_FIELDS = "id,slug,title,price,county,town,images,badge,condition,phone,whatsapp,created_at,categories(name)";

/* ─── Public Profile View ───────────────────────────────────── */
const waNumber = (raw: string) => {
  const digits = raw.replace(/\D/g, "").replace(/^0/, "");
  return digits.startsWith("254") ? digits : `254${digits}`;
};
const outside = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`);

const ProfileView = ({ profile, ads, isOwner, onEdit, heading: Name = "h1" }: { profile: BusinessProfile; ads: HomeAdRow[]; isOwner: boolean; onEdit: () => void; heading?: "h1" | "h2" }) => {
  const share = async () => {
    const url = `https://www.kenyaadverts.com/business-profile?id=${profile.id}`;
    try {
      if (navigator.share) await navigator.share({ title: profile.business_name, url });
      else { await navigator.clipboard.writeText(url); toast({ title: "Link copied" }); }
    } catch { /* The visitor closed the share sheet. */ }
  };
  const button = "inline-flex h-12 items-center gap-2 rounded-xl border border-border bg-card px-5 font-semibold text-foreground transition-colors hover:border-primary";

  return (
    <div>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        {profile.logo_url && <img src={profile.logo_url} alt="" className="h-20 w-20 rounded-2xl bg-muted object-cover" />}
        <div className="min-w-0">
          <Name className="flex flex-wrap items-center gap-2 text-balance font-heading text-[28px] font-bold leading-tight tracking-tight text-foreground md:text-[36px]">
            {profile.business_name}
            {profile.is_verified && <span className="inline-flex items-center gap-1 text-base font-semibold text-primary"><ShieldCheck className="h-5 w-5" /> Verified</span>}
          </Name>
          <p className="mt-1 text-base text-muted-foreground">
            {[profile.location, profile.created_at && `on KenyaAdvert since ${new Date(profile.created_at).toLocaleDateString("en-KE", { month: "long", year: "numeric" })}`].filter(Boolean).join(", ")}
          </p>
          {profile.description && <p className="mt-4 max-w-2xl whitespace-pre-line text-pretty text-base leading-relaxed text-foreground">{profile.description}</p>}
          <div className="mt-5 flex flex-wrap gap-2.5">
            {profile.phone && <a href={`tel:${profile.phone}`} className="inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-5 font-bold text-primary-foreground hover:bg-primary/90"><Phone className="h-4 w-4" /> Call</a>}
            {profile.whatsapp && <a href={`https://wa.me/${waNumber(profile.whatsapp)}`} target="_blank" rel="noopener noreferrer" className={button}><MessageCircle className="h-4 w-4" /> WhatsApp</a>}
            {profile.website && <a href={outside(profile.website)} target="_blank" rel="noopener noreferrer nofollow" className={button}><Globe className="h-4 w-4" /> Website</a>}
            <button type="button" onClick={share} className={button}><Share2 className="h-4 w-4" /> Share</button>
            {isOwner && <button type="button" onClick={onEdit} className={button}><Edit className="h-4 w-4" /> Edit</button>}
          </div>
        </div>
      </div>

      <h2 className="mt-10 font-heading text-xl font-bold text-foreground md:text-2xl">For sale</h2>
      {ads.length === 0 ? <p className="mt-2 text-base text-muted-foreground">Nothing for sale right now.</p> : (
        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
          {ads.map((ad) => <ListingCard key={ad.id} ad={ad} />)}
        </div>
      )}
    </div>
  );
};

/* ─── Edit / Create Form ────────────────────────────────────── */
const ProfileForm = ({
  profile,
  onSaved,
  onCancel,
  userId,
}: {
  profile: BusinessProfile | null;
  onSaved: (p: BusinessProfile) => void;
  onCancel?: () => void;
  userId: string;
}) => {
  const [saving, setSaving] = useState(false);
  const [businessName, setBusinessName] = useState(profile?.business_name || "");
  const [description, setDescription] = useState(profile?.description || "");
  const [location, setLocation] = useState(profile?.location || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [whatsapp, setWhatsapp] = useState(profile?.whatsapp || "");
  const [website, setWebsite] = useState(profile?.website || "");
  const [logo, setLogo] = useState(profile?.logo_url || "");
  const [uploading, setUploading] = useState(false);

  const addLogo = async (file: File) => {
    setUploading(true);
    try { setLogo(await uploadFile(file)); } catch { toast({ title: "The logo did not upload. Try again.", variant: "destructive" }); }
    setUploading(false);
  };

  const handleSubmit = async () => {
    if (!businessName.trim()) {
      toast({ title: "Business name is required", variant: "destructive" });
      return;
    }
    setSaving(true);
    const payload = {
      business_name: businessName.trim(),
      description: description.trim() || null,
      location: location.trim() || null,
      phone: phone.trim() || null,
      whatsapp: whatsapp.trim() || null,
      website: website.trim() || null,
      logo_url: logo || null,
    };

    if (profile) {
      const { data, error } = await supabase
        .from("business_profiles")
        .update(payload)
        .eq("id", profile.id)
        .select()
        .single();
      if (error) {
        toast({ title: "Update failed", description: error.message, variant: "destructive" });
      } else {
        onSaved(data);
        toast({ title: "Profile updated!" });
      }
    } else {
      const { data, error } = await supabase
        .from("business_profiles")
        .insert({ ...payload, user_id: userId })
        .select()
        .single();
      if (error) {
        toast({ title: "Failed to create profile", description: error.message, variant: "destructive" });
      } else {
        onSaved(data);
        toast({ title: "Business profile created!" });
      }
    }
    setSaving(false);
  };

  const field = (id: string, label: string, value: string, change: (v: string) => void, placeholder: string, type = "text") => (
    <div>
      <Label htmlFor={`biz-${id}`}>{label}</Label>
      <Input id={`biz-${id}`} type={type} value={value} onChange={(e) => change(e.target.value)} placeholder={placeholder} className="mt-1.5 h-12 text-base" />
    </div>
  );

  return (
    <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="max-w-2xl space-y-5">
      <div className="flex items-center gap-4">
        {logo ? <img src={logo} alt="" className="h-20 w-20 rounded-2xl bg-muted object-cover" /> : <span className="flex h-20 w-20 items-center justify-center rounded-2xl bg-muted text-muted-foreground"><Building2 className="h-7 w-7" /></span>}
        <label className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-xl border border-border bg-card px-5 font-semibold hover:border-primary">
          {uploading && <Loader2 className="h-4 w-4 animate-spin" />} {logo ? "Change logo" : "Add your logo"}
          <input type="file" accept="image/*" className="sr-only" disabled={uploading} onChange={(e) => { const file = e.target.files?.[0]; if (file) addLogo(file); e.target.value = ""; }} />
        </label>
      </div>
      {field("name", "Business name", businessName, setBusinessName, "Wanjiku Electronics")}
      <div>
        <Label htmlFor="biz-about">What you do</Label>
        <Textarea id="biz-about" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What you sell, your opening hours and whether you deliver" className="mt-1.5 min-h-[120px] text-base" />
      </div>
      {field("location", "Where to find you", location, setLocation, "Shop B12, Imenti House, Nairobi")}
      <div className="grid gap-5 sm:grid-cols-2">
        {field("phone", "Phone", phone, setPhone, "0712 345 678", "tel")}
        {field("whatsapp", "WhatsApp", whatsapp, setWhatsapp, "0712 345 678", "tel")}
      </div>
      {field("website", "Website, if you have one", website, setWebsite, "yourshop.co.ke")}
      <div className="flex gap-3">
        <Button type="submit" disabled={saving || uploading || !businessName.trim()} className="h-12 px-6 font-bold">{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} {profile ? "Save changes" : "Create business page"}</Button>
        {onCancel && <Button type="button" variant="outline" className="h-12" onClick={onCancel}>Cancel</Button>}
      </div>
    </form>
  );
};

/* ─── Main Page ─────────────────────────────────────────────── */
const BusinessProfilePage = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const profileIdParam = searchParams.get("id");

  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [ads, setAds] = useState<HomeAdRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

  const isPublicView = !!profileIdParam;
  const isOwner = !!user && profile?.user_id === user.id;
  const seoTitle = profile ? businessTitle(profile) : "Business page on KenyaAdvert";
  const seoDescription = profile ? businessDescription(profile) : "A business page on KenyaAdvert, with contacts and everything they have for sale.";
  const seoCanonical = profileIdParam
    ? `https://www.kenyaadverts.com/business-profile?id=${profileIdParam}`
    : "https://www.kenyaadverts.com/business-profile";

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      let data: BusinessProfile | null = null;

      if (profileIdParam) {
        const res = await supabase.from("business_profiles").select("*").eq("id", profileIdParam).maybeSingle();
        data = res.data;
      } else if (user) {
        const res = await supabase.from("business_profiles").select("*").eq("user_id", user.id).maybeSingle();
        data = res.data;
      }

      if (data) {
        setProfile(data);
        const adsRes = await supabase
          .from("ads")
          .select(AD_FIELDS)
          .eq("user_id", data.user_id)
          .eq("status", "active")
          .order("created_at", { ascending: false });
        setAds((adsRes.data || []) as unknown as HomeAdRow[]);
      }
      setLoading(false);
    };

    if (!authLoading) fetchProfile();
  }, [user, authLoading, profileIdParam]);

  // Redirect to login if not public view and not logged in
  if (!authLoading && !user && !isPublicView) {
    navigate(`/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`);
    return null;
  }

  const handleSaved = async (saved: BusinessProfile) => {
    setProfile(saved);
    setEditing(false);
    // Fetch ads for the profile
    const adsRes = await supabase
      .from("ads")
      .select(AD_FIELDS)
      .eq("user_id", saved.user_id)
      .eq("status", "active")
      .order("created_at", { ascending: false });
    setAds((adsRes.data || []) as unknown as HomeAdRow[]);
  };

  if (!isPublicView) {
    return (
      <AccountLayout title="Business page" line={profile && !editing ? "This is what buyers see." : "One page for your shop: your contacts, your story and everything you have for sale."}>
        {loading ? <Loading /> : profile && !editing
          ? <ProfileView heading="h2" profile={profile} ads={ads} isOwner={isOwner} onEdit={() => setEditing(true)} />
          : <ProfileForm profile={profile} onSaved={handleSaved} onCancel={profile ? () => setEditing(false) : undefined} userId={user?.id || ""} />}
      </AccountLayout>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title={seoTitle} description={seoDescription} canonical={seoCanonical} ogImage={profile?.logo_url || "https://www.kenyaadverts.com/og-image.png"} robots={profile ? undefined : "noindex, follow"} structuredData={profile ? { "@context": "https://schema.org", ...businessSchema(profile, seoCanonical) } : undefined} />
      <Navbar />
      <main className="container-app py-8 md:py-12">
        {loading ? <Loading /> : !profile ? (
          <FirstListing title="This business page is not here" line="It may have been removed, or the link is incomplete." action={{ to: "/search", label: "Browse ads" }} points={["Search by name in the marketplace", "Look in Services for shops and professionals"]} />
        ) : editing ? (
          <ProfileForm profile={profile} onSaved={handleSaved} onCancel={() => setEditing(false)} userId={user?.id || ""} />
        ) : (
          <ProfileView profile={profile} ads={ads} isOwner={isOwner} onEdit={() => setEditing(true)} />
        )}
      </main>
      <Footer />
    </div>
  );
};

export default BusinessProfilePage;
