import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

import { supabase } from "@/integrations/supabase/client";
import { BANNER_PAGE_PRICES, POLITICS_PAGE_PRICES } from "@/lib/promotion";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ImagePlus, Loader2, X } from "lucide-react";
import FormPage, { FormSection } from "@/components/FormPage";
import RichDescriptionEditor from "@/components/RichDescriptionEditor";
import { toast } from "sonner";
import { uploadBanner } from "@/services/uploadService";
import { useAdmin } from "@/hooks/use-admin";
import { initiatePayment, waitForPayment } from "@/lib/payments";
import { getPrice, useSiteConfig } from "@/hooks/use-site-config";

const CATEGORIES = [
  { key: "politician", label: "Politician / Voting" },
  { key: "business", label: "Business" },
  { key: "ngo", label: "NGO / Cause" },
  { key: "other", label: "Other" },
];

const KENYAN_COUNTIES = [
  "Mombasa","Kwale","Kilifi","Tana River","Lamu","Taita-Taveta","Garissa","Wajir","Mandera",
  "Marsabit","Isiolo","Meru","Tharaka-Nithi","Embu","Kitui","Machakos","Makueni","Nyandarua",
  "Nyeri","Kirinyaga","Murang'a","Kiambu","Turkana","West Pokot","Samburu","Trans Nzoia",
  "Uasin Gishu","Elgeyo-Marakwet","Nandi","Baringo","Laikipia","Nakuru","Narok","Kajiado",
  "Kericho","Bomet","Kakamega","Vihiga","Bungoma","Busia","Siaya","Kisumu","Homa Bay",
  "Migori","Kisii","Nyamira","Nairobi",
];

const COUNTRIES = ["Kenya","Uganda","Tanzania","Rwanda","Burundi","South Sudan","Ethiopia","Somalia"];

const KE_POSITIONS = [
  "President","Deputy President","Governor","Deputy Governor","Senator","Member of Parliament",
  "Woman Representative","Member of County Assembly (MCA)","Ward Representative",
];

/** The days are granted by fulfil_payment in the database; keep both in step. */

const CreateBannerPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const isPoliticalFlow = location.pathname.startsWith("/politics");

  const { user, loading: authLoading } = useAuth();
  const { isAdmin } = useAdmin();
  const { data: siteConfig } = useSiteConfig();
  const [submitting, setSubmitting] = useState(false);
  const [imgFiles, setImgFiles] = useState<File[]>([]);
  const [imgPreviews, setImgPreviews] = useState<string[]>([]);
  const [nonPoliticalCount, setNonPoliticalCount] = useState(0);
  const [mpesaPhone, setMpesaPhone] = useState("");
  const [paymentMessage, setPaymentMessage] = useState("");

  const [form, setForm] = useState({
    business_name: "",
    description: "",
    target_url: "",
    category: isPoliticalFlow ? "politician" : "business",
    is_voting_enabled: false,
    country: "Kenya",
    county: "",
    // politician-only
    running_position: "",
    party_name: "",
    party_color: "#1B5E20",
    candidate_number: "",
    slogan: "",
    manifesto_text: "",
    is_listed: true,
  });
  const [parties, setParties] = useState<Array<{ id: string; name: string; color: string | null }>>([]);
  const [priceTier, setPriceTier] = useState<number>(isPoliticalFlow ? 1000 : 500);
  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("political_parties" as any)
        .select("id,name,color")
        .eq("country", form.country)
        .order("name");
      setParties((data as any) || []);
    })();
  }, [form.country]);

  useEffect(() => {
    if (!authLoading && !user) {
      toast.error("Please sign in");
      navigate("/login?redirect=/banners/new");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!user) return;
    const loadCount = async () => {
      const { count } = await supabase
        .from("banner_campaigns" as any)
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .neq("category", "politician");
      setNonPoliticalCount(count || 0);
    };
    loadCount();
  }, [user]);

  const handleImages = (files: FileList | null) => {
    const selected = Array.from(files || []).slice(0, 3);
    setImgFiles(selected);
    setImgPreviews(selected.map((file) => URL.createObjectURL(file)));
  };

  const removeImage = (index: number) => {
    setImgFiles((prev) => prev.filter((_, i) => i !== index));
    setImgPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!form.business_name.trim() || imgFiles.length === 0) {
      toast.error("Name and at least one image are required");
      return;
    }
    setSubmitting(true);
    let saved = false;
    try {
      const uploadedImages: string[] = [];
      for (const file of imgFiles) {
        uploadedImages.push(await uploadBanner(file));
      }

      const price = calculateBannerPrice();
      if (price > 0 && !mpesaPhone.trim()) {
        toast.error("Enter your M-Pesa phone number");
        setSubmitting(false);
        return;
      }

      const { data, error } = await supabase
        .from("banner_campaigns" as any)
        .insert({
          user_id: user.id,
          business_name: form.business_name.trim(),
          description: form.description.trim() || null,
          target_url: form.target_url.trim() || `https://www.kenyaadverts.com/banners`,
          category: form.category,
          is_voting_enabled: form.is_voting_enabled,
          banner_image: uploadedImages[0],
          gallery_images: uploadedImages,
          position: "showcase",
          status: price > 0 ? "pending_payment" : "active",
          is_listed: form.is_listed,
          package_type: price > 0 ? "banner_creation" : "self_serve",
          amount_paid: price > 0 ? 0 : price,
          country: form.country || "Kenya",
          county: form.county.trim() || null,
          running_position: form.category === "politician" ? form.running_position.trim() || null : null,
          party_name: form.category === "politician" ? form.party_name.trim() || null : null,
          party_color: form.category === "politician" ? form.party_color || null : null,
          candidate_number: form.category === "politician" ? form.candidate_number.trim() || null : null,
          slogan: form.category === "politician" ? form.slogan.trim() || null : null,
          manifesto_points: form.category === "politician" && form.manifesto_text.trim()
            ? form.manifesto_text.split("\n").map(s => s.trim()).filter(Boolean).slice(0, 8)
            : null,
        } as any)
        .select("slug,id")
        .single();
      if (error) throw error;
      saved = price > 0;

      if (price > 0) {
        setPaymentMessage("Sending the payment to your phone");
        const result = await initiatePayment({
          phone: mpesaPhone,
          amount: price,
          package_type: "banner_creation",
          banner_id: (data as any).id,
          user_id: user.id,
        });
        toast.success("Check your phone and enter your M-Pesa PIN");
        setPaymentMessage("Waiting for M-Pesa");
        const status = await waitForPayment(result.transaction_id);
        if (status === "completed") {
          toast.success("Payment received. Your page is live.");
          navigate(`/${form.category === "politician" ? "politics" : "banners"}/${(data as any).slug || (data as any).id}`);
          return;
        }
        if (status === "failed") throw new Error("The M-Pesa payment did not go through");
        toast.info("Payment is still pending. Your banner will publish automatically after confirmation.");
        navigate("/my-campaigns");
        return;
      }

      toast.success(form.category === "politician" ? "Campaign published!" : "Banner published!");
      navigate(`/${form.category === "politician" ? "politics" : "banners"}/${(data as any).slug || (data as any).id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not publish. Try again.");
      if (saved) {
        toast.info("Your page is saved. Pay for it here when you are ready.");
        navigate("/my-campaigns");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const isPolitician = form.category === "politician";
  const calculateBannerPrice = () => {
    if (form.category === "politician") {
      const configuredFee = getPrice(siteConfig, "post_politics_fee", priceTier);
      return configuredFee > 0 ? configuredFee : priceTier;
    }
    if (isAdmin) return 0;
    if (siteConfig?.require_payment_banner === "true") return getPrice(siteConfig, "post_banner_fee", priceTier) || priceTier;
    return nonPoliticalCount === 0 ? 0 : priceTier;
  };
  const bannerPrice = calculateBannerPrice();
  const priceTiers = isPolitician ? POLITICS_PAGE_PRICES : BANNER_PAGE_PRICES;
  useEffect(() => {
    // Reset tier when switching category
    setPriceTier(isPolitician ? 1000 : 500);
  }, [isPolitician]);
  // Politicians don't use on-site voting (Kenya holds official elections elsewhere)
  useEffect(() => {
    if (isPolitician && form.is_voting_enabled) {
      setForm(f => ({ ...f, is_voting_enabled: false }));
    }
  }, [isPolitician]);

  return (
    <FormPage
      title={isPoliticalFlow ? "Post your campaign" : "Make a banner page"}
      line={isPoliticalFlow ? "Your poster, slogan and plans on one page that voters can open and share." : "A page for your business, offer or cause that you can share anywhere."}
      canonical={`https://www.kenyaadverts.com/${isPoliticalFlow ? "politics" : "banners"}/new`}
    >
        <form onSubmit={onSubmit} className="mt-8 space-y-8">
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <label className={`relative block w-full cursor-pointer overflow-hidden bg-card ${isPolitician && imgPreviews[0] ? "mx-auto aspect-[4/5] max-w-sm" : "aspect-[2/1] sm:aspect-[3/1]"}`}>
              {imgPreviews[0] ? (
                <img src={imgPreviews[0]} alt="Preview" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-foreground">
                  <ImagePlus className="h-7 w-7 text-primary" />
                  <span className="text-sm font-medium">
                    {isPolitician ? "Add up to 3 posters" : "Add up to 3 banner images"}
                  </span>
                </div>
              )}
              <input type="file" accept="image/*" multiple onChange={(e) => handleImages(e.target.files)} className="absolute inset-0 cursor-pointer opacity-0" />
            </label>
            {imgPreviews.length > 0 && (
              <div className="flex gap-2 overflow-x-auto border-t border-border bg-card p-3">
                {imgPreviews.map((src, index) => (
                  <div key={src} className="relative h-20 w-24 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                    <img src={src} alt={`Banner image ${index + 1}`} className="h-full w-full object-cover" />
                    <button type="button" onClick={() => removeImage(index)} className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-background/90 text-foreground shadow">
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <p className="!mt-2 text-sm text-muted-foreground">{isPolitician ? "A tall poster looks best, about 1080 by 1350." : "A wide picture looks best, about 1200 by 400."} The first one is the cover.</p>

          <FormSection title="What people read">
            <div>
              <Label>{isPolitician ? "Candidate / Campaign name" : "Banner / Business name"}</Label>
              <Input className="mt-1.5"
                placeholder={isPolitician ? "Candidate name and seat" : "e.g. Acme Roofing"}
                value={form.business_name}
                onChange={(e) => setForm({ ...form, business_name: e.target.value })}
                required
              />
            </div>
            <div>
              <Label>Description</Label>
              <RichDescriptionEditor
                value={form.description}
                onChange={(description) => setForm({ ...form, description })}
                placeholder={isPolitician ? "Your manifesto, slogan, or message to voters" : "Tell visitors more about your campaign or offer"}
              />
            </div>
            <div>
              <Label>Your website, if you have one</Label>
              <Input className="mt-1.5" type="url" placeholder="https://yoursite.co.ke" value={form.target_url} onChange={(e) => setForm({ ...form, target_url: e.target.value })} />
            </div>
            {!isPolitician && (
              <div className="flex items-center justify-between rounded-lg border border-border p-4">
                <div>
                  <Label>Let visitors vote</Label>
                  <p className="text-sm text-muted-foreground">Each visitor can vote once.</p>
                </div>
                <Switch checked={form.is_voting_enabled} onCheckedChange={(v) => setForm({ ...form, is_voting_enabled: v })} />
              </div>
            )}
            <div className="flex items-start justify-between gap-3 rounded-lg border border-border p-4">
              <div>
                <Label>Show in the public list</Label>
                <p className="text-sm text-muted-foreground">Turn off to share it only by its link.</p>
              </div>
              <Switch checked={form.is_listed} onCheckedChange={(v) => setForm({ ...form, is_listed: v })} />
            </div>
          </FormSection>

          <FormSection title="Who it is for">
            {!isPoliticalFlow && (
              <div>
                <Label>Category</Label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="mt-1.5 w-full border border-input bg-background px-3"
                >
                  {CATEGORIES.filter(c => c.key !== "politician").map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <Label className="mb-1.5 block">Country</Label>
                <select value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value, county: "" })}
                  className="mt-1.5 w-full border border-input bg-background px-3">
                  {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <Label>County / Region</Label>
                {form.country === "Kenya" ? (
                  <select value={form.county} onChange={(e) => setForm({ ...form, county: e.target.value })}
                    className="mt-1.5 w-full border border-input bg-background px-3">
                    <option value="">All of Kenya</option>
                    {KENYAN_COUNTIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                ) : (
                  <Input className="mt-1.5" placeholder="Region (optional)" value={form.county} onChange={(e) => setForm({ ...form, county: e.target.value })} />
                )}
              </div>
            </div>
          </FormSection>

          {isPolitician && (
            <FormSection title="Your campaign">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <Label>Seat you are running for</Label>
                  <Input className="mt-1.5" list="ke-positions" placeholder="e.g. Member of Parliament" value={form.running_position} onChange={(e) => setForm({ ...form, running_position: e.target.value })} />
                  <datalist id="ke-positions">
                    <option value="President" />
                    <option value="Governor" />
                    <option value="Senator" />
                    <option value="Member of Parliament" />
                    <option value="Woman Representative" />
                    <option value="Member of County Assembly (MCA)" />
                  </datalist>
                </div>
                <div>
                  <Label>Party</Label>
                  <select
                    value={form.party_name}
                    onChange={(e) => {
                      const selected = parties.find(p => p.name === e.target.value);
                      setForm({ ...form, party_name: e.target.value, party_color: selected?.color || form.party_color });
                    }}
                    className="mt-1.5 w-full border border-input bg-background px-3"
                  >
                    <option value="">Independent</option>
                    {parties.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
                  </select>
                </div>
                <div>
                  <Label>Party colour</Label>
                  <div className="flex items-center gap-2">
                    <input type="color" value={form.party_color} onChange={(e) => setForm({ ...form, party_color: e.target.value })} className="h-10 w-14 cursor-pointer rounded-md border border-input bg-background" />
                    <Input className="mt-1.5" value={form.party_color} onChange={(e) => setForm({ ...form, party_color: e.target.value })} />
                  </div>
                </div>
                <div>
                  <Label>Candidate / Ballot number</Label>
                  <Input className="mt-1.5" placeholder="e.g. 03" value={form.candidate_number} onChange={(e) => setForm({ ...form, candidate_number: e.target.value })} />
                </div>
              </div>
              <div>
                <Label>Slogan</Label>
                <Input className="mt-1.5" placeholder="A few words people will remember" value={form.slogan} onChange={(e) => setForm({ ...form, slogan: e.target.value })} />
              </div>
              <div>
                <Label>Manifesto highlights (one per line, max 8)</Label>
                <textarea className="min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm" placeholder={"Better roads in every ward\nClean water in every home\nYouth empowerment fund"} value={form.manifesto_text} onChange={(e) => setForm({ ...form, manifesto_text: e.target.value })} />
              </div>
            </FormSection>
          )}

          <FormSection title={bannerPrice ? "Choose how long it runs" : "Ready to publish"} line={bannerPrice ? undefined : isAdmin ? "Free, because you are staff." : "Your first banner page is free and stays up until you remove it."}>
            {bannerPrice > 0 && (
              <>
                <div className="grid gap-3 sm:grid-cols-3">
                  {priceTiers.map((tier) => (
                    <button key={tier.price} type="button" aria-pressed={priceTier === tier.price} onClick={() => setPriceTier(tier.price)} className={`rounded-xl border p-4 text-left transition-colors ${priceTier === tier.price ? "border-primary bg-primary/10" : "border-border bg-card hover:border-primary/50"}`}>
                      <span className="block font-heading text-xl font-bold leading-tight text-foreground">{tier.days} days</span>
                      <span className="mt-0.5 block text-base text-muted-foreground">KSh {tier.price.toLocaleString()}</span>
                    </button>
                  ))}
                </div>
                <div>
                  <Label htmlFor="banner-mpesa">M-Pesa number</Label>
                  <Input id="banner-mpesa" type="tel" placeholder="0712 345 678" value={mpesaPhone} onChange={(e) => setMpesaPhone(e.target.value)} className="mt-1.5" />
                  <p className="mt-1.5 text-sm text-muted-foreground">The page goes up as soon as M-Pesa confirms the payment.</p>
                  {paymentMessage && <p role="status" className="mt-2 text-[15px] font-semibold text-primary">{paymentMessage}</p>}
                </div>
              </>
            )}
          </FormSection>

          <Button type="submit" className="h-12 w-full text-base font-bold sm:w-auto sm:px-10" disabled={submitting}>
            {submitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{bannerPrice > 0 ? "Waiting for M-Pesa" : "Publishing"}</> : bannerPrice > 0 ? `Pay KSh ${bannerPrice.toLocaleString()} and publish` : "Publish"}
          </Button>
        </form>
    </FormPage>
  );
};

export default CreateBannerPage;
