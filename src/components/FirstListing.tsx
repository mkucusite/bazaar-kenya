import { Check, Plus } from "lucide-react";
import { Link } from "react-router-dom";

interface Props {
  title: string;
  line: string;
  action: { to: string; label: string };
  points: string[];
  /** For example, a button that clears the filters. */
  children?: React.ReactNode;
}

/** A section with nothing in it yet: a short, useful invitation instead of a big empty box. */
const FirstListing = ({ title, line, action, points, children }: Props) => (
  <section className="grid gap-6 rounded-2xl border border-border bg-card p-6 md:grid-cols-[1.3fr_1fr] md:items-center md:gap-12 md:p-9">
    <div>
      <h2 className="text-balance font-heading text-[22px] font-bold leading-tight tracking-tight text-foreground md:text-[28px]">{title}</h2>
      <p className="mt-2 max-w-lg text-pretty text-base leading-relaxed text-muted-foreground">{line}</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link to={action.to} className="inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-6 font-bold text-primary-foreground transition-colors hover:bg-primary/90">
          {!/^(Browse|See)/.test(action.label) && <Plus className="h-5 w-5" aria-hidden="true" />} {action.label}
        </Link>
        {children}
      </div>
    </div>
    <ul className="space-y-3 border-t border-border/70 pt-5 md:border-l md:border-t-0 md:pl-10 md:pt-0">
      {points.map((p) => (
        <li key={p} className="flex items-start gap-3 text-[15px] leading-snug text-foreground">
          <Check className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" /> {p}
        </li>
      ))}
    </ul>
  </section>
);

export default FirstListing;
