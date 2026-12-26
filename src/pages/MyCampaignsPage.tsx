import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import AccountLayout from "@/components/account/AccountLayout";
import Loading from "@/components/account/Loading";
import FirstListing from "@/components/FirstListing";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { ImagePlus, Loader2, Trash2, X } from "lucide-react";
import PayDialog from "@/components/PayDialog";
import { getPrice, useSiteConfig } from "@/hooks/use-site-config";
import { BANNER_PAGE_PRICES, POLITICS_PAGE_PRICES } from "@/lib/promotion";
import RichDescriptionEditor from "@/components/RichDescriptionEditor";
import { uploadBanner } from "@/services/uploadService";

type Campaign = {
  id: string;
  package_type: string;
  banner_image: string;
  target_url: string;
  business_name: string;
  description?: string | null;
  gallery_images?: string[] | null;
  position: string;
  status: string;
  impressions: number;
  clicks: number;
  amount_paid: number;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  category?: string | null;
  slogan?: string | null;
  party_name?: string | null;
  candidate_number?: string | null;
  running_position?: string | null;
  manifesto_points?: string[] | null;
  is_voting_enabled?: boolean | null;
};

const statusNames: Record<string, string> = {
  active: "Live",
  pending_payment: "Waiting for payment",
  payment_failed: "Payment failed",
  expired: "Ended",
  paused: "Paused",
};

const positionNames: Record<string, string> = {
  homepage_top: "Homepage",
  search_results: "Search results",
  category_top: "Top of a category",
};

/** Placements sold on the Advertise page run for 30 days. */
const PLACEMENTS: Record<string, [string, number]> = {
  basic_banner: ["campaign_basic_banner_price", 500],
  featured_business: ["campaign_featured_business_price", 1000],
  category_sponsor: ["campaign_category_sponsor_price", 2000],
};

const statusOf = (c: Campaign) => (c.status === "active" && c.ends_at && new Date(c.ends_at).getTime() < Date.now() ? "expired" : c.status);
const canPay = (c: Campaign) => statusOf(c) !== "active" && (c.package_type === "banner_creation" || c.package_type in PLACEMENTS) && ["pending_payment", "payment_failed", "expired"].includes(statusOf(c));

const MyCampaignsPage = () => {
  const { data: config } = useSiteConfig();
  const [paying, setPaying] = useState<Campaign | null>(null);
  const { user } = useAuth();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [editBusinessName, setEditBusinessName] = useState("");
  const [editTargetUrl, setEditTargetUrl] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editImageFiles, setEditImageFiles] = useState<File[]>([]);
  const [editImagePreviews, setEditImagePreviews] = useState<string[]>([]);
  const [editSlogan, setEditSlogan] = useState("");
  const [editPartyName, setEditPartyName] = useState("");
  const [editCandidateNumber, setEditCandidateNumber] = useState("");
  const [editRunningPosition, setEditRunningPosition] = useState("");
  const [editManifestoText, setEditManifestoText] = useState("");
  const [editVotingEnabled, setEditVotingEnabled] = useState(false);

  useEffect(() => {
    if (!user) return;
    loadCampaigns();
  }, [user]);

  const loadCampaigns = async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("banner_campaigns" as any)
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      toast({ title: "Could not load campaigns", description: error.message, variant: "destructive" });
      setCampaigns([]);
    } else {
      setCampaigns(((data || []) as any) as Campaign[]);
    }

    setLoading(false);
  };

  const openEditDialog = (campaign: Campaign) => {
    setEditingCampaign(campaign);
    setEditBusinessName(campaign.business_name || "");
    setEditTargetUrl(campaign.target_url || "");
    setEditDescription(campaign.description || "");
    setEditImageFiles([]);
    setEditImagePreviews((campaign.gallery_images && campaign.gallery_images.length > 0) ? campaign.gallery_images.slice(0, 3) : (campaign.banner_image ? [campaign.banner_image] : []));
    setEditSlogan(campaign.slogan || "");
    setEditPartyName(campaign.party_name || "");
    setEditCandidateNumber(campaign.candidate_number || "");
    setEditRunningPosition(campaign.running_position || "");
    setEditManifestoText(Array.isArray(campaign.manifesto_points) ? campaign.manifesto_points.join("\n") : "");
    setEditVotingEnabled(!!campaign.is_voting_enabled);
    setIsEditOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!user || !editingCampaign) return;

    const businessName = editBusinessName.trim();
    const targetUrl = editTargetUrl.trim();

    if (!businessName) {
      toast({ title: "Business name is required", variant: "destructive" });
      return;
    }

    if (targetUrl) {
      try { new URL(targetUrl); } catch {
        toast({ title: "Please enter a valid URL", variant: "destructive" });
        return;
      }
    }

    setSaving(true);
    let galleryImages = editImagePreviews.slice(0, 3);
    try {
      if (editImageFiles.length > 0) {
        galleryImages = [];
        for (const file of editImageFiles) {
          galleryImages.push(await uploadBanner(file));
        }
      }
    } catch (err) {
      setSaving(false);
      toast({ title: "Could not upload image", description: err instanceof Error ? err.message : "", variant: "destructive" });
      return;
    }

    const isPolitical = (editingCampaign.category || "").toLowerCase() === "politician" || (editingCampaign.category || "").toLowerCase() === "political";
    const manifestoArr = isPolitical && editManifestoText.trim()
      ? editManifestoText.split("\n").map(s => s.trim()).filter(Boolean).slice(0, 8)
      : null;

    const updatePayload: any = {
      business_name: businessName,
      target_url: targetUrl || `https://www.kenyaadverts.com/banners`,
      description: editDescription.trim() || null,
      banner_image: galleryImages[0] || editingCampaign.banner_image,
      gallery_images: galleryImages,
      // Voting only relevant for politicians; force false for non-political
      is_voting_enabled: isPolitical ? editVotingEnabled : false,
      slogan: isPolitical ? (editSlogan.trim() || null) : null,
      party_name: isPolitical ? (editPartyName.trim() || null) : null,
      candidate_number: isPolitical ? (editCandidateNumber.trim() || null) : null,
      running_position: isPolitical ? (editRunningPosition.trim() || null) : null,
      manifesto_points: manifestoArr,
    };

    const { error } = await supabase
      .from("banner_campaigns" as any)
      .update(updatePayload)
      .eq("id", editingCampaign.id)
      .eq("user_id", user.id);

    setSaving(false);

    if (error) {
      toast({ title: "Could not update campaign", description: error.message, variant: "destructive" });
      return;
    }

    setCampaigns((prev) =>
      prev.map((campaign) =>
        campaign.id === editingCampaign.id
          ? { ...campaign, ...updatePayload }
          : campaign,
      ),
    );

    setIsEditOpen(false);
    setEditingCampaign(null);
    toast({ title: "Campaign updated" });
  };

  const handleDeleteCampaign = async (campaign: Campaign) => {
    if (!user) return;

    const confirmed = window.confirm(`Delete campaign \"${campaign.business_name}\"? This cannot be undone.`);
    if (!confirmed) return;

    setDeletingId(campaign.id);

    const { error } = await supabase
      .from("banner_campaigns" as any)
      .delete()
      .eq("id", campaign.id)
      .eq("user_id", user.id);

    setDeletingId(null);

    if (error) {
      toast({ title: "Could not delete campaign", description: error.message, variant: "destructive" });
      return;
    }

    setCampaigns((prev) => prev.filter((item) => item.id !== campaign.id));
    toast({ title: "Campaign deleted" });
  };

  return (
    <AccountLayout title="My campaigns" line={campaigns.length ? "Banners and political pages you have posted, with how many people saw them." : undefined} action={campaigns.length ? { to: "/advertise", label: "New campaign" } : undefined}>
      {loading ? <Loading /> : campaigns.length === 0 ? (
        <FirstListing
          title="Put your business in front of buyers"
          line="A banner on the homepage, beside search results or at the top of a category, for 30 days."
          action={{ to: "/advertise", label: "See banner prices" }}
          points={["Pay once by M-Pesa", "Count views and clicks on this page", "Your first self-made banner page is free"]}
        >
          <Link to="/banners/new" className="inline-flex h-12 items-center rounded-xl border border-border px-6 font-bold hover:border-primary">Make a banner page</Link>
        </FirstListing>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {campaigns.map((c) => (
            <li key={c.id} className="grid gap-4 py-6 md:grid-cols-[260px_1fr] md:gap-6">
              <img src={c.banner_image} alt="" className="aspect-[5/2] w-full rounded-xl bg-muted object-cover" loading="lazy" />
              <div className="min-w-0">
                <h2 className="truncate text-lg font-semibold text-foreground">{c.business_name}</h2>
                <p className="mt-0.5 text-[15px] text-muted-foreground">
                  <span className={`font-semibold ${statusOf(c) === "active" ? "text-primary" : c.status === "payment_failed" ? "text-destructive" : "text-foreground"}`}>{statusNames[statusOf(c)] || c.status.replace(/_/g, " ")}</span>
                  {positionNames[c.position] && `, ${positionNames[c.position].toLowerCase()}`}
                  {c.ends_at && statusOf(c) === "active" && `, until ${new Date(c.ends_at).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}`}
                </p>
                <p className="mt-2 text-[15px] text-foreground"><strong>{c.impressions.toLocaleString()}</strong> views, <strong>{c.clicks.toLocaleString()}</strong> clicks</p>
                <div className="mt-3 flex items-center gap-2">
                  {canPay(c) && <Button className="h-11 px-4 font-bold" onClick={() => setPaying(c)}>{statusOf(c) === "expired" ? "Run it again" : "Pay and publish"}</Button>}
                  <Button variant="outline" className="h-11 px-4" onClick={() => openEditDialog(c)}>Edit</Button>
                  <Button variant="ghost" size="icon" className="h-11 w-11 text-muted-foreground hover:text-destructive" aria-label={`Delete ${c.business_name}`} onClick={() => handleDeleteCampaign(c)} disabled={deletingId === c.id}>
                    {deletingId === c.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-[18px] w-[18px]" />}
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Campaign</DialogTitle>
            <DialogDescription>Update your campaign details and save changes.</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 max-h-[70vh] overflow-y-auto">
            <div className="space-y-2">
              <Label>Banner image</Label>
              <label className="relative block aspect-[3/1] w-full cursor-pointer overflow-hidden rounded-md border border-border bg-muted">
                {editImagePreviews[0] ? (
                  <img src={editImagePreviews[0]} alt="Banner" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-1 text-xs text-muted-foreground"><ImagePlus className="h-5 w-5" />Click to add up to 3 images</div>
                )}
                <input type="file" accept="image/*" multiple className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => {
                  const files = Array.from(e.target.files || []).slice(0, 3);
                  setEditImageFiles(files);
                  setEditImagePreviews(files.map((file) => URL.createObjectURL(file)));
                }} />
              </label>
              {editImagePreviews.length > 0 && (
                <div className="flex gap-2 overflow-x-auto">
                  {editImagePreviews.map((src, index) => (
                    <div key={`${src}-${index}`} className="relative h-16 w-20 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                      <img src={src} alt={`Campaign image ${index + 1}`} className="h-full w-full object-cover" />
                      <button type="button" onClick={() => { setEditImagePreviews((prev) => prev.filter((_, i) => i !== index)); setEditImageFiles((prev) => prev.filter((_, i) => i !== index)); }} className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-background/90 text-foreground shadow">
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="campaign-business-name">Business name</Label>
              <Input
                id="campaign-business-name"
                value={editBusinessName}
                onChange={(e) => setEditBusinessName(e.target.value)}
                placeholder="Your business name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="campaign-description">Description</Label>
              <RichDescriptionEditor
                value={editDescription}
                onChange={setEditDescription}
                placeholder="Describe your campaign. Add paragraphs, bullets, highlights and contact details for better SEO."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="campaign-target-url">Target URL</Label>
              <Input
                id="campaign-target-url"
                value={editTargetUrl}
                onChange={(e) => setEditTargetUrl(e.target.value)}
                placeholder="https://example.com"
              />
            </div>

            {((editingCampaign?.category || "").toLowerCase() === "politician" || (editingCampaign?.category || "").toLowerCase() === "political") && (
              <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-3">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Political campaign details</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Running for position</Label>
                    <Input value={editRunningPosition} onChange={(e) => setEditRunningPosition(e.target.value)} placeholder="e.g. Member of Parliament" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Party name</Label>
                    <Input value={editPartyName} onChange={(e) => setEditPartyName(e.target.value)} placeholder="e.g. UDA, ODM, Independent" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Candidate number</Label>
                    <Input value={editCandidateNumber} onChange={(e) => setEditCandidateNumber(e.target.value)} placeholder="e.g. 03" />
                  </div>
                  <div className="space-y-1.5 flex items-end">
                    <label className="inline-flex items-center gap-2 text-sm">
                      <input type="checkbox" className="h-4 w-4" checked={editVotingEnabled} onChange={(e) => setEditVotingEnabled(e.target.checked)} />
                      Enable public voting
                    </label>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Slogan</Label>
                  <Input value={editSlogan} onChange={(e) => setEditSlogan(e.target.value)} placeholder="e.g. Kazi ni Kazi" />
                </div>
                <div className="space-y-1.5">
                  <Label>Manifesto points (one per line, max 8)</Label>
                  <textarea className="min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={editManifestoText} onChange={(e) => setEditManifestoText(e.target.value)} placeholder={"Better roads in every ward\nFree NHIF for elders"} />
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="button" onClick={handleSaveEdit} disabled={saving}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <PayDialog
        open={!!paying} onOpenChange={(open) => !open && setPaying(null)} title="Pay and publish" item={paying?.business_name}
        options={!paying ? [] : paying.package_type in PLACEMENTS
          ? [{ amount: getPrice(config, ...PLACEMENTS[paying.package_type]), text: `${positionNames[paying.position] || "Banner"}, 30 days.` }]
          : (["politician", "political"].includes(paying.category || "") ? POLITICS_PAGE_PRICES : BANNER_PAGE_PRICES).map((t) => ({ amount: t.price, text: `Live for ${t.days} days.` }))}
        purchase={{ package_type: paying && paying.package_type in PLACEMENTS ? `banner_${paying.package_type}` : "banner_creation", banner_id: paying?.id }}
        done="Your campaign is live" onPaid={loadCampaigns}
      />
    </AccountLayout>
  );
};

export default MyCampaignsPage;
