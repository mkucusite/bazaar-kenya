import { useState } from "react";
import { Link } from "react-router-dom";
import OptimizedImage from "@/components/OptimizedImage";
import SectionHeading from "@/components/home/SectionHeading";
import { TabPill } from "@/components/home/TabPill";
import { useHomeDirectory } from "@/hooks/use-home-directory";
import { DIRECTORY_KINDS, directoryPath, type DirectoryKind } from "@/lib/directory";

const TABS: { kind: DirectoryKind; label: string }[] = [
  { kind: "wellness", label: "Massage & spa" },
  { kind: "hotel", label: "Hotels" },
  { kind: "vehicle", label: "Car hire" },
  { kind: "tour", label: "Safaris" },
  { kind: "restaurant", label: "Restaurants" },
  { kind: "salon", label: "Salons" },
  { kind: "doctor", label: "Doctors" },
  { kind: "job", label: "Jobs" },
  { kind: "developer", label: "Developers" },
  { kind: "school", label: "Schools" },
  { kind: "fitness", label: "Gyms" },
  { kind: "artisan", label: "Fundis" },
  { kind: "event-service", label: "Event services" },
];

/** Every directory in one place, one tab each, instead of a separate strip per kind. */
const BookSomething = () => {
  const { data = [], isPending } = useHomeDirectory();
  const tabs = TABS.filter((t) => data.some((row) => row.kind === t.kind));
  const [picked, setPicked] = useState<DirectoryKind | null>(null);
  const kind = picked || tabs[0]?.kind;
  if (isPending || !kind) return null;
  const config = DIRECTORY_KINDS[kind];
  const items = data.filter((row) => row.kind === kind).slice(0, 4);

  return (
    <section className="border-y border-border/70 bg-card">
      <div className="container-app py-9 md:py-14">
        <SectionHeading title="Book, hire or apply" to={config.path} linkLabel={`All ${tabs.find((t) => t.kind === kind)?.label.toLowerCase()}`} />
        <div className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 scrollbar-hide sm:mx-0 sm:flex-wrap sm:px-0">
          {tabs.map((t) => (
            <TabPill key={t.kind} active={t.kind === kind} onClick={() => setPicked(t.kind)}>{t.label}</TabPill>
          ))}
        </div>

        <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 scrollbar-hide sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-5 lg:px-0">
          {items.map((item) => (
            <Link key={item.id} to={directoryPath(kind, item.slug)} className="group w-[72vw] shrink-0 snap-start scroll-ml-4 sm:w-72 lg:w-auto">
              <span className="block aspect-[4/3] overflow-hidden rounded-2xl bg-muted">
                <OptimizedImage src={item.images?.[0] || item.avatar_url} alt="" width={560} height={420} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              </span>
              <span className="mt-3 block font-heading text-base font-bold leading-snug text-foreground group-hover:text-primary">{item.name}</span>
              <span className="mt-1 line-clamp-1 text-sm text-muted-foreground">{item.headline || item.organisation}</span>
              <span className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                <span className="font-bold text-primary">{item.price_label}</span>
                <span className="text-muted-foreground">{item.town || item.county}</span>
              </span>
            </Link>
          ))}
          {items.length < 4 && (
            <Link
              to={`${config.path}/new`}
              className="flex w-[72vw] shrink-0 snap-start flex-col justify-center rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-6 transition-colors hover:border-primary sm:w-72 lg:w-auto"
            >
              <span className="font-heading text-lg font-bold leading-snug text-foreground">{config.ctaPost}</span>
              <span className="mt-1 text-sm text-muted-foreground">Free to publish. Clients contact you directly.</span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
};

export default BookSomething;
