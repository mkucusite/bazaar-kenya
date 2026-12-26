import { ChevronRight, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export interface Crumb {
  to: string;
  label: string;
}

interface Props {
  title: ReactNode;
  line?: ReactNode;
  /** The pages above this one. Home is added for you. */
  crumbs?: Crumb[];
  /** Name of this page in the trail; defaults to the title. */
  here?: string;
  action?: Crumb;
  image?: string;
  /** Search box, filters and similar. */
  children?: ReactNode;
}

/** The top of every page: where you are, what this is, and the one main thing to do. */
const PageHeader = ({ title, line, crumbs = [], here, action, image, children }: Props) => (
  <header className="border-b border-border/70 bg-card">
    <div className={`container-app py-6 md:py-9 ${image ? "md:grid md:grid-cols-[1.35fr_1fr] md:items-center md:gap-12" : ""}`}>
      <div className="min-w-0">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-x-1 text-sm text-muted-foreground">
            {[{ to: "/", label: "Home" }, ...crumbs].map((c) => (
              <li key={c.to} className="flex items-center gap-1">
                <Link to={c.to} className="inline-flex min-h-9 items-center hover:text-primary hover:underline">{c.label}</Link>
                <ChevronRight className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
              </li>
            ))}
            <li aria-current="page" className="truncate text-foreground">{here || title}</li>
          </ol>
        </nav>
        <div className={`mt-2 flex flex-col gap-5 ${image ? "items-start" : "md:flex-row md:items-end md:justify-between md:gap-10"}`}>
          <div className="min-w-0">
            <h1 className="text-balance font-heading text-[30px] font-bold leading-[1.1] tracking-tight text-foreground md:text-[44px]">{title}</h1>
            {line && <p className="mt-2.5 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground md:text-[17px]">{line}</p>}
          </div>
          {action && (
            <Link to={action.to} className="inline-flex h-12 shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-primary px-5 font-bold text-primary-foreground transition-colors hover:bg-primary/90 md:self-end">
              <Plus className="h-5 w-5" aria-hidden="true" /> {action.label}
            </Link>
          )}
        </div>
        {children && <div className="mt-6">{children}</div>}
      </div>
      {image && (
        <img src={image} alt="" width={900} height={600} className="mt-6 aspect-[16/9] w-full rounded-2xl bg-muted object-cover md:mt-0 md:aspect-[3/2]" />
      )}
    </div>
  </header>
);

export default PageHeader;
