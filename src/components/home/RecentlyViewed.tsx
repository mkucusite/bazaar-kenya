import { useEffect, useState } from "react";
import AdRail from "@/components/home/AdRail";
import { supabase } from "@/integrations/supabase/client";
import type { HomeAdRow } from "@/lib/distinct-ads";

const AD_FIELDS = "id,title,price,county,town,images,badge,condition,phone,whatsapp,created_at,slug,categories(name)" as const;
const STORAGE_KEY = "recently_viewed_ads";

export const trackRecentlyViewed = (adId: string) => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const ids: string[] = raw ? JSON.parse(raw) : [];
    const next = [adId, ...ids.filter((id) => id !== adId)].slice(0, 20);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
};

const RecentlyViewed = () => {
  const [ads, setAds] = useState<HomeAdRow[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const ids: string[] = raw ? JSON.parse(raw) : [];
        if (ids.length === 0) return;
        const { data } = await supabase
          .from("ads")
          .select(AD_FIELDS)
          .in("id", ids.slice(0, 12))
          .eq("status", "active");
        if (cancelled || !data) return;
        // Preserve order from localStorage
        const ordered = ids
          .map((id) => data.find((d) => d.id === id))
          .filter(Boolean) as unknown as HomeAdRow[];
        setAds(ordered);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (ads.length === 0) return null;

  return <AdRail title="Recently viewed" to="/search" ads={ads.slice(0, 7)} />;
};

export default RecentlyViewed;
