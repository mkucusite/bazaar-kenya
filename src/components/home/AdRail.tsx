import { useState } from "react";
import ListingCard from "@/components/home/ListingCard";
import SectionHeading from "@/components/home/SectionHeading";
import type { HomeAdRow } from "@/lib/distinct-ads";

interface Props {
  title: string;
  note?: string;
  to: string;
  /** Pass a few spares: ads whose photo is gone are replaced by the next one. */
  ads: HomeAdRow[];
  loading?: boolean;
}

/** One row of ads: swipes on phones, a five-across grid on desktop. */
const AdRail = ({ title, note, to, ads, loading }: Props) => {
  const [missing, setMissing] = useState<string[]>([]);
  const shown = ads.filter((ad) => !missing.includes(ad.id)).slice(0, 5);
  return (
  <section className="container-app py-9 md:py-14">
    <SectionHeading title={title} note={note} to={to} />
    <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-1 scrollbar-hide sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-5 lg:gap-5 lg:overflow-visible lg:px-0">
      {loading
        ? Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="aspect-[4/5] w-[58vw] shrink-0 animate-pulse rounded-2xl bg-muted sm:w-60 lg:w-auto" />
          ))
        : shown.map((ad) => (
            <div key={ad.id} className="w-[58vw] shrink-0 snap-start scroll-ml-4 sm:w-60 lg:w-auto">
              <ListingCard ad={ad} onMissing={(id) => setMissing((list) => [...list, id])} />
            </div>
          ))}
    </div>
  </section>
  );
};

export default AdRail;
