import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { directoryVisibilityOr, loadAiVisibility } from "@/lib/aiVisibility";
import type { DirectoryKind } from "@/lib/directory";

export interface HomeProfile {
  id: string;
  kind: DirectoryKind;
  slug: string;
  name: string;
  headline: string | null;
  organisation: string | null;
  county: string | null;
  town: string | null;
  price: number | null;
  price_label: string | null;
  images: string[] | null;
  avatar_url: string | null;
}

/** Published directory entries (spas, hotels, jobs…), shared by the homepage sections. */
export const useHomeDirectory = () =>
  useQuery({
    queryKey: ["home-directory"],
    queryFn: async () => {
      await loadAiVisibility();
      const { data, error } = await supabase
        .from("directory_profiles" as any)
        .select("id,kind,slug,name,headline,organisation,county,town,price,price_label,images,avatar_url")
        .eq("is_published", true)
        .or(directoryVisibilityOr())
        .order("is_featured", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(120);
      if (error) throw error;
      return (data as unknown as HomeProfile[]) || [];
    },
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
