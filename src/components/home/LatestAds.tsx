import { useState } from "react";
import { Link } from "react-router-dom";
import { HOT_DEALS_POOL } from "@/components/home/HotDeals";
import ListingCard from "@/components/home/ListingCard";
import SectionHeading from "@/components/home/SectionHeading";
import { TabPill } from "@/components/home/TabPill";
import { useLocationPref } from "@/contexts/LocationContext";
import { useHomeAds, type HomeAdSort } from "@/hooks/use-home-ads";

const TABS: { id: HomeAdSort; label: string }[] = [
  { id: "latest", label: "Latest" },
  { id: "trending", label: "Trending" },
  { id: "premium", label: "Premium" },
];

const LatestAds = () => {
  const { county } = useLocationPref();
  const [tab, setTab] = useState<HomeAdSort>("latest");
  const { data: ads = [], isPending, isError, refetch } = useHomeAds(tab, county);
  const [missing, setMissing] = useState<string[]>([]);
  // The first few latest ads are already in "Hot deals today".
  const start = tab === "latest" ? HOT_DEALS_POOL : 0;
  const shown = ads.slice(start).filter((ad) => !missing.includes(ad.id)).slice(0, 20);

  return (
    <section className="container-app py-9 md:py-14">
      <SectionHeading title="Discover listings" note="Cars, phones, homes, land, farm and more" to="/search" linkLabel="Browse all" />
      <div className="mb-6 flex gap-2">
        {TABS.map((t) => (
          <TabPill key={t.id} active={t.id === tab} onClick={() => setTab(t.id)}>{t.label}</TabPill>
        ))}
      </div>

      {isError ? (
        <p className="rounded-2xl border border-border bg-card p-6">
          The ads didn't load.{" "}
          <button type="button" onClick={() => refetch()} className="font-bold text-primary underline">Try again</button>
        </p>
      ) : !isPending && shown.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card p-6">
          Nothing here yet. <Link to="/post-ad" className="font-bold text-primary underline">Post the first ad free</Link>
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-5 lg:gap-y-9">
          {isPending
            ? Array.from({ length: 10 }, (_, i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-muted" />)
            : shown.map((ad) => <ListingCard key={ad.id} ad={ad} onMissing={(id) => setMissing((list) => [...list, id])} />)}
        </div>
      )}

      <div className="mt-9 text-center">
        <Link to="/search" className="inline-flex h-12 items-center rounded-full border border-border bg-card px-7 font-bold text-foreground transition-colors hover:border-primary hover:text-primary">
          See more listings
        </Link>
      </div>
    </section>
  );
};

export default LatestAds;
