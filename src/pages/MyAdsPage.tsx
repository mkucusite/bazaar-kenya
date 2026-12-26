import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AccountLayout from "@/components/account/AccountLayout";
import Loading from "@/components/account/Loading";
import FilterPills from "@/components/FilterPills";
import FirstListing from "@/components/FirstListing";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import MyAdCard from "@/components/my-ads/MyAdCard";
import EditAdDialog from "@/components/my-ads/EditAdDialog";
import BoostDialog from "@/components/my-ads/BoostDialog";
import type { ManagedAd, ManagedAdUpdate } from "@/components/my-ads/types";
import { getAdShareUrl, getShareSnippet } from "@/lib/ad-links";

const PAGE_SIZE = 12;

type StatusFilter = "all" | "active" | "hidden";

const MyAdsPage = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const highlightId = searchParams.get("highlight") || "";

  const [ads, setAds] = useState<ManagedAd[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingAd, setEditingAd] = useState<ManagedAd | null>(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  // Boost dialog state
  const [boostAd, setBoostAd] = useState<ManagedAd | null>(null);
  const [boostTier, setBoostTier] = useState<"bump" | "silver" | "gold">("bump");

  const fetchAds = useCallback(
    async () => {
      if (!user) return;
      const { data, error } = await supabase
        .from("ads")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        toast({ title: "Failed to load ads", description: error.message, variant: "destructive" });
        setLoading(false);
        return;
      }

      setAds((data || []) as ManagedAd[]);
      setLoading(false);
    },
    [user],
  );

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }
    fetchAds();
  }, [user, authLoading, navigate, fetchAds]);

  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();
    return ads.filter((ad) =>
      (statusFilter === "all" || (ad.status === "active") === (statusFilter === "active")) &&
      (!term || [ad.title, ad.county, ad.town].some((v) => v?.toLowerCase().includes(term))),
    );
  }, [ads, search, statusFilter]);

  useEffect(() => setVisibleCount(PAGE_SIZE), [search, statusFilter]);

  const buildShareText = (ad: ManagedAd) => {
    const snippet = getShareSnippet(ad.description);
    return [ad.title, snippet].filter(Boolean).join("\n");
  };

  const handleShareCopy = async (ad: ManagedAd) => {
    const url = getAdShareUrl({ id: ad.id, title: ad.title, slug: ad.slug });
    const text = buildShareText(ad);
    if (navigator.share) {
      try { await navigator.share({ title: ad.title, text, url }); return; } catch { /* fallback */ }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`.trim());
      toast({ title: "Share details copied" });
    } catch {
      toast({ title: "Share failed", variant: "destructive" });
    }
  };

  const handleDelete = async (ad: ManagedAd) => {
    if (!confirm(`Delete "${ad.title}"?`)) return;
    const { error } = await supabase.from("ads").delete().eq("id", ad.id);
    if (error) {
      toast({ title: "Delete failed", description: error.message, variant: "destructive" });
      return;
    }
    setAds((prev) => prev.filter((item) => item.id !== ad.id));
    toast({ title: "Ad deleted" });
  };

  const handleBoost = (ad: ManagedAd, tier?: "bump" | "silver" | "gold") => {
    setBoostAd(ad);
    setBoostTier(tier || "bump");
  };

  const handleBoosted = (updated: ManagedAd) => {
    setAds((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    setBoostAd(null);
  };

  const handleSaveEdit = async (id: string, payload: ManagedAdUpdate) => {
    setSaving(true);
    const { data, error } = await supabase.from("ads").update(payload).eq("id", id).select().single();
    setSaving(false);
    if (error) {
      toast({ title: "Update failed", description: error.message, variant: "destructive" });
      return;
    }
    const updated = data as ManagedAd;
    setAds((prev) => prev.map((item) => (item.id === id ? updated : item)));
    setEditingAd(null);
    toast({ title: "Ad updated" });
  };

  const handleHide = async (ad: ManagedAd, hide: boolean) => {
    const { data, error } = await supabase.from("ads").update({ status: hide ? "expired" : "active" }).eq("id", ad.id).select().single();
    if (error) {
      toast({ title: "The ad was not changed", description: error.message, variant: "destructive" });
      return;
    }
    setAds((prev) => prev.map((item) => (item.id === ad.id ? (data as ManagedAd) : item)));
    toast({ title: hide ? "Buyers no longer see this ad" : "Your ad is live again" });
  };

  const live = ads.filter((ad) => ad.status === "active").length;
  const views = ads.reduce((sum, ad) => sum + (ad.views_count || 0), 0);
  const line = ads.length ? `${live} live, ${ads.length - live} hidden, ${views.toLocaleString()} ${views === 1 ? "view" : "views"} in total.` : undefined;

  return (
    <AccountLayout title="My ads" line={line} action={ads.length ? { to: "/post-ad", label: "Post an ad" } : undefined}>
      {loading ? <Loading /> : ads.length === 0 ? (
        <FirstListing
          title="Sell your first item"
          line="Take a few clear photos, write what it is and set a price. Buyers call or WhatsApp you directly."
          action={{ to: "/post-ad", label: "Post an ad" }}
          points={["Free to post, with up to 5 photos", "Edit the price, hide it or delete it any time", "See how many people looked at it"]}
        />
      ) : (
        <>
          {ads.length > 3 && (
            <div className="mb-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <FilterPills
                label="Which ads"
                options={[{ key: "all", label: "All" }, { key: "active", label: "Live" }, { key: "hidden", label: "Hidden" }]}
                value={statusFilter}
                onChange={(key) => setStatusFilter(key as StatusFilter)}
              />
              <Input type="search" aria-label="Search your ads" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search your ads" className="h-11 text-base md:max-w-64" />
            </div>
          )}
          {shown.length === 0 ? <p className="py-10 text-base text-muted-foreground">No ads match that.</p> : (
            <ul className="divide-y divide-border border-y border-border">
              {shown.slice(0, visibleCount).map((ad) => (
                <MyAdCard key={ad.id} ad={ad} highlight={highlightId === ad.id} onShare={handleShareCopy} onEdit={setEditingAd} onDelete={handleDelete} onHide={handleHide} onBoost={handleBoost} />
              ))}
            </ul>
          )}
          {visibleCount < shown.length && (
            <Button variant="outline" className="mt-5 h-12 w-full" onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}>Show more ads</Button>
          )}
        </>
      )}

      <EditAdDialog
        open={Boolean(editingAd)}
        ad={editingAd}
        saving={saving}
        onOpenChange={(open) => !open && setEditingAd(null)}
        onSave={handleSaveEdit}
      />

      <BoostDialog
        open={Boolean(boostAd)}
        ad={boostAd}
        tier={boostTier}
        onOpenChange={(open) => !open && setBoostAd(null)}
        onBoosted={handleBoosted}
      />
    </AccountLayout>
  );
};

export default MyAdsPage;
