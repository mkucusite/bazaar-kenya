import { useEffect, useState } from "react";
import AccountLayout from "@/components/account/AccountLayout";
import Loading from "@/components/account/Loading";
import FirstListing from "@/components/FirstListing";
import ListingCard from "@/components/home/ListingCard";
import { useAuth } from "@/contexts/AuthContext";
import { getFavouriteIds, syncFavourites } from "@/hooks/use-favourite";
import { supabase } from "@/integrations/supabase/client";
import type { HomeAdRow } from "@/lib/distinct-ads";
import { toast } from "sonner";

const FavouritesPage = () => {
  const { user } = useAuth();
  const [ads, setAds] = useState<HomeAdRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      try {
        const ids = await syncFavourites(user.id);
        if (ids.length) {
          const { data, error } = await supabase
            .from("ads")
            .select("id,slug,title,price,county,town,images,badge,condition,phone,whatsapp,created_at,categories(name)")
            .in("id", ids)
            .eq("status", "active");
          if (error) throw error;
          setAds(((data || []) as unknown as HomeAdRow[]).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)));
        }
      } catch {
        toast.error("Your saved ads could not load. Please refresh.");
      }
      setLoading(false);
    };
    load();
  }, [user]);

  // Tapping the heart takes the ad off this page.
  useEffect(() => {
    const sync = () => setAds((list) => list.filter((ad) => getFavouriteIds().includes(ad.id)));
    window.addEventListener("ka:favourites:changed", sync);
    return () => window.removeEventListener("ka:favourites:changed", sync);
  }, []);

  return (
    <AccountLayout title="Saved ads" line="Tap the heart on any ad to keep it here. Sold ads drop off by themselves.">
      {loading ? <Loading /> : ads.length === 0 ? (
        <FirstListing
          title="Nothing saved yet"
          line="Save ads while you look around, then compare them here before you call anyone."
          action={{ to: "/search", label: "Browse ads" }}
          points={["Saved ads follow you to your other phone or computer", "Sellers are not told that you saved their ad"]}
        />
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 xl:grid-cols-4">
          {ads.map((ad) => <ListingCard key={ad.id} ad={ad} />)}
        </div>
      )}
    </AccountLayout>
  );
};

export default FavouritesPage;
