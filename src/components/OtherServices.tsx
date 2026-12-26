import { Link } from "react-router-dom";
import { DIRECTORY_NAV_LINKS } from "@/data/navigation";

/** Links from one directory to all the others, so none is a dead end. */
const OtherServices = ({ except, title = "Other services" }: { except?: string; title?: string }) => (
  <section className="border-t border-border/70 bg-card">
    <div className="container-app py-9 md:py-12">
      <h2 className="font-heading text-[22px] font-bold tracking-tight text-foreground md:text-[28px]">{title}</h2>
      <ul className="mt-4 grid grid-cols-2 gap-x-6 md:mt-5 md:grid-cols-3 lg:grid-cols-4">
        {DIRECTORY_NAV_LINKS.filter((l) => l.to !== except).map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <Link to={to} className="flex min-h-12 items-center gap-3 border-b border-border/70 py-2 text-[15px] font-semibold leading-tight text-foreground transition-colors hover:text-primary">
              <Icon className="h-5 w-5 shrink-0 text-primary" strokeWidth={1.75} aria-hidden="true" /> {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

export default OtherServices;
