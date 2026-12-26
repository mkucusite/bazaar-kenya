import { useEffect, useState } from "react";
import SEOHead from "@/components/SEOHead";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORIES, KENYA_COUNTIES } from "@/data/mockData";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { uploadAdPhoto } from "@/services/uploadService";
import { initiatePayment, waitForPayment } from "@/lib/payments";
import { Camera, ChevronRight, Loader2, MapPinned, Navigation, X } from "lucide-react";
import { CATEGORY_PHOTOS } from "@/data/section-photos";
import { myPhone } from "@/lib/my-phone";
import { compressImages } from "@/lib/image-compress";
import { useSiteConfig, getPrice } from "@/hooks/use-site-config";
import { getFieldsForCategory } from "@/lib/category-fields";
import RichDescriptionEditor from "@/components/RichDescriptionEditor";

const STEPS = ["Category", "Photos", "Details", "Post"];

type DraftPayload = {
  step: number;
  selectedCategory: string;
  selectedSubcategory: string;
  title: string;
  description: string;
  price: string;
  negotiable: boolean;
  condition: string;
  county: string;
  town: string;
  phone: string;
  whatsapp: string;
  storeAddress: string;
  mapUrl: string;
  storeLatitude: string;
  storeLongitude: string;
  selectedPackage: string;
  mpesaPhone: string;
  isListed?: boolean;
  dynamicFieldValues?: Record<string, string>;
};

const PostAdPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: siteConfig } = useSiteConfig();
  const [step, setStep] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedSubcategory, setSelectedSubcategory] = useState("");
  const [expandedCat, setExpandedCat] = useState<string | null>(null);
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [mainPhotoIndex, setMainPhotoIndex] = useState(0);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [negotiable, setNegotiable] = useState(false);
  const [condition, setCondition] = useState("");
  const [county, setCounty] = useState("");
  const [town, setTown] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [storeAddress, setStoreAddress] = useState("");
  const [mapUrl, setMapUrl] = useState("");
  const [storeLatitude, setStoreLatitude] = useState("");
  const [storeLongitude, setStoreLongitude] = useState("");
  const [selectedPackage, setSelectedPackage] = useState("standard");
  const [mpesaPhone, setMpesaPhone] = useState("");
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [postedAdId, setPostedAdId] = useState<string | null>(null);
  const [draftRestored, setDraftRestored] = useState(false);
  const [creditsBalance, setCreditsBalance] = useState<number | null>(null);
  const [useCredits, setUseCredits] = useState(false);
  const [dynamicFieldValues, setDynamicFieldValues] = useState<Record<string, string>>({});
  const [isListed, setIsListed] = useState(true);

  const draftKey = user ? `post-ad-draft:${user.id}` : null;
  const dynamicFields = getFieldsForCategory(selectedCategory, selectedSubcategory);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [step, success]);

  useEffect(() => {
    if (!user || !draftKey) {
      setDraftRestored(true);
      return;
    }

    const raw = localStorage.getItem(draftKey);
    if (!raw) {
      setDraftRestored(true);
      return;
    }

    try {
      const draft = JSON.parse(raw) as DraftPayload;
      setStep(draft.selectedCategory ? 1 : 0); // Photos are not kept in a draft.
      setSelectedCategory(draft.selectedCategory || "");
      setSelectedSubcategory(draft.selectedSubcategory || "");
      setTitle(draft.title || "");
      setDescription(draft.description || "");
      setPrice(draft.price || "");
      setNegotiable(Boolean(draft.negotiable));
      setCondition(draft.condition || "");
      setCounty(draft.county || "");
      setTown(draft.town || "");
      setPhone(draft.phone || "");
      setWhatsapp(draft.whatsapp || "");
      setStoreAddress(draft.storeAddress || "");
      setMapUrl(draft.mapUrl || "");
      setStoreLatitude(draft.storeLatitude || "");
      setStoreLongitude(draft.storeLongitude || "");
      setSelectedPackage(draft.selectedPackage || "standard");
      setMpesaPhone(draft.mpesaPhone || "");
      setIsListed(draft.isListed !== false);
      setDynamicFieldValues(draft.dynamicFieldValues || {});

      if (draft.title) toast({ title: "We kept your unfinished ad", description: "Add the photos again to continue." });
    } catch {
      localStorage.removeItem(draftKey);
    } finally {
      setDraftRestored(true);
    }
  }, [user, draftKey]);

  useEffect(() => {
    if (!user || !draftRestored || !draftKey || success) return;

    const draft: DraftPayload = {
      step,
      selectedCategory,
      selectedSubcategory,
      title,
      description,
      price,
      negotiable,
      condition,
      county,
      town,
      phone,
      whatsapp,
      storeAddress,
      mapUrl,
      storeLatitude,
      storeLongitude,
      selectedPackage,
      mpesaPhone,
      isListed,
      dynamicFieldValues,
    };

    localStorage.setItem(draftKey, JSON.stringify(draft));
  }, [
    user,
    draftRestored,
    draftKey,
    success,
    step,
    selectedCategory,
    selectedSubcategory,
    title,
    description,
    price,
    negotiable,
    condition,
    county,
    town,
    phone,
    whatsapp,
    storeAddress,
    mapUrl,
    storeLatitude,
    storeLongitude,
    selectedPackage,
    mpesaPhone,
    isListed,
    dynamicFieldValues,
  ]);

  useEffect(() => {
    setDynamicFieldValues((prev) => {
      const allowedKeys = new Set(dynamicFields.map((field) => field.key));
      return Object.fromEntries(Object.entries(prev).filter(([key]) => allowedKeys.has(key)));
    });
  }, [selectedCategory, selectedSubcategory]);

  useEffect(() => {
    const loadProfile = async () => {
      if (!user || !draftRestored) return;

      const saved = await myPhone();
      if (saved) {
        setPhone((prev) => prev || saved);
        setWhatsapp((prev) => prev || saved);
        setMpesaPhone((prev) => prev || saved);
      }

      const { data: business } = await supabase
        .from("business_profiles")
        .select("location, phone, whatsapp")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle();

      if (business) {
        if (business.phone) setPhone((prev) => prev || business.phone || "");
        if (business.whatsapp) setWhatsapp((prev) => prev || business.whatsapp || "");
      }

      const { data: lastAd } = await supabase
        .from("ads")
        .select("county, town, phone, whatsapp")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (lastAd) {
        if (lastAd.county) setCounty((prev) => prev || lastAd.county);
        if (lastAd.town) setTown((prev) => prev || lastAd.town);
        if (lastAd.phone) setPhone((prev) => prev || lastAd.phone);
        if (lastAd.whatsapp) setWhatsapp((prev) => prev || lastAd.whatsapp);
      }
    };

    loadProfile();
  }, [user, draftRestored]);

  // Load credit balance
  useEffect(() => {
    if (!user) return;
    supabase
      .from("credits")
      .select("balance")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => setCreditsBalance(data?.balance ?? 0));
  }, [user]);

  const resetForm = () => {
    setStep(0);
    setSelectedCategory("");
    setSelectedSubcategory("");
    setExpandedCat(null);
    setPhotos([]);
    setPhotoPreviews([]);
    setMainPhotoIndex(0);
    setTitle("");
    setDescription("");
    setPrice("");
    setNegotiable(false);
    setCondition("");
    setCounty("");
    setTown("");
    setPhone("");
    setWhatsapp("");
    setStoreAddress("");
    setMapUrl("");
    setStoreLatitude("");
    setStoreLongitude("");
    setSelectedPackage("standard");
    setMpesaPhone("");
    setDynamicFieldValues({});
    setPaymentLoading(false);
    setPaymentStatus(null);
    setSuccess(false);
    setPublishing(false);
    setPostedAdId(null);
    if (draftKey) localStorage.removeItem(draftKey);
  };

  if (!user) return null;

  const handlePhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = ""; // Reset so the same file can be re-picked
    if (files.length === 0) return;

    const valid = files.filter((f) => f.size <= 25 * 1024 * 1024 && /^image\//i.test(f.type));
    const rejected = files.length - valid.length;
    if (rejected > 0) {
      toast({ title: `${rejected} file(s) skipped`, description: "Only images under 25MB are supported.", variant: "destructive" });
    }
    if (valid.length === 0) return;

    try {
      const compressed = await compressImages(valid);
      const nextPhotos = [...photos, ...compressed].slice(0, 5);
      setPhotos(nextPhotos);
      // Revoke old preview URLs to free memory
      photoPreviews.forEach((u) => { try { URL.revokeObjectURL(u); } catch {} });
      setPhotoPreviews(nextPhotos.map((f) => URL.createObjectURL(f)));

      if (nextPhotos.length === 0) setMainPhotoIndex(0);
      else if (mainPhotoIndex >= nextPhotos.length) setMainPhotoIndex(0);
    } catch (err: any) {
      toast({ title: "Couldn't process photo", description: "Try a smaller image or one at a time.", variant: "destructive" });
    }
  };

  const removePhoto = (idx: number) => {
    const nextPhotos = photos.filter((_, i) => i !== idx);
    const nextPreviews = photoPreviews.filter((_, i) => i !== idx);

    setPhotos(nextPhotos);
    setPhotoPreviews(nextPreviews);

    if (idx === mainPhotoIndex) setMainPhotoIndex(0);
    else if (idx < mainPhotoIndex) setMainPhotoIndex((prev) => prev - 1);
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast({ title: "Location is not supported on this device", variant: "destructive" });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const lat = coords.latitude.toFixed(6);
        const lng = coords.longitude.toFixed(6);
        setStoreLatitude(lat);
        setStoreLongitude(lng);
        setMapUrl(`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`);
        setStoreAddress((prev) => prev || [town, county].filter(Boolean).join(", "));
        toast({ title: "Map pin added", description: "Buyers will see your pickup or store location on the listing." });
      },
      () => toast({ title: "Could not get your location", description: "You can paste a map link instead.", variant: "destructive" }),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  };

  const publishAd = async (): Promise<string | null> => {
    const finalDescription = description.trim();
    setPublishing(true);
    setUploadProgress(0);


    const imageUrls: string[] = [];
    const orderedPhotos = photos.length
      ? [photos[mainPhotoIndex], ...photos.filter((_, idx) => idx !== mainPhotoIndex)]
      : [];

    const totalPhotos = orderedPhotos.length || 1;
    for (let i = 0; i < orderedPhotos.length; i++) {
      const photo = orderedPhotos[i];
      let url: string | null = null;
      for (let attempt = 0; attempt < 3 && !url; attempt++) {
        try { url = await uploadAdPhoto(photo); } catch (err) { console.error("Upload failed for photo:", err); }
      }
      if (url) imageUrls.push(url);
      setUploadProgress(Math.round(((i + 1) / totalPhotos) * 100));
    }

    if (orderedPhotos.length > 0 && imageUrls.length === 0) {
      setPublishing(false);
      setPaymentLoading(false);
      toast({ title: "Photos could not upload", description: "Check your connection and try again.", variant: "destructive" });
      return null;
    }

    // Resolve category_id and subcategory_id
    let categoryId: string | null = null;
    let subcategoryId: string | null = null;

    // Build attributes JSONB from dynamic fields (only non-empty values)
    const attributesPayload: Record<string, string> = {};
    for (const field of dynamicFields) {
      const value = dynamicFieldValues[field.key]?.trim();
      if (value) attributesPayload[field.key] = value;
    }
    if (storeAddress.trim()) attributesPayload.store_address = storeAddress.trim();
    if (mapUrl.trim()) attributesPayload.store_map_url = mapUrl.trim();
    if (storeLatitude.trim()) attributesPayload.store_latitude = storeLatitude.trim();
    if (storeLongitude.trim()) attributesPayload.store_longitude = storeLongitude.trim();

    if (selectedCategory) {
      const { data: catRow } = await supabase.from("categories").select("id").eq("name", selectedCategory).maybeSingle();
      if (catRow) {
        categoryId = catRow.id;
        if (selectedSubcategory) {
          const { data: subRow } = await supabase.from("subcategories").select("id").eq("category_id", catRow.id).eq("name", selectedSubcategory).maybeSingle();
          if (subRow) subcategoryId = subRow.id;
        }
      }
    }

    const { data, error } = await supabase
      .from("ads")
      .insert({
        user_id: user.id,
        title,
        description: finalDescription,
        price: Number(price) || 0,
        is_negotiable: negotiable,
        condition: condition || null,
        county,
        town,
        phone,
        whatsapp: whatsapp || null,
        images: imageUrls,
        status: "active",
        category_id: categoryId,
        subcategory_id: subcategoryId,
        attributes: attributesPayload,
        is_listed: isListed,
      } as any)
      .select("id, ad_code, slug")
      .single();

    if (error) {
      setPublishing(false);
      setPaymentLoading(false);
      toast({ title: "Error posting ad", description: error.message, variant: "destructive" });
      return null;
    }

    if (draftKey) localStorage.removeItem(draftKey);
    setPostedAdId(data?.id || null);
    setPaymentLoading(false);
    setPublishing(false);
    setSuccess(true);
    toast({ title: "Your ad is live" });
    return data?.id || null;
  };

  const handleSubmit = async () => {
    // The ad goes live first, so a failed payment never costs the seller their listing.
    const adId = await publishAd();
    if (!adId || selectedPackage === "standard") return;
    const price = selectedPackage === "silver" ? silverPrice : goldPrice;
    const credits = useCredits && creditsBalance ? Math.min(creditsBalance, price) : 0;
    try {
      const result = await initiatePayment({
        phone: mpesaPhone, amount: price - credits, credits_used: credits, package_type: selectedPackage, ad_id: adId, user_id: user!.id,
      });
      if (result.status !== "completed") {
        setPaymentStatus("pending");
        toast({ title: "Check your phone", description: "Enter your M-Pesa PIN to finish the upgrade." });
        const status = await waitForPayment(result.transaction_id);
        setPaymentStatus(status);
        if (status !== "completed") {
          toast({ title: "Your ad is live, but the upgrade was not paid", description: "You can upgrade it any time from My ads.", variant: "destructive" });
          return;
        }
      }
      setPaymentStatus("completed");
      toast({ title: `${selectedPackage === "gold" ? "Gold" : "Silver"} is on` });
    } catch (err: any) {
      toast({ title: "Your ad is live, but the upgrade did not start", description: err?.message, variant: "destructive" });
    }
  };

  const silverPrice = getPrice(siteConfig, "boost_silver_price", 299);
  const goldPrice = getPrice(siteConfig, "boost_gold_price", 599);

  const getPackageDisplayPrice = (pkgId: string, basePrice: string) => {
    if (!useCredits || !creditsBalance || creditsBalance <= 0) return basePrice;
    if (pkgId === "silver") {
      const discount = Math.min(creditsBalance, silverPrice);
      return `KSh ${silverPrice - discount}`;
    }
    if (pkgId === "gold") {
      const discount = Math.min(creditsBalance, goldPrice);
      return `KSh ${goldPrice - discount}`;
    }
    return basePrice;
  };

  const packages = [
    { id: "standard", name: "Free ad", price: "KSh 0", text: "In its category and in search, until you hide it." },
    { id: "silver", name: "Silver", price: `KSh ${silverPrice}`, text: "Promoted label and a higher place in results for 7 days." },
    { id: "gold", name: "Gold", price: `KSh ${goldPrice}`, text: "Featured label and the top places for 14 days." },
  ];

  const hideCondition = /event|job|service/i.test(`${selectedCategory} ${selectedSubcategory}`);
  const priceText = /event/i.test(selectedSubcategory) ? "Ticket price in KSh" : /job/i.test(selectedCategory) ? "Salary in KSh a month" : /service/i.test(selectedCategory) ? "Price from, in KSh" : "Price in KSh";
  const choices = CATEGORIES.find((c) => c.name === expandedCat);
  const back = (to: number) => <Button variant="outline" onClick={() => setStep(to)} className="h-12 px-6" disabled={publishing}>Back</Button>;

  if (success) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <Navbar />
        <main className="container-app flex-1 py-12 md:py-20">
          <div className="mx-auto grid max-w-3xl items-center gap-8 md:grid-cols-[260px_1fr] md:gap-12">
            {photoPreviews[mainPhotoIndex] && <img src={photoPreviews[mainPhotoIndex]} alt="" className="aspect-[4/3] w-full rounded-2xl bg-muted object-cover" />}
            <div>
              <h1 className="text-balance font-heading text-[30px] font-bold leading-tight tracking-tight text-foreground md:text-[40px]">Your ad is live</h1>
              <p className="mt-2 text-pretty text-base leading-relaxed text-muted-foreground">"{title}" can be found in {selectedCategory || "the marketplace"}. Buyers will call or WhatsApp {phone}.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button onClick={() => navigate(postedAdId ? `/my-ads?highlight=${postedAdId}` : "/my-ads")} className="h-12 px-6 font-bold">See it in my ads</Button>
                <Button variant="outline" onClick={resetForm} className="h-12 px-6">Post another</Button>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title="Post a Free Ad — Sell on KenyaAdvert" description="Post your ad for free on KenyaAdvert. Sell phones, cars, electronics, property, services and more to buyers across all 47 counties in Kenya." canonical="https://www.kenyaadverts.com/post-ad" ogImage="https://www.kenyaadverts.com/og/og-post-ad.png" keywords="post free ad Kenya, sell online Kenya, free classifieds Kenya, post ad Nairobi, sell phone Kenya, sell car Kenya, list item free, advertise online Kenya, create listing Kenya, sell electronics, sell property, sell services Kenya, KenyaAdvert post ad, free listing platform, sell fast Kenya, how to sell online Kenya, classified ad posting, Nairobi sell, Mombasa sell, upload photos ad, M-Pesa payment listing" />
      <Navbar />

      {publishing && (
        <div className="fixed inset-0 z-[70] bg-background/80 backdrop-blur-sm flex items-center justify-center px-4">
          <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-sm text-center">
            <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto mb-3" />
            <h3 className="font-heading font-semibold text-foreground mb-1">
              {uploadProgress < 100 ? "Uploading photos..." : paymentLoading ? "Waiting for M-Pesa..." : "Publishing your ad..."}
            </h3>
            {photos.length > 0 && uploadProgress < 100 && (
              <div className="mt-3 space-y-1">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Uploading {photos.length} photo{photos.length > 1 ? "s" : ""}...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                  <div className="bg-primary h-full rounded-full transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
                </div>
              </div>
            )}
            <p className="text-sm text-muted-foreground mt-2">Please wait, we are saving your listing.</p>
          </div>
        </div>
      )}

      <main className="container-app py-6 md:py-10">
        <div className={step === 0 ? "" : "mx-auto max-w-3xl"}>
          <header className="mb-7 md:mb-9">
            <h1 className="font-heading text-[30px] font-bold leading-tight tracking-tight text-foreground md:text-[40px]">{step === 0 ? "What are you selling?" : "Post an ad"}</h1>
            {step === 0
              ? <p className="mt-1.5 text-base text-muted-foreground">Pick a category. Posting is free.</p>
              : <p className="mt-1.5 text-base text-muted-foreground">{selectedCategory}, {selectedSubcategory} <button type="button" onClick={() => setStep(0)} className="ml-1 min-h-9 font-semibold text-primary underline-offset-4 hover:underline">Change</button></p>}
            <ol className="mt-5 grid grid-cols-4 gap-2" aria-label="Steps">
              {STEPS.map((s, i) => (
                <li key={s} aria-current={i === step ? "step" : undefined} className={`border-t-4 pt-2 text-sm ${i <= step ? "border-primary font-semibold text-foreground" : "border-border text-muted-foreground"}`}>{s}</li>
              ))}
            </ol>
          </header>

          {step === 0 && !choices && (
            <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
              {CATEGORIES.map((cat) => (
                <li key={cat.name}>
                  <button type="button" onClick={() => { setExpandedCat(cat.name); window.scrollTo({ top: 0 }); }} className="group block w-full text-left">
                    <span className="block overflow-hidden rounded-xl bg-muted">
                      {CATEGORY_PHOTOS[cat.name]
                        ? <img src={CATEGORY_PHOTOS[cat.name](480)} alt="" loading="lazy" width={320} height={240} className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                        : <span className="block aspect-[4/3]" />}
                    </span>
                    <span className="mt-2 block text-base font-semibold leading-tight text-foreground group-hover:text-primary">{cat.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {step === 0 && choices && (
            <section>
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-heading text-xl font-bold text-foreground">{choices.name}</h2>
                <Button variant="outline" onClick={() => setExpandedCat(null)} className="h-11">All categories</Button>
              </div>
              <ul className="mt-4 grid gap-x-8 border-t border-border sm:grid-cols-2 lg:grid-cols-3">
                {choices.subcategories.map((sub) => (
                  <li key={sub} className="border-b border-border">
                    <button
                      type="button"
                      onClick={() => { setSelectedCategory(choices.name); setSelectedSubcategory(sub); setStep(1); }}
                      className="flex min-h-14 w-full items-center justify-between gap-3 text-left text-base text-foreground transition-colors hover:text-primary"
                    >
                      {sub} <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {step === 1 && (
            <section>
              <h2 className="font-heading text-xl font-bold text-foreground">Add photos</h2>
              <p className="mt-1 text-base text-muted-foreground">Up to 5. Daylight and a plain background work best. Tap a photo to make it the cover.</p>
              <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photoPreviews.map((src, idx) => (
                  <li key={src} className="relative">
                    <button type="button" onClick={() => setMainPhotoIndex(idx)} aria-label={`Make photo ${idx + 1} the cover`} className={`block w-full overflow-hidden rounded-xl ${idx === mainPhotoIndex ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""}`}>
                      <img src={src} alt="" className="aspect-[4/3] w-full bg-muted object-cover" />
                    </button>
                    {idx === mainPhotoIndex && <span className="absolute left-2 top-2 rounded-md bg-primary px-2 py-1 text-xs font-bold leading-none text-primary-foreground">Cover</span>}
                    <button type="button" onClick={() => removePhoto(idx)} aria-label={`Remove photo ${idx + 1}`} className="absolute right-1.5 top-1.5 flex h-9 w-9 items-center justify-center rounded-full bg-card text-foreground shadow"><X className="h-4 w-4" /></button>
                  </li>
                ))}
                {photos.length < 5 && (
                  <li className={photos.length ? "" : "col-span-2 sm:col-span-3"}>
                    <label className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-card text-base font-semibold text-foreground transition-colors hover:border-primary ${photos.length ? "aspect-[4/3]" : "h-56"}`}>
                      <Camera className="h-6 w-6 text-primary" aria-hidden="true" /> {photos.length ? "Add more" : "Choose photos"}
                      <input type="file" accept="image/*" multiple onChange={handlePhotos} className="sr-only" />
                    </label>
                  </li>
                )}
              </ul>
              <div className="mt-8 flex gap-3">
                {back(0)}
                <Button onClick={() => setStep(2)} disabled={photos.length === 0} className="h-12 flex-1 text-base font-bold sm:flex-none sm:px-10">Next</Button>
              </div>
            </section>
          )}

          {step === 2 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-300 space-y-7">
              <div className="space-y-5">
                <h2 className="font-heading text-xl font-bold text-foreground">Describe it</h2>
                <div>
                  <Label className="text-sm font-medium">Title</Label>
                  <Input placeholder="e.g. Samsung Galaxy S24 Ultra 256GB" value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1.5 h-12 text-base" />
                </div>

                <div>
                  <Label className="mb-1.5 block text-sm font-medium">Description</Label>
                  <RichDescriptionEditor value={description} onChange={setDescription} />
                  <p className="mt-1.5 text-sm text-muted-foreground">Say how old it is, what is included and anything that does not work.</p>
                </div>

              </div>

              <div className="grid gap-5 border-t border-border pt-6 sm:grid-cols-2">
                <div>
                  <Label htmlFor="ad-price" className="text-sm font-medium">{priceText}</Label>
                  <Input id="ad-price" type="number" min={0} inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} className="mt-1.5 h-12 text-base" />
                  {!hideCondition && (
                    <label className="mt-1 flex min-h-11 cursor-pointer items-center gap-2.5 text-[15px] text-foreground">
                      <input type="checkbox" checked={negotiable} onChange={(e) => setNegotiable(e.target.checked)} className="h-5 w-5" /> Price can be negotiated
                    </label>
                  )}
                </div>
                {!hideCondition && (
                  <div>
                    <Label htmlFor="ad-condition" className="text-sm font-medium">Condition</Label>
                    <select id="ad-condition" value={condition} onChange={(e) => setCondition(e.target.value)} className="mt-1.5 h-12 w-full rounded-lg border border-input bg-background px-3 text-base">
                      <option value="">Does not apply</option>
                      <option value="New">New</option>
                      <option value="Slightly Used">Slightly used</option>
                      <option value="Used">Used</option>
                      <option value="Refurbished">Refurbished</option>
                    </select>
                  </div>
                )}
              </div>

              {dynamicFields.length > 0 && (
                <div className="space-y-5 border-t border-border pt-6">
                  <h3 className="font-heading text-xl font-bold text-foreground">{selectedSubcategory || selectedCategory} Details</h3>
                  <p className="-mt-3 text-[15px] text-muted-foreground">Fill in what applies. Buyers see these as a table on your ad.</p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {dynamicFields.map((field) => {
                      const colSpan = field.fullWidth ? "sm:col-span-2" : "";
                      const value = dynamicFieldValues[field.key] || "";
                      const setValue = (v: string) => setDynamicFieldValues((prev) => ({ ...prev, [field.key]: v }));

                      return (
                        <div key={field.key} className={colSpan}>
                          <Label className="text-sm font-medium">{field.label}</Label>
                          {field.type === "select" ? (
                            <select
                              value={value}
                              onChange={(e) => setValue(e.target.value)}
                              className="w-full h-12 mt-1.5 px-3 rounded-lg border border-input bg-background text-base"
                            >
                              <option value="">Please select one</option>
                              {(field.options || []).map((opt) => (
                                <option key={opt} value={opt}>{opt}</option>
                              ))}
                            </select>
                          ) : field.type === "textarea" ? (
                            <Textarea
                              placeholder={field.placeholder}
                              value={value}
                              onChange={(e) => setValue(e.target.value)}
                              className="mt-1.5 min-h-[80px] text-base"
                            />
                          ) : (
                            <Input
                              type={field.type === "number" ? "number" : field.type || "text"}
                              inputMode={field.type === "number" ? "numeric" : undefined}
                              placeholder={field.placeholder}
                              value={value}
                              onChange={(e) => setValue(e.target.value)}
                              className="mt-1.5 h-12 text-base"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-5 border-t border-border pt-6">
                <h3 className="font-heading text-xl font-bold text-foreground">Where and who to call</h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <Label className="text-sm font-medium">County</Label>
                    <select value={county} onChange={(e) => setCounty(e.target.value)} className="w-full h-12 mt-1.5 px-3 rounded-lg border border-input bg-background text-base">
                      <option value="">Select</option>
                      {KENYA_COUNTIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Town / Area</Label>
                    <Input placeholder="e.g. Westlands" value={town} onChange={(e) => setTown(e.target.value)} className="mt-1.5 h-12 text-base" />
                  </div>
                </div>

                <div className="space-y-3 rounded-lg border border-border/60 bg-muted/20 p-3">
                  <div className="flex items-start gap-2">
                    <MapPinned className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground">Store or pickup map</p>
                      <p className="text-xs text-muted-foreground">Optional, but it helps buyers find your shop, office, stall or pickup point faster.</p>
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Exact store / pickup point</Label>
                    <Input placeholder="e.g. Shop B12, Imenti House, Nairobi CBD" value={storeAddress} onChange={(e) => setStoreAddress(e.target.value)} className="mt-1.5 h-12 text-base" />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr,auto]">
                    <div>
                      <Label className="text-sm font-medium">Map link</Label>
                      <Input placeholder="Paste OpenStreetMap or Google Maps link" value={mapUrl} onChange={(e) => setMapUrl(e.target.value)} className="mt-1.5 h-12 text-base" />
                    </div>
                    <Button type="button" variant="outline" onClick={handleUseCurrentLocation} className="h-12 self-end gap-2">
                      <Navigation className="h-4 w-4" /> Use current
                    </Button>
                  </div>
                  {storeLatitude && storeLongitude && (
                    <p className="text-xs font-medium text-primary">Pin set: {storeLatitude}, {storeLongitude}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <Label className="text-sm font-medium">Phone</Label>
                    <Input placeholder="0712345678" value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1.5 h-12 text-base" />
                  </div>
                  <div>
                    <Label className="text-sm font-medium">WhatsApp</Label>
                    <Input placeholder="0712345678" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className="mt-1.5 h-12 text-base" />
                  </div>
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-3 border-t border-border pt-6">
                <input type="checkbox" checked={isListed} onChange={(e) => setIsListed(e.target.checked)} className="mt-0.5 h-5 w-5" />
                <span className="text-base leading-snug text-foreground">Show this ad in search and categories
                  <span className="block text-sm text-muted-foreground">Turn off to share it only by its link.</span>
                </span>
              </label>

              <div className="flex gap-3">
                {back(1)}
                <Button onClick={() => setStep(3)} disabled={!title.trim() || !county || phone.replace(/\D/g, "").length < 9} className="h-12 flex-1 text-base font-bold sm:flex-none sm:px-10">Next</Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <section className="grid gap-8 md:grid-cols-[1fr_240px] md:gap-10">
              <div>
                <h2 className="font-heading text-xl font-bold text-foreground">Choose how it shows</h2>
                <div className="mt-4 space-y-3" role="radiogroup" aria-label="Kind of ad">
                  {packages.map((pkg) => (
                    <button key={pkg.id} type="button" role="radio" aria-checked={selectedPackage === pkg.id} onClick={() => setSelectedPackage(pkg.id)} className={`flex w-full items-start gap-4 rounded-xl border p-4 text-left transition-colors ${selectedPackage === pkg.id ? "border-primary bg-primary/5" : "border-border bg-card hover:border-primary/50"}`}>
                      <span className={`mt-1 h-5 w-5 shrink-0 rounded-full border-2 ${selectedPackage === pkg.id ? "border-[6px] border-primary" : "border-muted-foreground/50"}`} aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-3 font-heading text-lg font-bold text-foreground">{pkg.name} <span className="shrink-0 text-base">{getPackageDisplayPrice(pkg.id, pkg.price)}</span></span>
                        <span className="mt-0.5 block text-[15px] leading-relaxed text-muted-foreground">{pkg.text}</span>
                      </span>
                    </button>
                  ))}
                </div>

                {selectedPackage !== "standard" && (
                  <div className="mt-6">
                    {Boolean(creditsBalance) && (
                      <label className="mb-3 flex min-h-11 cursor-pointer items-center gap-2.5 text-base text-foreground">
                        <input type="checkbox" checked={useCredits} onChange={(e) => setUseCredits(e.target.checked)} className="h-5 w-5" />
                        Use {Math.min(creditsBalance!, selectedPackage === "silver" ? silverPrice : goldPrice)} of your {creditsBalance} credits
                      </label>
                    )}
                    <Label htmlFor="ad-mpesa" className="text-sm font-medium">M-Pesa number</Label>
                    <Input id="ad-mpesa" type="tel" placeholder="0712 345 678" value={mpesaPhone} onChange={(e) => setMpesaPhone(e.target.value)} className="mt-1.5 h-12 text-base" />
                    <p className="mt-1.5 text-sm text-muted-foreground">Your ad goes live first. If the payment fails it stays up as a free ad.</p>
                  </div>
                )}

                <div className="mt-8 flex gap-3">
                  {back(2)}
                  <Button onClick={handleSubmit} disabled={paymentLoading || publishing || (selectedPackage !== "standard" && !mpesaPhone)} className="h-12 flex-1 text-base font-bold sm:flex-none sm:px-10">
                    {publishing ? "Publishing" : selectedPackage === "standard" ? "Post ad" : "Pay and post"}
                  </Button>
                </div>
              </div>

              <aside className="order-first md:order-none" aria-label="Your ad">
                {photoPreviews[mainPhotoIndex] && <img src={photoPreviews[mainPhotoIndex]} alt="" className="aspect-[4/3] w-full max-w-60 rounded-xl bg-muted object-cover" />}
                <p className="mt-3 font-heading text-lg font-bold text-foreground">{Number(price) > 0 ? `KSh ${Number(price).toLocaleString()}` : "Contact for price"}</p>
                <p className="mt-0.5 text-base leading-snug text-foreground">{title}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{[town, county].filter(Boolean).join(", ")}</p>
              </aside>
            </section>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default PostAdPage;
