import { Briefcase, Building2, Car, FileText, Hammer, Home, Monitor, Package, Plus, Settings, Shirt, Store, Tag, Tractor, Trophy, Wrench, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import ListingCard from "@/components/home/ListingCard";
import SectionHeading from "@/components/home/SectionHeading";
import { useLocationPref } from "@/contexts/LocationContext";
import { CATEGORIES } from "@/data/mockData";
import { useHomeAds } from "@/hooks/use-home-ads";

const ICONS: Record<string, LucideIcon> = {
  Monitor, Home, Car, Wrench, Building2, Briefcase, Trophy, Package, Tractor, Settings, Hammer, Shirt, Tag, Store, FileText,
};
const SLOTS = 8;
const toSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Categories beside the newest ads. The only place on the homepage where ads appear, so none can repeat. */
const Marketplace = () => {
  const { county } = useLocationPref();
  const { data = [], isPending, isError, refetch } = useHomeAds("latest", county);
  const [missing, setMissing] = useState<string[]>([]);
  const usable = data.filter((ad) => !missing.includes(ad.id));
  const local = usable.filter((ad) => ad.county === county);
  const ads = [...local, ...usable.filter((ad) => ad.county !== county)].slice(0, SLOTS);

  return (
    <section className="container-app py-10 md:py-16">
      <SectionHeading title="Fresh on the marketplace" to="/search" linkLabel="All ads" />
      <div className="lg:grid lg:grid-cols-[230px_1fr] lg:gap-10">
        <nav aria-label="Categories" className="-mx-4 mb-7 overflow-x-auto px-4 scrollbar-hide sm:-mx-6 sm:px-6 lg:m-0 lg:overflow-visible lg:p-0">
          <ul className="grid w-max grid-flow-col grid-rows-2 gap-2 lg:block lg:w-auto lg:divide-y lg:divide-border/70 lg:border-y lg:border-border/70">
            {CATEGORIES.map((cat) => {
              const Icon = ICONS[cat.icon] || FileText;
              return (
                <li key={cat.name}>
                  <Link
                    to={`/category/${toSlug(cat.name)}`}
                    className="flex h-11 items-center gap-2.5 whitespace-nowrap rounded-xl border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:text-primary lg:h-[42px] lg:rounded-none lg:border-0 lg:bg-transparent lg:px-0"
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0 text-primary" strokeWidth={1.75} aria-hidden="true" />
                    {cat.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {isError ? (
          <p className="rounded-2xl border border-border bg-card p-6">
            The ads did not load. <button type="button" onClick={() => refetch()} className="font-bold text-primary underline">Try again</button>
          </p>
        ) : (
          <div className="grid grid-cols-2 content-start gap-x-4 gap-y-8 md:grid-cols-4 lg:gap-x-5">
            {isPending
              ? Array.from({ length: SLOTS }, (_, i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-muted" />)
              : ads.map((ad) => <ListingCard key={ad.id} ad={ad} onMissing={(id) => setMissing((list) => [...list, id])} />)}
            {!isPending && ads.length < SLOTS && (
              <Link to="/post-ad" className="group flex flex-col">
                <span className="flex aspect-[4/3] items-center justify-center rounded-2xl border-2 border-dashed border-primary/35 bg-primary/5 text-primary transition-colors group-hover:border-primary">
                  <Plus className="h-9 w-9" strokeWidth={1.5} aria-hidden="true" />
                </span>
                <span className="mt-3 font-heading text-[17px] font-bold leading-none text-primary">Your ad here</span>
                <span className="mt-2 text-sm leading-snug text-muted-foreground">Post it free. Buyers call or WhatsApp you directly.</span>
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export default Marketplace;
