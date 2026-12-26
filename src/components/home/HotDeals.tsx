import AdRail from "@/components/home/AdRail";
import { useLocationPref } from "@/contexts/LocationContext";
import { useHomeAds } from "@/hooks/use-home-ads";

/** Five are shown; the rest stand in for ads whose photo is gone. */
export const HOT_DEALS_POOL = 7;

/** One ad from each of the busiest categories. */
const HotDeals = () => {
  const { county } = useLocationPref();
  const { data: ads = [], isPending } = useHomeAds("latest", county);
  if (!isPending && ads.length === 0) return null;
  return <AdRail title="Hot deals today" to="/search?sort=popular" ads={ads.slice(0, HOT_DEALS_POOL)} loading={isPending} />;
};

export default HotDeals;
