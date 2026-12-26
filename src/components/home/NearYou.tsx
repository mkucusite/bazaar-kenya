import AdRail from "@/components/home/AdRail";
import { useLocationPref } from "@/contexts/LocationContext";
import { useHomeAds } from "@/hooks/use-home-ads";

const CountyAds = ({ county }: { county: string }) => {
  const { data: ads = [] } = useHomeAds("latest", null, county);
  if (ads.length === 0) return null;
  return <AdRail title={`Available in ${county}`} to={`/search?county=${encodeURIComponent(county)}`} ads={ads.slice(0, 7)} />;
};

/** Ads from the visitor's own county, once we know it. */
const NearYou = () => {
  const { county } = useLocationPref();
  return county ? <CountyAds county={county} /> : null;
};

export default NearYou;
