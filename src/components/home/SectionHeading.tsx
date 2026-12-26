import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

interface Props {
  title: string;
  note?: string;
  to?: string;
  linkLabel?: string;
}

const SectionHeading = ({ title, note, to, linkLabel = "See all" }: Props) => (
  <div className="mb-5 flex items-end justify-between gap-4 md:mb-6">
    <div className="min-w-0">
      <h2 className="font-heading text-[22px] font-extrabold leading-tight tracking-tight [word-spacing:0.06em] text-foreground md:text-[28px]">
        {title}
      </h2>
      {note && <p className="mt-1 text-sm text-muted-foreground md:text-base">{note}</p>}
    </div>
    {to && (
      <Link
        to={to}
        className="group inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-bold text-primary"
      >
        <span className="group-hover:underline">{linkLabel}</span>
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      </Link>
    )}
  </div>
);

export default SectionHeading;
