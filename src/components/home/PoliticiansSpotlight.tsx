import { BadgeCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import SectionHeading from "@/components/home/SectionHeading";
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
    <section className="container-app py-9 md:py-14">
      <SectionHeading title="Politicians and aspirants 2027" note="Browse profiles and follow campaigns across all 47 counties" to="/politicians" linkLabel="View all" />
      <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 scrollbar-hide sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-6 lg:gap-x-5 lg:gap-y-7 lg:px-0">
        {people.filter((p) => !broken.includes(p.slug)).slice(0, 12).map((p) => (
          <li key={p.slug} className="w-36 shrink-0 snap-start scroll-ml-4 lg:w-auto">
            <Link to={`/politicians/${p.slug}`} className="group block">
              <span className="relative block aspect-square overflow-hidden rounded-2xl bg-muted">
                <img
                  src={p.photo}
                  alt=""
                  loading="lazy"
                  onError={() => setBroken((list) => [...list, p.slug])}
                  className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />
                {p.party_abbr && (
                  <span className="absolute bottom-2 left-2 rounded-md bg-card px-2 py-1 text-xs font-bold leading-none text-foreground">{p.party_abbr}</span>
                )}
              </span>
              <span className="mt-2.5 flex items-start gap-1 text-[15px] font-bold leading-snug text-foreground group-hover:text-primary">
                <span className="line-clamp-2">{p.name}</span>
                {p.verified && <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-label="Verified" />}
              </span>
              {p.county && <span className="mt-0.5 block truncate text-[13px] text-muted-foreground">{p.county}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <ul className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 scrollbar-hide sm:mx-0 sm:px-0">
        {SEATS.map((seat) => (
          <li key={seat.position}>
            <Link to={`/politicians?position=${encodeURIComponent(seat.position)}`} className="inline-flex h-11 items-center whitespace-nowrap rounded-full border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary">
              {seat.label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default PoliticiansSpotlight;
