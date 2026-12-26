import { Link } from "react-router-dom";
import { KENYA_COUNTIES } from "@/data/mockData";

const countySlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Every county, always visible: visitors and search engines reach all 47 pages from here. */
const PopularLocations = () => (
  <section className="border-t border-border/70 bg-card">
    <div className="container-app py-10 md:py-16">
      <h2 className="font-heading text-[22px] font-bold leading-tight tracking-tight text-foreground md:text-[32px]">Find your county</h2>
      <ul className="mt-4 columns-2 gap-x-6 sm:columns-3 md:mt-6 md:columns-4 lg:columns-6">
        {KENYA_COUNTIES.map((c) => (
          <li key={c}>
            <Link to={`/county/${countySlug(c)}`} className="inline-flex min-h-10 items-center text-[15px] text-foreground/85 hover:text-primary hover:underline">{c}</Link>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

export default PopularLocations;
