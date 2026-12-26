import { ArrowRight } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import politicians from "@/data/politicians.json";
import { getAccuratePoliticianProfile } from "@/lib/politician-profile";

type Politician = {
  slug: string; name: string; photo?: string; county?: string; position?: string;
  party_abbr?: string; verified?: boolean; featured?: boolean;
};

const SEATS = [
  { label: "Governors", position: "Governor" },
  { label: "Senators", position: "Senator" },
  { label: "Women reps", position: "Women Representative" },
  { label: "MPs", position: "MP" },
  { label: "MCAs", position: "MCA" },
];

const PoliticiansSpotlight = () => {
  const [broken, setBroken] = useState<string[]>([]);
  const people = useMemo(() => {
    const score = (p: Politician) => (p.featured ? 2 : 0) + (p.verified ? 1 : 0);
    return (politicians as Politician[])
      .filter((p) => p.photo && !p.photo.includes("ui-avatars.com"))
      .map((p) => ({ p: getAccuratePoliticianProfile(p) as Politician, rank: score(p) + Math.random() * 0.1 }))
      .sort((a, b) => b.rank - a.rank)
      .slice(0, 30)
      .map(({ p }) => p);
  }, []);

  return (
    <section className="bg-brand-deep text-white">
      <div className="container-app py-12 md:py-20 lg:grid lg:grid-cols-[300px_1fr] lg:gap-16">
        <div>
          <h2 className="text-balance font-heading text-[28px] font-bold leading-[1.08] tracking-tight md:text-[44px]">Who's running in 2027?</h2>
          <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-white/75 md:text-base">Read the profiles and follow the campaigns, county by county.</p>
          <ul className="mt-5 flex flex-wrap gap-2 lg:mt-8 lg:block lg:divide-y lg:divide-white/15 lg:border-y lg:border-white/15">
            {SEATS.map((seat) => (
              <li key={seat.position}>
                <Link to={`/politicians?position=${encodeURIComponent(seat.position)}`} className="group flex min-h-11 items-center justify-between rounded-full border border-white/25 px-4 text-[15px] font-semibold transition-colors hover:text-gold lg:rounded-none lg:border-0 lg:px-0">
                  {seat.label}
                  <ArrowRight className="hidden h-4 w-4 opacity-60 transition-transform group-hover:translate-x-0.5 lg:block" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-8 lg:mt-0">
          <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 scrollbar-hide sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-x-5 lg:gap-y-7 lg:px-0">
            {people.filter((p) => !broken.includes(p.slug)).slice(0, 8).map((p) => (
              <li key={p.slug} className="w-36 shrink-0 snap-start scroll-ml-4 lg:w-auto">
                <Link to={`/politicians/${p.slug}`} className="group block">
                  <span className="block aspect-[4/5] overflow-hidden rounded-2xl bg-white/10">
                    <img
                      src={p.photo}
                      alt=""
                      loading="lazy"
                      onError={() => setBroken((list) => [...list, p.slug])}
                      className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  </span>
                  <span className="mt-3 line-clamp-2 text-[15px] font-semibold leading-snug group-hover:text-gold">{p.name}</span>
                  <span className="mt-0.5 block truncate text-[13px] text-white/65">{[p.party_abbr, p.county].filter(Boolean).join(", ")}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link to="/politicians" className="mt-7 inline-flex h-12 items-center rounded-xl bg-white px-6 font-bold text-brand-deep transition-opacity hover:opacity-90">See every aspirant</Link>
        </div>
      </div>
    </section>
  );
};

export default PoliticiansSpotlight;
