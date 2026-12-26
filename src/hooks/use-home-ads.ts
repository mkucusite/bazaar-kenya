import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { distinctAds, mixCategories, spreadSellers, type HomeAdRow } from "@/lib/distinct-ads";

export type HomeAdSort = "latest" | "trending" | "premium";

/** Active ads for the homepage, each item once. `prefer` picks the visitor's local copy. */
export const useHomeAds = (sort: HomeAdSort = "latest", prefer?: string | null, county?: string | null) =>
  useQuery({
    queryKey: ["home-ads", sort, county || ""],
    queryFn: async () => {
      let query = supabase
        .from("ads")
        .select("id,slug,title,price,county,town,images,badge,condition,phone,whatsapp,created_at,categories(name)")
        .eq("status", "active")
        .gt("price", 0);
      if (county) query = query.eq("county", county);
      if (sort === "premium") query = query.in("badge", ["gold", "silver"]);
      if (sort === "trending") query = query.order("views_count", { ascending: false });
      const { data, error } = await query.order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return (data as unknown as HomeAdRow[]) || [];
    },
    select: (rows) => spreadSellers(mixCategories(distinctAds(rows, prefer))),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
