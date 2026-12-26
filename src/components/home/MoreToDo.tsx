import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

const ROWS = [
  { to: "/jobs", label: "Jobs", line: "Find work, or post a vacancy" },
  { to: "/digital-store", label: "Digital store", line: "eBooks, templates, CVs and courses to download" },
  { to: "/events", label: "Events", line: "What's on, with free or paid tickets" },
  { to: "/business-profile", label: "Business pages", line: "Give your shop its own page" },
  { to: "/banners", label: "Banner adverts", line: "Put your brand in front of the whole site" },
];

/** The parts of the site that are neither ads, services nor politics. */
const MoreToDo = () => (
  <section className="container-app py-10 md:py-16 lg:grid lg:grid-cols-[1fr_2fr] lg:gap-16">
    <h2 className="max-w-[12ch] text-balance font-heading text-[26px] font-bold leading-tight tracking-tight text-foreground md:text-[40px] md:leading-[1.08]">There's more here than ads</h2>
    <ul className="mt-5 divide-y divide-border border-y border-border lg:mt-0">
      {ROWS.map((row) => (
        <li key={row.to}>
          <Link to={row.to} className="group flex items-center gap-4 py-4 transition-colors hover:text-primary md:py-5">
            <span className="min-w-0 flex-1 md:grid md:grid-cols-[220px_1fr] md:items-baseline">
              <span className="block font-heading text-lg font-bold md:text-xl">{row.label}</span>
              <span className="block text-[15px] text-muted-foreground">{row.line}</span>
            </span>
            <ArrowUpRight className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  </section>
);

export default MoreToDo;
